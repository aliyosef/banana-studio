import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { SettingsService } from '@/settings/settings.service';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  constructor(
    private readonly settings: SettingsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Recipients are limited to addresses that belong to a user of this
   * workspace. Without this, any member could use the operator's SMTP server
   * to send arbitrary HTML to arbitrary addresses — an open relay with the
   * operator's reputation attached.
   */
  async assertKnownRecipient(to: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: to }, select: { id: true } });
    if (!user) {
      throw new UnprocessableEntityException('Recipient must be a member of this workspace');
    }
  }

  async isConfigured(): Promise<boolean> {
    return !!(await this.settings.getSmtpConfig());
  }

  /** Send an email using the configured SMTP server. Throws 422 if not configured / on failure. */
  async send(opts: { to: string; subject: string; html: string; text?: string }): Promise<void> {
    const cfg = await this.settings.getSmtpConfig();
    if (!cfg) {
      throw new UnprocessableEntityException('SMTP is not configured. Add it in Settings → Email.');
    }
    const transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
    });
    try {
      await transport.sendMail({
        from: cfg.from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text ?? opts.html.replace(/<[^>]+>/g, ' '),
      });
    } catch (err) {
      // The raw SMTP error names the host and can echo credentials state.
      this.logger.error(`SMTP send failed: ${(err as Error).message}`);
      throw new UnprocessableEntityException(
        'Email send failed. Check Settings → Email and the server logs.',
      );
    }
  }

  /**
   * Escape a value for interpolation into an HTML email body. Post titles,
   * captions and project names are member-supplied and used to land markup in
   * the operator's inbox.
   */
  static escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Fill {{placeholders}} in a template body/subject. */
  render(template: string, vars: Record<string, string>): string {
    return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, k: string) => vars[k] ?? '');
  }
}
