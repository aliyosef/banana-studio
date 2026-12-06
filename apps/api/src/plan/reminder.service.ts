import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { MailerService } from './mailer.service';

const SWEEP_INTERVAL_MS = 60_000; // check for due reminders every minute

/**
 * Lightweight reminder sweeper: every minute, finds posts whose reminderAt has
 * passed (and not yet sent) and emails the project owner. No external scheduler
 * dependency — a guarded setInterval keeps it simple and restart-safe.
 */
/** Consecutive failures before a reminder is abandoned. */
const MAX_REMINDER_ATTEMPTS = 3;

@Injectable()
export class ReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReminderService.name);
  private timer: NodeJS.Timeout | undefined;
  private running = false;
  /** postId -> consecutive send failures, so a broken post cannot loop forever. */
  private readonly failures = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
    if (this.timer.unref) this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async sweep() {
    if (this.running) return;
    this.running = true;
    try {
      if (!(await this.mailer.isConfigured())) return; // no SMTP → nothing to do

      const due = await this.prisma.post.findMany({
        where: { reminderSent: false, reminderAt: { not: null, lte: new Date() } },
        include: { project: true },
        take: 20,
      });
      if (due.length === 0) return;

      const owner = await this.prisma.user.findFirst({ where: { role: 'owner' } });
      const to = owner?.email;
      if (!to) return;

      for (const p of due) {
        try {
          const when = p.scheduledAt ? new Date(p.scheduledAt).toLocaleString() : 'unscheduled';
          await this.mailer.send({
            to,
            subject: `Reminder: "${p.title || 'Post'}" — ${p.project.name}`,
            // Member-supplied values — escape before sending as HTML.
            html: `<h2>Post reminder</h2>
              <p><strong>${MailerService.escapeHtml(p.title || 'Untitled post')}</strong></p>
              <p>Project: ${MailerService.escapeHtml(p.project.name)}</p>
              <p>Scheduled: ${MailerService.escapeHtml(when)}</p>
              <p>${MailerService.escapeHtml(p.caption || '')}</p>`,
          });
          await this.prisma.post.update({ where: { id: p.id }, data: { reminderSent: true } });
          this.failures.delete(p.id);
          this.logger.log(`Sent reminder for post ${p.id} to ${to}`);
        } catch (err) {
          // Without this the sweep retries the same failing post every minute
          // for ever. Three attempts, then mark it sent so the queue drains;
          // the log is the record that it did not actually go out.
          const attempts = (this.failures.get(p.id) ?? 0) + 1;
          this.failures.set(p.id, attempts);
          this.logger.warn(
            `Reminder for post ${p.id} failed (attempt ${attempts}/${MAX_REMINDER_ATTEMPTS}): ${(err as Error).message}`,
          );
          if (attempts >= MAX_REMINDER_ATTEMPTS) {
            await this.prisma.post.update({ where: { id: p.id }, data: { reminderSent: true } });
            this.failures.delete(p.id);
            this.logger.error(`Giving up on the reminder for post ${p.id} after ${attempts} attempts`);
          }
        }
      }
    } catch (err) {
      this.logger.warn(`Reminder sweep failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
