import { ArrayMaxSize, IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { ModelId, TierId } from '@prisma/client';

export class GenerateDto {
  @IsString()
  @MinLength(1)
  prompt!: string;

  @IsOptional()
  @IsString()
  negative?: string;

  @IsOptional()
  @IsEnum(ModelId)
  model?: ModelId;

  @IsOptional()
  @IsEnum(TierId)
  tier?: TierId;

  @IsOptional()
  @IsString()
  aspect?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  count?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  ratioW?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  ratioH?: number;

  /** Output resolution. '2K'/'4K' honored by Nano Banana Pro; others fall back to 1K. */
  @IsOptional()
  @IsIn(['1K', '2K', '4K'])
  resolution?: string;

  /** Identity document IDs to attach as visual-identity reference inputs (images / PDFs). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  referenceDocumentIds?: string[];

  /** Previously-generated image IDs to attach as reference inputs (canvas edit / variation). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  referenceImageIds?: string[];
}
