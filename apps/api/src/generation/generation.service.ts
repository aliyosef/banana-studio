import { Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { PrismaService } from '@/prisma/prisma.service';
import { SettingsService } from '@/settings/settings.service';
import { serializeImage } from '@/images/image.serializer';
import { NanoBananaService, type ReferenceInput } from './nano-banana.service';
import { ModelId, TierId } from '@prisma/client';
import type { GenerateDto } from './dto/generate.dto';

/** File extensions Gemini accepts as reference inputs → their MIME types. */
const REFERENCE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
  pdf: 'application/pdf',
};

const MAX_REFERENCES = 6;
const MAX_REFERENCE_BYTES = 4 * 1024 * 1024; // 4MB per file (Gemini inline-data limit)
const MAX_REFERENCE_TOTAL_BYTES = 14 * 1024 * 1024; // aggregate cap across all refs (< 20MB request limit)

/** Hard ceiling on images per request, matching GenerateDto's @Max(10). */
const MAX_COUNT = 10;

function isModelId(v: unknown): v is ModelId {
  return typeof v === 'string' && (Object.values(ModelId) as string[]).includes(v);
}

function isTierId(v: unknown): v is TierId {
  return typeof v === 'string' && (Object.values(TierId) as string[]).includes(v);
}

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  private readonly uploadsBase: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly nano: NanoBananaService,
    private readonly config: ConfigService,
  ) {
    const storageDir = this.config.get<string>('storageDir') ?? './storage';
    this.uploadsBase = isAbsolute(storageDir)
      ? join(storageDir, 'uploads')
      : join(process.cwd(), storageDir, 'uploads');
  }

  async generate(projectId: string, dto: GenerateDto) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const defaults = await this.settings.getDefaults();
    // GenerateDto validates the HTTP path, but canvas nodes reach this method
    // with arbitrary JSON from the stored document (`node.data.count` and
    // friends are typed `unknown`). Clamping here covers every caller, so a
    // node saying `count: 5000` cannot fan out into 5000 Gemini requests.
    const model = isModelId(dto.model) ? dto.model : defaults.defaultModel;
    const tier = isTierId(dto.tier) ? dto.tier : defaults.defaultTier;
    const requested = Number(dto.count ?? defaults.defaultCount);
    const count = Number.isFinite(requested)
      ? Math.min(MAX_COUNT, Math.max(1, Math.trunc(requested)))
      : 1;
    const aspect = dto.aspect ?? defaults.defaultAspect;
    // Stored ratio defaults to 1:1; the ratio SENT to the model is left undefined
    // when the caller didn't specify one (e.g. edits) so the model preserves the
    // source image's native ratio instead of being forced to a square.
    const ratioW = dto.ratioW ?? 1;
    const ratioH = dto.ratioH ?? 1;

    const wantsRefs =
      (dto.referenceDocumentIds?.length ?? 0) + (dto.referenceImageIds?.length ?? 0) > 0;
    let references: ReferenceInput[] = [];
    if (wantsRefs) {
      // Don't read files off disk in mock mode (no key) — they'd be discarded.
      const hasKey = !!(await this.settings.getProviderConfig()).apiKey;
      if (hasKey) {
        references = this.capTotalBytes(
          [
            ...(await this.loadReferences(projectId, dto.referenceDocumentIds)),
            ...(await this.loadImageReferences(projectId, dto.referenceImageIds)),
          ].slice(0, MAX_REFERENCES),
        );
      } else {
        this.logger.warn('References requested but no API key configured — skipping (mock mode).');
      }
    }

    let assets;
    try {
      assets = await this.nano.generate({
        prompt: dto.prompt,
        negative: dto.negative,
        model,
        tier,
        count,
        ratioW: dto.ratioW,
        ratioH: dto.ratioH,
        resolution: dto.resolution,
        references,
      });
    } catch (err) {
      // Surface the model's reason to the client (422) instead of a fake image.
      this.logger.warn(`Generation failed for project ${projectId}: ${(err as Error).message}`);
      throw new UnprocessableEntityException((err as Error).message || 'Image generation failed');
    }

    const created = await Promise.all(
      assets.map((a) =>
        this.prisma.generatedImage.create({
          data: {
            projectId,
            prompt: dto.prompt,
            model,
            tier,
            aspect,
            ratioW,
            ratioH,
            shared: false,
            storagePath: a.url ?? null,
            gradFrom: a.grad.from,
            gradTo: a.grad.to,
            gradAngle: a.grad.angle,
          },
        }),
      ),
    );

    return created.map(serializeImage);
  }

  /**
   * Load the selected identity documents as Gemini reference inputs. Scoped to
   * the project (prevents cross-project leakage), capped in count and size, and
   * silently skips unsupported/missing/oversized files.
   */
  private async loadReferences(
    projectId: string,
    ids?: string[],
  ): Promise<ReferenceInput[]> {
    if (!ids?.length) return [];

    const docs = await this.prisma.identityDocument.findMany({
      where: { id: { in: ids }, projectId },
    });
    // Preserve the caller's ordering (findMany order is not guaranteed).
    const byId = new Map(docs.map((d) => [d.id, d]));
    const ordered = ids.map((id) => byId.get(id)).filter((d): d is NonNullable<typeof d> => !!d);

    const refs: ReferenceInput[] = [];
    for (const doc of ordered) {
      if (refs.length >= MAX_REFERENCES) break;
      const mimeType = REFERENCE_MIME[doc.ext.toLowerCase()];
      if (!mimeType) continue;
      try {
        const buf = await readFile(doc.storagePath);
        if (buf.length === 0 || buf.length > MAX_REFERENCE_BYTES) continue;
        refs.push({ mimeType, data: buf.toString('base64') });
      } catch {
        this.logger.warn(`Reference document ${doc.id} unreadable at ${doc.storagePath}`);
      }
    }
    return refs;
  }

  /**
   * Load previously-generated images (canvas edit/variation inputs) as references.
   * Their `storagePath` is a public URL, so map it back to the local uploads path.
   */
  private async loadImageReferences(
    projectId: string,
    ids?: string[],
  ): Promise<ReferenceInput[]> {
    if (!ids?.length) return [];

    const imgs = await this.prisma.generatedImage.findMany({
      where: { id: { in: ids }, projectId, storagePath: { not: null } },
    });
    const byId = new Map(imgs.map((i) => [i.id, i]));
    const ordered = ids.map((id) => byId.get(id)).filter((i): i is NonNullable<typeof i> => !!i);

    const refs: ReferenceInput[] = [];
    for (const img of ordered) {
      if (refs.length >= MAX_REFERENCES) break;
      const rel = img.storagePath?.split('/uploads/')[1];
      if (!rel) {
        this.logger.warn(`Reference image ${img.id} is not a local /uploads file (${img.storagePath}) — skipped`);
        continue;
      }
      const ext = rel.split('.').pop()?.toLowerCase() ?? 'png';
      const mimeType = REFERENCE_MIME[ext];
      if (!mimeType) {
        this.logger.warn(`Reference image ${img.id} has unsupported type ".${ext}" — skipped`);
        continue;
      }
      try {
        const buf = await readFile(join(this.uploadsBase, rel));
        if (buf.length === 0 || buf.length > MAX_REFERENCE_BYTES) {
          this.logger.warn(`Reference image ${img.id} skipped (${buf.length} bytes, limit ${MAX_REFERENCE_BYTES})`);
          continue;
        }
        refs.push({ mimeType, data: buf.toString('base64') });
      } catch {
        this.logger.warn(`Reference image ${img.id} unreadable (${img.storagePath})`);
      }
    }
    return refs;
  }

  /** Keep references in order until the aggregate decoded size would exceed the cap. */
  private capTotalBytes(refs: ReferenceInput[]): ReferenceInput[] {
    const out: ReferenceInput[] = [];
    let total = 0;
    for (const r of refs) {
      const bytes = Buffer.byteLength(r.data, 'base64');
      if (total + bytes > MAX_REFERENCE_TOTAL_BYTES) {
        this.logger.warn(`Reference dropped — aggregate size would exceed ${MAX_REFERENCE_TOTAL_BYTES} bytes`);
        break;
      }
      total += bytes;
      out.push(r);
    }
    return out;
  }
}
