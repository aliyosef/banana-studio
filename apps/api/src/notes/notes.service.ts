import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';

const noteInclude = {
  author: { select: { id: true, name: true, hue: true } },
} satisfies Prisma.NoteInclude;

type NoteWithAuthor = Prisma.NoteGetPayload<{ include: typeof noteInclude }>;

function serialize(n: NoteWithAuthor) {
  return {
    id: n.id,
    projectId: n.projectId,
    authorId: n.authorId,
    author: n.author,
    body: n.body,
    at: n.createdAt,
  };
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProject(projectId: string) {
    await this.assertProject(projectId);
    const notes = await this.prisma.note.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      include: noteInclude,
    });
    return notes.map(serialize);
  }

  async create(projectId: string, authorId: string, body: string) {
    await this.assertProject(projectId);
    const note = await this.prisma.note.create({
      data: { projectId, authorId, body },
      include: noteInclude,
    });
    return serialize(note);
  }

  async remove(id: string): Promise<void> {
    const note = await this.prisma.note.findUnique({ where: { id }, select: { id: true } });
    if (!note) throw new NotFoundException('Note not found');
    await this.prisma.note.delete({ where: { id } });
  }

  private async assertProject(projectId: string): Promise<void> {
    const exists = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('Project not found');
  }
}
