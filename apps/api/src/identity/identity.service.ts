import { Injectable, NotFoundException } from '@nestjs/common';
import type { IdentityDocument } from '@prisma/client';
import { extname, isAbsolute, join } from 'node:path';
import { unlink, mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/prisma/prisma.service';
import type { CreateAssetDto } from './dto/identity.dto';

function parsePalette(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as string[]) : [];
  } catch {
    return [];
  }
}

function serializeDocument(d: IdentityDocument) {
  return { id: d.id, name: d.name, size: d.size, ext: d.ext, addedAt: d.addedAt };
}

@Injectable()
export class IdentityService {
  constructor(private readonly prisma: PrismaService) {}

  /** Full brand identity — palette + assets + documents. Powers the MCP get_identity tool. */
  async getFullIdentity(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { identityAssets: true, identityDocuments: { orderBy: { addedAt: 'desc' } } },
    });
    if (!project) throw new NotFoundException('Project not found');
    return {
      projectId,
      clientName: project.clientName,
      clientDetails: project.clientDetails,
      palette: parsePalette(project.palette),
      assets: project.identityAssets.map((a) => ({
        id: a.id,
        name: a.name,
        kind: a.kind,
        swatch: a.swatch,
      })),
      documents: project.identityDocuments.map(serializeDocument),
    };
  }

  async listDocuments(projectId: string) {
    await this.assertProject(projectId);
    const docs = await this.prisma.identityDocument.findMany({
      where: { projectId },
      orderBy: { addedAt: 'desc' },
    });
    return docs.map(serializeDocument);
  }

  async addDocument(projectId: string, file: Express.Multer.File) {
    await this.assertProject(projectId);
    const doc = await this.prisma.identityDocument.create({
      data: {
        projectId,
        name: file.originalname,
        size: file.size,
        ext: extname(file.originalname).replace(/^\./, '') || 'file',
        storagePath: file.path,
      },
    });
    return serializeDocument(doc);
  }

  /** Add an identity document from raw base64 data (used by the MCP upload tool). */
  async addDocumentFromBase64(projectId: string, name: string, ext: string, base64: string) {
    await this.assertProject(projectId);
    const storageDir = process.env.STORAGE_DIR ?? './storage';
    const dir = isAbsolute(storageDir)
      ? join(storageDir, 'documents')
      : join(process.cwd(), storageDir, 'documents');
    await mkdir(dir, { recursive: true });
    const buf = Buffer.from(base64.replace(/^data:[^,]+,/, ''), 'base64');
    const filepath = join(dir, randomUUID());
    await writeFile(filepath, buf);
    const cleanExt = (ext || extname(name)).replace(/^\./, '').toLowerCase() || 'png';
    const doc = await this.prisma.identityDocument.create({
      data: { projectId, name, size: buf.length, ext: cleanExt, storagePath: filepath },
    });
    return serializeDocument(doc);
  }

  // The :projectId in the URL is part of the identity of these records. Loading
  // by id alone let any document id resolve under any project path, which only
  // holds while every user can see every project — do not weaken it again.
  async getDocumentFile(projectId: string, id: string): Promise<{ path: string; name: string }> {
    const doc = await this.prisma.identityDocument.findFirst({ where: { id, projectId } });
    if (!doc) throw new NotFoundException('Document not found');
    return { path: doc.storagePath, name: doc.name };
  }

  async removeDocument(projectId: string, id: string): Promise<void> {
    const doc = await this.prisma.identityDocument.findFirst({ where: { id, projectId } });
    if (!doc) throw new NotFoundException('Document not found');
    await this.prisma.identityDocument.delete({ where: { id } });
    await unlink(doc.storagePath).catch(() => undefined);
  }

  async addAsset(projectId: string, dto: CreateAssetDto) {
    await this.assertProject(projectId);
    const asset = await this.prisma.identityAsset.create({
      data: { projectId, name: dto.name, kind: dto.kind, swatch: dto.swatch },
    });
    return { id: asset.id, name: asset.name, kind: asset.kind, swatch: asset.swatch };
  }

  async removeAsset(projectId: string, id: string): Promise<void> {
    const asset = await this.prisma.identityAsset.findFirst({ where: { id, projectId } });
    if (!asset) throw new NotFoundException('Asset not found');
    await this.prisma.identityAsset.delete({ where: { id } });
  }

  private async assertProject(projectId: string): Promise<void> {
    const exists = await this.prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!exists) throw new NotFoundException('Project not found');
  }
}
