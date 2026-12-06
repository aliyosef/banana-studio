import { PrismaMariaDb } from '@prisma/adapter-mariadb';

/**
 * Build a Prisma driver adapter backed by the pure-JS `mariadb` driver.
 * Using a driver adapter means Prisma needs NO downloaded query-engine binary
 * — essential where binaries.prisma.sh is unreachable.
 */
export function createMariaDbAdapter(databaseUrl: string): PrismaMariaDb {
  const u = new URL(databaseUrl);
  const password = u.password ? decodeURIComponent(u.password) : undefined;
  return new PrismaMariaDb({
    host: u.hostname || 'localhost',
    port: u.port ? Number(u.port) : 3306,
    user: decodeURIComponent(u.username || 'root'),
    password,
    database: u.pathname.replace(/^\//, ''),
    connectionLimit: 10,
    // ensure text columns decode as UTF-8 strings, never Buffers
    charset: 'utf8mb4',
  });
}
