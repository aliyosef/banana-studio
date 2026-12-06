import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import * as mariadb from 'mariadb';
import { PrismaService } from '@/prisma/prisma.service';
import type { DbConfigDto, InstallDto } from './dto/install.dto';

/**
 * First-run setup.
 *
 * Every endpoint behind this service is reachable without authentication, so
 * all of them are closed the moment the instance is installed. The single row
 * in `installation` is the latch: once it exists, setup is over for good.
 */
@Injectable()
export class InstallerService {
  private readonly logger = new Logger(InstallerService.name);

  constructor(private readonly prisma: PrismaService) {}

  async status(): Promise<{ installed: boolean }> {
    const row = await this.prisma.installation.findFirst().catch(() => null);
    return { installed: !!row };
  }

  /** Reject any setup call once the instance has been installed. */
  private async assertNotInstalled(): Promise<void> {
    const { installed } = await this.status();
    if (installed) {
      throw new ForbiddenException('Setup is closed — this instance is already installed');
    }
  }

  /**
   * Live-test MySQL credentials during setup.
   *
   * This opens an outbound connection to a host the caller chooses, so it is
   * only ever available before installation, and it never returns the driver's
   * raw error: the raw text would turn this into an internal port scanner and
   * a credential oracle for anyone who can reach the server.
   */
  async testDb(db: DbConfigDto): Promise<{ ok: boolean; message: string }> {
    await this.assertNotInstalled();

    let conn: mariadb.Connection | undefined;
    try {
      conn = await mariadb.createConnection({
        host: db.host,
        port: db.port ?? 3306,
        user: db.user,
        password: db.password || undefined,
        database: db.name,
        connectTimeout: 5000,
      });
      await conn.query('SELECT 1');
      return { ok: true, message: 'Connection successful' };
    } catch (err) {
      const message = this.describeDbError(err);
      this.logger.warn(`Database test failed: ${(err as Error).message}`);
      return { ok: false, message };
    } finally {
      await conn?.end().catch(() => undefined);
    }
  }

  /**
   * Translate a driver error into one of a few fixed answers.
   *
   * The caller learns what to correct in their own form and nothing about the
   * network behind the server. The real error goes to the server log only.
   */
  private describeDbError(err: unknown): string {
    const code = (err as { code?: string }).code ?? '';
    switch (code) {
      case 'ER_ACCESS_DENIED_ERROR':
      case 'ER_DBACCESS_DENIED_ERROR':
        return 'Wrong username or password, or that user cannot open this database.';
      case 'ER_BAD_DB_ERROR':
        return 'That database does not exist. Create it first, then try again.';
      case 'ER_GET_CONNECTION_TIMEOUT':
      case 'ETIMEDOUT':
      case 'ECONNREFUSED':
      case 'ENOTFOUND':
      case 'EHOSTUNREACH':
        return 'Could not reach a database server at that host and port.';
      default:
        return 'Could not connect with those details. Check the server log for the reason.';
    }
  }

  /**
   * Create the owner account and close setup.
   *
   * The `installation` row is written FIRST and inside the same transaction as
   * the owner account. Its primary key is fixed at 1, so a second concurrent
   * request fails on that insert before it can write an account — without that
   * order, two simultaneous calls would both pass a prior "is it installed?"
   * check and the later one would overwrite the owner's password.
   */
  async install(dto: InstallDto): Promise<{ installed: boolean }> {
    const passwordHash = await argon2.hash(dto.admin.password);

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.installation.create({ data: { id: 1 } });
        await tx.user.upsert({
          where: { email: dto.admin.email },
          update: { name: dto.admin.name, role: 'owner', passwordHash },
          create: {
            name: dto.admin.name,
            email: dto.admin.email,
            role: 'owner',
            hue: 152,
            passwordHash,
          },
        });
        await tx.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
      });
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        throw new BadRequestException('Already installed');
      }
      throw err;
    }

    this.logger.log(`Installed — owner ${dto.admin.email}`);
    return { installed: true };
  }
}
