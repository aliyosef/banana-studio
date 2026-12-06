import { IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsNumber, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { PostStatus } from '@prisma/client';

export class CreatePostDto {
  @IsOptional()
  @IsString()
  imageId?: string;

  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  caption?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platforms?: string[];

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @IsOptional()
  @IsNumber()
  budget?: number;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsDateString()
  publishedAt?: string;

  @IsOptional()
  @IsDateString()
  reminderAt?: string;

  @IsOptional()
  @IsObject()
  results?: Record<string, number>;
}

export class UpdatePostDto extends CreatePostDto {}

/**
 * Recipient for a manual post reminder. An inline `{ to: string }` type is
 * invisible to the ValidationPipe, so this previously accepted anything,
 * including a comma-separated list of addresses.
 */
export class SendReminderDto {
  @IsEmail()
  @MaxLength(255)
  to!: string;
}
