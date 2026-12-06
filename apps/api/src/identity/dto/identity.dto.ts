import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { IdentityKind } from '@prisma/client';

export class CreateAssetDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(IdentityKind)
  kind!: IdentityKind;

  @IsOptional()
  @IsString()
  swatch?: string;
}
