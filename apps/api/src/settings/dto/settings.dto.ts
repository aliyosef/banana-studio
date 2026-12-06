import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsFQDN,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ModelId, TierId } from '@prisma/client';

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(400)
  apiKey?: string;

  /**
   * The decrypted provider key is sent to whatever URL is stored here, so an
   * unvalidated value lets an admin exfiltrate a key they cannot otherwise read
   * and probe internal hosts. HTTPS only, public hosts only.
   */
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true, host_whitelist: undefined })
  @MaxLength(400)
  endpoint?: string;

  @IsOptional()
  @IsEnum(ModelId)
  defaultModel?: ModelId;

  @IsOptional()
  @IsEnum(TierId)
  defaultTier?: TierId;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  defaultAspect?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  defaultCount?: number;

  // ---- SMTP (post reminders / notifications) ----
  // A hostname, not a free string: prevents the same internal-probing trick.
  @IsOptional()
  @IsFQDN()
  @MaxLength(255)
  smtpHost?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  smtpPort?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  smtpUser?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  smtpPass?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  smtpFrom?: string;

  @IsOptional()
  @IsBoolean()
  smtpSecure?: boolean;
}

export class SmtpTestDto {
  @IsEmail()
  to!: string;
}
