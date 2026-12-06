import type { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  /** Present on refresh tokens only; makes each one unique. */
  jti?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  hue: number;
  /** True until the user replaces the one-time password an admin generated. */
  mustChangePassword: boolean;
}
