import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { serializeCampaign } from './serializers';
import type { CreateCampaignDto, UpdateCampaignDto } from './dto/campaign.dto';

/**
 * MCP callers pass dates as free strings, so `new Date(garbage)` would reach
 * Prisma as Invalid Date and surface as a 500. Reject it at the edge instead.
 */
function parseDate(value: string, field: string): Date {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new BadRequestException(`${field} is not a valid date`);
  return d;
}

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertProject(projectId: string) {
    const p = await this.prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!p) throw new NotFoundException('Project not found');
  }

  async listForProject(projectId: string) {
    await this.assertProject(projectId);
    const rows = await this.prisma.campaign.findMany({
      where: { projectId },
      orderBy: { startDate: 'asc' },
    });
    return rows.map(serializeCampaign);
  }

  async create(projectId: string, dto: CreateCampaignDto) {
    await this.assertProject(projectId);
    const c = await this.prisma.campaign.create({
      data: {
        projectId,
        name: dto.name,
        description: dto.description ?? '',
        color: dto.color ?? 'oklch(0.62 0.13 150)',
        startDate: parseDate(dto.startDate, 'startDate'),
        endDate: parseDate(dto.endDate, 'endDate'),
      },
    });
    return serializeCampaign(c);
  }

  async update(id: string, dto: UpdateCampaignDto) {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Campaign not found');
    const c = await this.prisma.campaign.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        color: dto.color,
        startDate: dto.startDate ? parseDate(dto.startDate, 'startDate') : undefined,
        endDate: dto.endDate ? parseDate(dto.endDate, 'endDate') : undefined,
      },
    });
    return serializeCampaign(c);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Campaign not found');
    await this.prisma.campaign.delete({ where: { id } });
  }
}
