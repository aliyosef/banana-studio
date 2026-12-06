import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Role, type User } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '@/prisma/prisma.service';
import type { InviteMemberDto } from './dto/member.dto';

const HUES = [152, 55, 220, 300, 25, 190, 330, 95];

/**
 * A one-time password for a newly created member. base64url over 18 random
 * bytes gives 144 bits of entropy in 24 characters — long enough that it can
 * be handed over verbally or in a chat message without being guessable.
 */
function generateTemporaryPassword(): string {
  return randomBytes(18).toString('base64url');
}

function serialize(u: User, currentUserId?: string) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    hue: u.hue,
    mustChangePassword: u.mustChangePassword,
    you: u.id === currentUserId,
  };
}

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(currentUserId?: string) {
    const users = await this.prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map((u) => serialize(u, currentUserId));
  }

  /**
   * Creates the account and returns a generated password ONCE. There is no
   * mail transport we can rely on in a self-hosted install, so the admin hands
   * the password over themselves; `mustChangePassword` forces a reset on first
   * use. Never reuse a fixed default here — every account would share it.
   */
  async invite(dto: InviteMemberDto) {
    if (dto.role === Role.owner) throw new BadRequestException('Cannot invite as owner');
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('A member with this email already exists');

    const count = await this.prisma.user.count();
    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        role: dto.role,
        hue: HUES[count % HUES.length],
        passwordHash,
        mustChangePassword: true,
      },
    });
    return { ...serialize(user), temporaryPassword };
  }

  /**
   * Admins may not mint another owner, including themselves — owner passes
   * every role check, and a second one makes "the owner" ambiguous wherever we
   * look one up. Transferring ownership is deliberately not an API operation.
   */
  async setRole(id: string, role: Role) {
    if (role === Role.owner) throw new BadRequestException('Cannot assign the owner role');
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Member not found');
    if (user.role === Role.owner) throw new BadRequestException("Can't change the owner's role");
    const updated = await this.prisma.user.update({ where: { id }, data: { role } });
    return serialize(updated);
  }

  async remove(id: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Member not found');
    if (user.role === Role.owner) throw new BadRequestException("Can't remove the owner");
    await this.prisma.user.delete({ where: { id } });
  }
}
