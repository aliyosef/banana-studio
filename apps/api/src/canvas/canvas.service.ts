import { Injectable, NotFoundException } from '@nestjs/common';
import type { Canvas, ModelId } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import type { CreateCanvasDto, UpdateCanvasDto } from './dto/canvas.dto';

function parseArray(raw: string): unknown[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function serializeCanvas(c: Canvas) {
  return {
    id: c.id,
    projectId: c.projectId,
    name: c.name,
    model: c.model,
    nodes: parseArray(c.nodes),
    edges: parseArray(c.edges),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

@Injectable()
export class CanvasService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProject(projectId: string) {
    await this.assertProject(projectId);
    const canvases = await this.prisma.canvas.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return canvases.map(serializeCanvas);
  }

  async get(id: string) {
    return serializeCanvas(await this.findOrThrow(id));
  }

  async create(projectId: string, dto: CreateCanvasDto) {
    await this.assertProject(projectId);
    const canvas = await this.prisma.canvas.create({
      data: {
        projectId,
        name: dto.name,
        model: dto.model ?? 'nano_banana_2_1',
        nodes: JSON.stringify(dto.nodes ?? []),
        edges: JSON.stringify(dto.edges ?? []),
      },
    });
    return serializeCanvas(canvas);
  }

  async update(id: string, dto: UpdateCanvasDto) {
    await this.findOrThrow(id);
    const canvas = await this.prisma.canvas.update({
      where: { id },
      data: {
        name: dto.name,
        model: dto.model,
        nodes: dto.nodes !== undefined ? JSON.stringify(dto.nodes) : undefined,
        edges: dto.edges !== undefined ? JSON.stringify(dto.edges) : undefined,
      },
    });
    return serializeCanvas(canvas);
  }

  async remove(id: string): Promise<void> {
    await this.findOrThrow(id);
    await this.prisma.canvas.delete({ where: { id } });
  }

  async copyToProject(id: string, toProjectId: string, name?: string) {
    const source = await this.findOrThrow(id);
    await this.assertProject(toProjectId);
    const canvas = await this.prisma.canvas.create({
      data: {
        projectId: toProjectId,
        name: name ?? `${source.name} (copy)`,
        model: source.model,
        nodes: source.nodes,
        edges: source.edges,
      },
    });
    return serializeCanvas(canvas);
  }

  /** Raw helpers for the MCP server (granular node ops). */
  async setGraph(id: string, nodes: unknown[], edges: unknown[], model?: ModelId) {
    await this.findOrThrow(id);
    const canvas = await this.prisma.canvas.update({
      where: { id },
      data: { nodes: JSON.stringify(nodes), edges: JSON.stringify(edges), model },
    });
    return serializeCanvas(canvas);
  }

  private async findOrThrow(id: string): Promise<Canvas> {
    const canvas = await this.prisma.canvas.findUnique({ where: { id } });
    if (!canvas) throw new NotFoundException('Canvas not found');
    return canvas;
  }

  private async assertProject(projectId: string): Promise<void> {
    const exists = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('Project not found');
  }
}
