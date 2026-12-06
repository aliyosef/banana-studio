import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { serializePost } from './serializers';
import { MailerService } from './mailer.service';
import type { CreatePostDto, UpdatePostDto } from './dto/post.dto';

const withImage = { image: { select: { id: true, storagePath: true } } };

/** MCP callers pass free strings; an Invalid Date must be a 400, not a 500. */
function parseDate(value: string, field: string): Date {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new BadRequestException(`${field} is not a valid date`);
  return d;
}

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  private async assertProject(projectId: string) {
    const p = await this.prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!p) throw new NotFoundException('Project not found');
  }

  async listForProject(projectId: string, campaignId?: string) {
    await this.assertProject(projectId);
    const rows = await this.prisma.post.findMany({
      where: { projectId, ...(campaignId ? { campaignId } : {}) },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'asc' }],
      include: withImage,
    });
    return rows.map(serializePost);
  }

  private toData(dto: CreatePostDto | UpdatePostDto): Prisma.PostUncheckedUpdateInput {
    return {
      imageId: dto.imageId,
      campaignId: dto.campaignId,
      title: dto.title,
      caption: dto.caption,
      platforms: dto.platforms !== undefined ? JSON.stringify(dto.platforms) : undefined,
      status: dto.status,
      isPaid: dto.isPaid,
      budget: dto.budget,
      scheduledAt: dto.scheduledAt !== undefined ? (dto.scheduledAt ? parseDate(dto.scheduledAt, 'scheduledAt') : null) : undefined,
      publishedAt: dto.publishedAt !== undefined ? (dto.publishedAt ? parseDate(dto.publishedAt, 'publishedAt') : null) : undefined,
      reminderAt: dto.reminderAt !== undefined ? (dto.reminderAt ? parseDate(dto.reminderAt, 'reminderAt') : null) : undefined,
      results: dto.results !== undefined ? JSON.stringify(dto.results) : undefined,
    };
  }

  async create(projectId: string, dto: CreatePostDto) {
    await this.assertProject(projectId);
    const p = await this.prisma.post.create({
      data: {
        ...(this.toData(dto) as Prisma.PostUncheckedCreateInput),
        projectId,
      },
      include: withImage,
    });
    return serializePost(p);
  }

  async update(id: string, dto: UpdatePostDto) {
    const existing = await this.prisma.post.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Post not found');
    // A reminder edit re-arms the (possibly already sent) reminder.
    const rearm = dto.reminderAt !== undefined ? { reminderSent: false } : {};
    const p = await this.prisma.post.update({
      where: { id },
      data: { ...this.toData(dto), ...rearm },
      include: withImage,
    });
    return serializePost(p);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.post.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Post not found');
    await this.prisma.post.delete({ where: { id } });
  }

  /** Send a reminder email for a post now (manual trigger). */
  async sendReminder(id: string, to: string) {
    await this.mailer.assertKnownRecipient(to);
    const p = await this.prisma.post.findUnique({ where: { id }, include: { project: true } });
    if (!p) throw new NotFoundException('Post not found');
    const e = MailerService.escapeHtml;
    const when = p.scheduledAt ? new Date(p.scheduledAt).toLocaleString() : 'unscheduled';
    const platforms = (() => {
      try {
        return (JSON.parse(p.platforms) as string[]).join(', ');
      } catch {
        return '';
      }
    })();
    await this.mailer.send({
      to,
      subject: `Reminder: "${p.title || 'Post'}" for ${p.project.name}`,
      // Every interpolated value is member-supplied; escape before it lands in
      // the operator's inbox as HTML.
      html: `<h2>Post reminder</h2>
        <p><strong>${e(p.title || 'Untitled post')}</strong></p>
        <p>Project: ${e(p.project.name)}</p>
        <p>Scheduled: ${e(when)}</p>
        <p>Platforms: ${e(platforms || '—')}</p>
        <p>${e(p.caption || '')}</p>`,
    });
    await this.prisma.post.update({ where: { id }, data: { reminderSent: true } });
    return { sent: true };
  }
}
