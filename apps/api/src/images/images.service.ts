import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ModelId, TierId, type Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, isAbsolute, join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/prisma/prisma.service';
import { serializeImage } from './image.serializer';

export interface ImageFilters {
  projectId?: string;
  model?: ModelId;
  sharedOnly?: boolean;
}

const ALLOWED_UPLOAD_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);

/**
 * Magic-byte check. The extension says what a caller claims; this says what the
 * bytes are, which is what matters when the file is served back over HTTP.
 */
function looksLikeImage(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const hex = buf.subarray(0, 12).toString('hex');
  return (
    hex.startsWith('89504e47') || // PNG
    hex.startsWith('ffd8ff') || // JPEG
    hex.startsWith('47494638') || // GIF
    (hex.startsWith('52494646') && buf.subarray(8, 12).toString('ascii') === 'WEBP')
  );
}

const UPLOAD_GRAD = { from: 'oklch(0.62 0.13 150)', to: 'oklch(0.34 0.05 155)', angle: 135 };

@Injectable()
export class ImagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async getById(id: string) {
    const img = await this.prisma.generatedImage.findUnique({ where: { id } });
    if (!img) throw new NotFoundException('Image not found');
    return serializeImage(img);
  }

  /** Store an uploaded image as a real GeneratedImage (usable in canvas / gallery / edits). */
  async createFromUpload(projectId: string, base64: string, ext = 'png', prompt = 'Uploaded image') {
    const p = await this.prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!p) throw new NotFoundException('Project not found');

    const storageDir = this.config.get<string>('storageDir') ?? './storage';
    const dir = isAbsolute(storageDir)
      ? join(storageDir, 'uploads', 'generated')
      : join(process.cwd(), storageDir, 'uploads', 'generated');
    await mkdir(dir, { recursive: true });

    // basename() is a second line of defence behind the DTO allowlist: even if
    // a caller reaches this method directly, the extension cannot escape `dir`.
    const cleanExt = basename((ext || 'png').replace(/^\./, '').toLowerCase());
    if (!ALLOWED_UPLOAD_EXTS.has(cleanExt)) {
      throw new BadRequestException(`Unsupported image type: ${cleanExt}`);
    }
    const filename = `${randomUUID()}.${cleanExt}`;
    const buf = Buffer.from(base64.replace(/^data:[^,]+,/, ''), 'base64');
    // Invalid base64 decodes to an empty buffer, which used to be written as a
    // 0-byte file and reported as a success.
    if (buf.length === 0) throw new BadRequestException('Image data is empty or not valid base64');
    if (!looksLikeImage(buf)) throw new BadRequestException('Uploaded data is not a recognised image');
    await writeFile(join(dir, filename), buf);

    const publicUrl = (this.config.get<string>('publicUrl') ?? 'http://localhost:4000').replace(/\/$/, '');
    const img = await this.prisma.generatedImage.create({
      data: {
        projectId,
        prompt,
        model: ModelId.nano_banana,
        tier: TierId.batch,
        aspect: 'square',
        ratioW: 1,
        ratioH: 1,
        shared: false,
        storagePath: `${publicUrl}/uploads/generated/${filename}`,
        gradFrom: UPLOAD_GRAD.from,
        gradTo: UPLOAD_GRAD.to,
        gradAngle: UPLOAD_GRAD.angle,
      },
    });
    return serializeImage(img);
  }

  async listForProject(projectId: string) {
    const images = await this.prisma.generatedImage.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
    return images.map(serializeImage);
  }

  async listAll(filters: ImageFilters) {
    const where: Prisma.GeneratedImageWhereInput = {};
    if (filters.projectId) where.projectId = filters.projectId;
    if (filters.model) where.model = filters.model;
    if (filters.sharedOnly) where.shared = true;
    const images = await this.prisma.generatedImage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return images.map(serializeImage);
  }

  async remove(id: string): Promise<void> {
    const img = await this.prisma.generatedImage.findUnique({
      where: { id },
      select: { id: true, storagePath: true },
    });
    if (!img) throw new NotFoundException('Image not found');
    await this.prisma.generatedImage.delete({ where: { id } });
    // Deleting the row used to leave the file on disk forever, so storage only
    // ever grew. Best-effort: a missing file must not fail the delete.
    await this.unlinkStored(img.storagePath);
  }

  /** Map a stored public URL back to its local path and remove the file. */
  private async unlinkStored(storagePath: string | null): Promise<void> {
    const rel = storagePath?.split('/uploads/')[1];
    if (!rel) return;
    const storageDir = this.config.get<string>('storageDir') ?? './storage';
    const base = isAbsolute(storageDir)
      ? join(storageDir, 'uploads')
      : join(process.cwd(), storageDir, 'uploads');
    // basename-per-segment guards against a traversal sequence that somehow
    // reached the database.
    const safe = rel.split('/').map((seg) => basename(seg)).join('/');
    await unlink(join(base, safe)).catch(() => undefined);
  }

  /** Remove every stored file for a project. Called before the cascade delete. */
  async purgeProjectFiles(projectId: string): Promise<void> {
    const images = await this.prisma.generatedImage.findMany({
      where: { projectId },
      select: { storagePath: true },
    });
    await Promise.all(images.map((i) => this.unlinkStored(i.storagePath)));
  }

  async share(id: string, expiresInDays?: number) {
    const img = await this.prisma.generatedImage.findUnique({ where: { id }, select: { id: true } });
    if (!img) throw new NotFoundException('Image not found');

    const token = randomBytes(16).toString('hex');
    const expiresAt =
      expiresInDays && expiresInDays > 0 ? new Date(Date.now() + expiresInDays * 86_400_000) : null;

    await this.prisma.generatedImage.update({ where: { id }, data: { shared: true } });
    const link = await this.prisma.shareLink.create({ data: { imageId: id, token, expiresAt } });
    return { token: link.token, expiresAt: link.expiresAt };
  }

  async unshare(id: string): Promise<void> {
    const img = await this.prisma.generatedImage.findUnique({ where: { id }, select: { id: true } });
    if (!img) throw new NotFoundException('Image not found');
    await this.prisma.shareLink.deleteMany({ where: { imageId: id } });
    await this.prisma.generatedImage.update({ where: { id }, data: { shared: false } });
  }

  /** Public — resolve a share token to the image (no auth). */
  async resolvePublic(token: string) {
    const link = await this.prisma.shareLink.findUnique({
      where: { token },
      include: { image: true },
    });
    // `shared` is the kill switch: unshare() clears it, so a token that leaked
    // before revocation stops resolving even if the row survives.
    if (!link || !link.image.shared || (link.expiresAt && link.expiresAt < new Date())) {
      throw new NotFoundException('Share link not found or expired');
    }
    return serializeImage(link.image);
  }

  /**
   * Public resolver for a shared image (no auth).
   *
   * Only a real ShareLink token is accepted. An earlier build also honoured a
   * `"{imageId}-{projectId}"` pair, which let anyone who knew two cuids read an
   * image that was never shared, and survived revocation because unshare()
   * deletes ShareLink rows only. Do not reintroduce it.
   */
  async resolveSharedImage(token: string) {
    return this.resolvePublic(token);
  }
}
