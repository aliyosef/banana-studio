import { IsInt, IsOptional, Min } from 'class-validator';

export class ShareDto {
  /** 0 or omitted = never expires; otherwise days until expiry. */
  @IsOptional()
  @IsInt()
  @Min(0)
  expiresInDays?: number;
}
