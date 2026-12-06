import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Credentials the setup screen tests before the operator commits to them. */
export class DbConfigDto {
  @IsString()
  @MaxLength(255)
  host!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number;

  @IsString()
  @MaxLength(64)
  name!: string;

  @IsString()
  @MaxLength(128)
  user!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  password?: string;
}

export class AdminDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  /**
   * This is the owner account of a self-hosted instance that is usually
   * reachable from the internet, so the floor is 12 characters with at least
   * one letter and one digit. A weak owner password here is the whole
   * instance.
   */
  @IsString()
  @MinLength(12)
  @MaxLength(200)
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'password must contain at least one letter and one digit',
  })
  password!: string;
}

export class InstallDto {
  @ValidateNested()
  @Type(() => AdminDto)
  admin!: AdminDto;
}
