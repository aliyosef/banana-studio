import { IsArray, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ModelId } from '@prisma/client';

/**
 * Pass the value through class-transformer untouched. `nodes`/`edges` are opaque
 * JSON graphs (arrays of node/edge objects); without this, transformation could
 * recurse into and mangle them (see main.ts note on implicit conversion).
 */
const KeepAsIs = () => Transform(({ value }) => value);

export class CreateCanvasDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsArray()
  @KeepAsIs()
  nodes?: unknown[];

  @IsOptional()
  @IsArray()
  @KeepAsIs()
  edges?: unknown[];

  @IsOptional()
  @IsEnum(ModelId)
  model?: ModelId;
}

export class UpdateCanvasDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsArray()
  @KeepAsIs()
  nodes?: unknown[];

  @IsOptional()
  @IsArray()
  @KeepAsIs()
  edges?: unknown[];

  @IsOptional()
  @IsEnum(ModelId)
  model?: ModelId;
}

export class CopyCanvasDto {
  @IsString()
  toProjectId!: string;

  @IsOptional()
  @IsString()
  name?: string;
}
