import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Settings } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { decryptSecret, encryptSecret, maskSecret } from '@/common/crypto.util';
import { Logger } from '@nestjs/common';
import type { UpdateSettingsDto } from './dto/settings.dto';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get key(): string {
    return this.config.getOrThrow<string>('encryptionKey');
  }

  /** Ensure the singleton row exists. */
  private async ensure(): Promise<Settings> {
    return this.prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  }

  /** Public view — secrets are masked, never returned in clear. */
  async get() {
    const s = await this.ensure();
    const apiKey = s.apiKeyEnc ? decryptSecret(s.apiKeyEnc, this.key) : '';
    const smtpPass = s.smtpPassEnc ? decryptSecret(s.smtpPassEnc, this.key) : '';
    // A stored-but-unreadable secret means ENCRYPTION_KEY changed. Reporting it
    // as simply absent sends the operator hunting for a missing key that is
    // actually there, while generation silently falls back to mock output.
    const apiKeyUndecryptable = !!s.apiKeyEnc && !apiKey;
    const smtpPassUndecryptable = !!s.smtpPassEnc && !smtpPass;
    if (apiKeyUndecryptable || smtpPassUndecryptable) {
      this.logger.error(
        'A stored secret could not be decrypted — ENCRYPTION_KEY does not match the value used to save it.',
      );
    }
    return {
      hasApiKey: !!apiKey,
      apiKeyUndecryptable,
      smtpPassUndecryptable,
      apiKeyMasked: apiKey ? maskSecret(apiKey) : '',
      endpoint: s.endpoint,
      defaultModel: s.defaultModel,
      defaultTier: s.defaultTier,
      defaultAspect: s.defaultAspect,
      defaultCount: s.defaultCount,
      smtpHost: s.smtpHost ?? '',
      smtpPort: s.smtpPort ?? 587,
      smtpUser: s.smtpUser ?? '',
      smtpFrom: s.smtpFrom ?? '',
      smtpSecure: s.smtpSecure,
      hasSmtpPass: !!smtpPass,
      smtpPassMasked: smtpPass ? maskSecret(smtpPass) : '',
    };
  }

  /**
   * Generation defaults for any signed-in user. Deliberately carries no secret,
   * no SMTP host and no provider endpoint, so the Studio can read it without
   * the admin-only `get()` view.
   */
  async getPublicDefaults() {
    const s = await this.ensure();
    return {
      defaultModel: s.defaultModel,
      defaultTier: s.defaultTier,
      defaultAspect: s.defaultAspect,
      defaultCount: s.defaultCount,
    };
  }

  async update(dto: UpdateSettingsDto) {
    await this.ensure();
    await this.prisma.settings.update({
      where: { id: 1 },
      data: {
        apiKeyEnc:
          dto.apiKey !== undefined
            ? dto.apiKey
              ? encryptSecret(dto.apiKey, this.key)
              : null
            : undefined,
        endpoint: dto.endpoint,
        defaultModel: dto.defaultModel,
        defaultTier: dto.defaultTier,
        defaultAspect: dto.defaultAspect,
        defaultCount: dto.defaultCount,
        smtpHost: dto.smtpHost,
        smtpPort: dto.smtpPort,
        smtpUser: dto.smtpUser,
        smtpFrom: dto.smtpFrom,
        smtpSecure: dto.smtpSecure,
        smtpPassEnc:
          dto.smtpPass !== undefined
            ? dto.smtpPass
              ? encryptSecret(dto.smtpPass, this.key)
              : null
            : undefined,
      },
    });
    return this.get();
  }

  /** Internal — decrypted SMTP config for the mailer. */
  async getSmtpConfig(): Promise<{
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
    secure: boolean;
  } | null> {
    const s = await this.ensure();
    if (!s.smtpHost) return null;
    return {
      host: s.smtpHost,
      port: s.smtpPort ?? 587,
      user: s.smtpUser ?? '',
      pass: s.smtpPassEnc ? decryptSecret(s.smtpPassEnc, this.key) : '',
      from: s.smtpFrom || s.smtpUser || 'no-reply@banana.studio',
      secure: s.smtpSecure,
    };
  }

  /** Internal — decrypted key + endpoint for the generation adapter. */
  async getProviderConfig(): Promise<{ apiKey: string; endpoint: string }> {
    const s = await this.ensure();
    const apiKey = s.apiKeyEnc ? decryptSecret(s.apiKeyEnc, this.key) : this.config.get<string>('nanoBanana.apiKey') ?? '';
    return { apiKey, endpoint: s.endpoint };
  }

  async getDefaults(): Promise<Settings> {
    return this.ensure();
  }
}
