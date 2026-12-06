import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

export class InviteMemberDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsEmail()
  email!: string;

  // any Role accepted by validation; the service rejects `owner`
  @IsEnum(Role)
  role!: Role;
}

export class UpdateRoleDto {
  @IsEnum(Role)
  role!: Role;
}
