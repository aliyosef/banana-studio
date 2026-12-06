import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UploadImageDto {
  /** Base64-encoded image bytes (with or without a `data:` URI prefix). */
  @IsString()
  @MinLength(1)
  base64!: string;

  /**
   * File extension. Allowlisted, not merely length-capped: the value becomes
   * part of a filename under the publicly served uploads directory, so a free
   * string allows both path traversal and serving active content (.html/.svg)
   * from the API origin.
   */
  @IsOptional()
  @IsString()
  @IsIn(['png', 'jpg', 'jpeg', 'webp', 'gif'])
  ext?: string;

  /** Optional label / origin prompt shown in the gallery. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  prompt?: string;
}
