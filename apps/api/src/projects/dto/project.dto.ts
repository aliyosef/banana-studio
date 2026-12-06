import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ProjectStatus } from '@prisma/client';

export class CreateProjectDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  clientName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  clientDetails?: string;

  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @IsOptional()
  @IsString()
  accent?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  palette?: string[];
}

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  clientName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  clientDetails?: string;

  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @IsOptional()
  @IsString()
  accent?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  palette?: string[];
}
