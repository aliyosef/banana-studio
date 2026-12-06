import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

export class RefreshDto {
  @IsString()
  refreshToken!: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword!: string;

  // Mirrors InstallDto: long enough to resist offline cracking, with a mixed
  // alphabet so a 12-character all-digit PIN is rejected.
  @IsString()
  @MinLength(12)
  @MaxLength(200)
  @Matches(/(?=.*[A-Za-z])(?=.*[0-9])/, {
    message: 'newPassword must contain at least one letter and one digit',
  })
  newPassword!: string;
}
