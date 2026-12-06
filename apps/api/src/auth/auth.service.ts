import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '@/prisma/prisma.service';
import type { AuthUser, JwtPayload } from './auth.types';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * An Argon2 hash of a value nobody knows. We verify against it when the email
 * does not exist so that "unknown email" and "wrong password" take the same
 * time — otherwise response latency enumerates which emails have accounts.
 */
const DUMMY_HASH = argon2.hash(randomUUID());

/** Turns a config TTL such as "900s", "15m" or "30d" into milliseconds. */
function ttlToMs(ttl: string): number {
  const match = /^(\d+)\s*([smhd])?$/.exec(ttl.trim());
  if (!match) throw new Error(`Unsupported TTL format: ${ttl}`);
  const factor = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return Number(match[1]) * factor[(match[2] ?? 's') as keyof typeof factor];
}

function toAuthUser(user: {
  id: string;
  email: string;
  name: string;
  role: AuthUser['role'];
  hue: number;
  mustChangePassword: boolean;
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    hue: user.hue,
    mustChangePassword: user.mustChangePassword,
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Spend the same time as a real verify before failing.
      await argon2.verify(await DUMMY_HASH, password).catch(() => false);
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw new UnauthorizedException('Invalid email or password');
    return toAuthUser(user);
  }

  async login(email: string, password: string): Promise<{ user: AuthUser } & TokenPair> {
    const user = await this.validateUser(email, password);
    const tokens = await this.issueTokens(user);
    return { user, ...tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!stored) {
      // A valid signature over a row that no longer exists means this token was
      // already rotated — a replay, or a copy someone else kept. We cannot tell
      // which, so revoke the whole family and make the user sign in again.
      //
      // Known trade-off: an in-flight refresh that races an explicit logout
      // lands here too and signs the user out of their other devices. That is
      // the safe direction to fail, and it is what OAuth 2.0 BCP recommends.
      await this.prisma.refreshToken.deleteMany({ where: { userId: payload.sub } });
      this.logger.warn(`Refresh token reuse detected for user ${payload.sub}; sessions revoked`);
      throw new UnauthorizedException('Refresh token expired or revoked');
    }
    if (stored.userId !== payload.sub || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }

    // Rotation must be single-use. deleteMany reports how many rows it removed,
    // so when two tabs refresh at once exactly one wins; a bare delete() would
    // throw P2025 on the loser and surface as a 500 instead of a 401.
    const { count } = await this.prisma.refreshToken.deleteMany({ where: { id: stored.id } });
    if (count === 0) throw new UnauthorizedException('Refresh token expired or revoked');

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('User not found');
    return this.issueTokens(toAuthUser(user));
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = sha256(refreshToken);
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash } });
  }

  /**
   * Changing a password revokes every refresh token the user holds, so a
   * session opened with the old password cannot outlive it.
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    const ok = await argon2.verify(user.passwordHash, currentPassword);
    if (!ok) throw new UnauthorizedException('Current password is incorrect');
    if (currentPassword === newPassword) {
      throw new BadRequestException('The new password must differ from the current one');
    }
    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, mustChangePassword: false },
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
    ]);
    this.logger.log(`Password changed for user ${userId}; sessions revoked`);
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    return toAuthUser(user);
  }

  /** Drops rows whose tokens can no longer be redeemed. Called on a schedule. */
  async pruneExpiredTokens(): Promise<number> {
    const { count } = await this.prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    if (count > 0) this.logger.log(`Pruned ${count} expired refresh token(s)`);
    return count;
  }

  // @nestjs/jwt types `expiresIn` as ms.StringValue; our config values ("900s",
  // "30d") are valid at runtime, so we widen via the options type.
  private signOptions(secret: string, expiresIn: string): JwtSignOptions {
    return { secret, expiresIn } as JwtSignOptions;
  }

  private async issueTokens(user: AuthUser): Promise<TokenPair> {
    const base: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwt.signAsync(
      base,
      this.signOptions(
        this.config.getOrThrow<string>('jwt.accessSecret'),
        this.config.getOrThrow<string>('jwt.accessTtl'),
      ),
    );

    // `jti` makes every refresh token unique. Without it, two logins by the same
    // user inside one second produce byte-identical JWTs and the second insert
    // fails on the tokenHash unique index.
    const refreshTtl = this.config.getOrThrow<string>('jwt.refreshTtl');
    const refreshToken = await this.jwt.signAsync(
      { ...base, jti: randomUUID() },
      this.signOptions(this.config.getOrThrow<string>('jwt.refreshSecret'), refreshTtl),
    );

    // Derived from config so the row cannot outlive the signature on the token.
    const expiresAt = new Date(Date.now() + ttlToMs(refreshTtl));
    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: sha256(refreshToken), expiresAt },
    });

    return { accessToken, refreshToken };
  }
}
