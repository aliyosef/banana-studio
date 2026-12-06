import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Project, IdentityAsset } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ImagesService } from '@/images/images.service';
import type { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';

type ProjectWithMeta = Project & {
  identityAssets?: IdentityAsset[];
  _count?: { images: number };
};

function parsePalette(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as string[]) : [];
  } catch {
    return [];
  }
}

export function serializeProject(p: ProjectWithMeta) {
  return {
    id: p.id,
    name: p.name,
    clientName: p.clientName,
    clientDetails: p.clientDetails,
    status: p.status,
    accent: p.accent,
    palette: parsePalette(p.palette),
    imageCount: p._count?.images ?? 0,
    identity: (p.identityAssets ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind,
      swatch: a.swatch,
    })),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

const DEFAULT_PALETTE = ['oklch(0.55 0.12 150)', 'oklch(0.4 0.06 150)', 'oklch(0.9 0.04 120)'];

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: ImagesService,
  ) {}

  async list() {
    const projects = await this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: { identityAssets: true, _count: { select: { images: true } } },
    });
    return projects.map(serializeProject);
  }

  async get(id: string) {
    const project = await this.findOrThrow(id);
    return serializeProject(project);
  }

  async create(dto: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        clientName: dto.clientName,
        clientDetails: dto.clientDetails ?? '',
        status: dto.status,
        accent: dto.accent,
        palette: JSON.stringify(dto.palette ?? DEFAULT_PALETTE),
      },
      include: { identityAssets: true, _count: { select: { images: true } } },
    });
    return serializeProject(project);
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.findOrThrow(id);
    const data: Prisma.ProjectUpdateInput = {
      name: dto.name,
      clientName: dto.clientName,
      clientDetails: dto.clientDetails,
      status: dto.status,
      accent: dto.accent,
    };
    if (dto.palette) data.palette = JSON.stringify(dto.palette);

    const project = await this.prisma.project.update({
      where: { id },
      data,
      include: { identityAssets: true, _count: { select: { images: true } } },
    });
    return serializeProject(project);
  }

  async remove(id: string): Promise<void> {
    await this.findOrThrow(id);
    // The DB cascade removes the rows; the files it points at are ours to
    // clean up. Done first, because after the cascade we cannot find them.
    await this.images.purgeProjectFiles(id);
    await this.prisma.project.delete({ where: { id } });
  }

  private async findOrThrow(id: string): Promise<ProjectWithMeta> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { identityAssets: true, _count: { select: { images: true } } },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }
}
