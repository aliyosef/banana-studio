import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import type { ModelId, TierId } from '@prisma/client';
import { SettingsService } from '@/settings/settings.service';

/** A visual-identity reference (image or PDF) sent alongside the text prompt. */
export interface ReferenceInput {
  mimeType: string;
  data: string; // base64
}

export interface GenerateParams {
  prompt: string;
  negative?: string;
  model: ModelId;
  tier: TierId;
  count: number;
  /** Omit (or 0) to let the model keep the input/native ratio — important for edits. */
  ratioW?: number;
  ratioH?: number;
  /** Output resolution: '1K' | '2K' | '4K'. Honored by Nano Banana Pro; others fall back to 1K. */
  resolution?: string;
  references?: ReferenceInput[];
}

/** Resolutions Gemini's image models accept via imageConfig.imageSize. */
const SUPPORTED_RESOLUTIONS = new Set(['0.5K', '1K', '2K', '4K']);

export interface GeneratedAsset {
  /** A hosted image URL when produced by the real API. */
  url?: string;
  /** Mock visual fallback (oklch gradient) used until the real API is wired. */
  grad: { from: string; to: string; angle: number };
}

const GRADS = [
  { from: 'oklch(0.78 0.11 60)', to: 'oklch(0.42 0.08 30)', angle: 150 },
  { from: 'oklch(0.8 0.09 200)', to: 'oklch(0.5 0.1 230)', angle: 160 },
  { from: 'oklch(0.62 0.13 150)', to: 'oklch(0.34 0.05 155)', angle: 135 },
  { from: 'oklch(0.84 0.09 95)', to: 'oklch(0.46 0.08 60)', angle: 120 },
  { from: 'oklch(0.72 0.12 330)', to: 'oklch(0.4 0.08 290)', angle: 170 },
  { from: 'oklch(0.83 0.08 160)', to: 'oklch(0.46 0.07 200)', angle: 140 },
];

let counter = 0;

interface GeminiImageModel {
  /** The id Google's API expects in the request path. */
  apiId: string;
  /**
   * imageSize values this model accepts. Sending imageSize to a model that
   * does not support it returns 400 and wastes the request, so the caller
   * checks here instead of assuming one model is special.
   */
  resolutions: ReadonlySet<string>;
}

/**
 * Our model tiers mapped onto Google's Nano Banana image models.
 *
 * Checked against Google's published model list on 2026-12-06. Google retires
 * these: gemini-3-pro-image-preview, which this map used to point at, was shut
 * down, and every request for it failed. If generation starts failing with a
 * 404 for every model, re-check the model list before anything else.
 */
const GEMINI_MODEL: Record<ModelId, GeminiImageModel> = {
  // Premium tier. Uses "Thinking" for complex composition and legible text.
  nano_banana_pro: { apiId: 'gemini-3-pro-image', resolutions: new Set(['1K', '2K', '4K']) },
  // Current workhorse — the sensible default for most work.
  nano_banana_2_1: { apiId: 'gemini-nano-banana-2.1', resolutions: new Set(['1K', '2K', '4K']) },
  // Previous-generation workhorse. The only tier that offers 0.5K.
  nano_banana_2: {
    apiId: 'gemini-3.1-flash-image',
    resolutions: new Set(['0.5K', '1K', '2K', '4K']),
  },
  // Fastest and cheapest. Not built for multiple references or multi-turn edits.
  nano_banana_2_lite: { apiId: 'gemini-3.1-flash-lite-image', resolutions: new Set() },
  // Legacy, kept so rows generated before the newer tiers still resolve.
  nano_banana: { apiId: 'gemini-2.5-flash-image', resolutions: new Set() },
};

/** The tier to fall back to when a stored value is no longer recognised. */
const DEFAULT_MODEL: ModelId = 'nano_banana_2_1';

/** Canonical Google Gemini base. Used regardless of any stale reseller endpoint. */
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

/** Aspect ratios the Gemini image models accept. */
const SUPPORTED_RATIOS = new Set([
  '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9',
]);

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

interface GeminiInlinePart {
  inlineData?: { mimeType?: string; data?: string };
}
interface GeminiResponse {
  candidates?: {
    content?: { parts?: GeminiInlinePart[] };
    finishReason?: string;
    finishMessage?: string;
  }[];
  promptFeedback?: { blockReason?: string; blockReasonMessage?: string };
  error?: { message?: string };
}

/**
 * Adapter for the Nano Banana (Google Gemini) image API. When a key is present
 * it calls the real endpoint, writes each returned image to disk, and returns a
 * public URL. On any failure it falls back to deterministic mock gradients so the
 * system keeps working end-to-end.
 */
@Injectable()
export class NanoBananaService {
  private readonly logger = new Logger(NanoBananaService.name);
  private readonly uploadsDir: string;
  private readonly publicUrl: string;
  private readonly fallbackBase: string;

  constructor(
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {
    const storageDir = this.config.get<string>('storageDir') ?? './storage';
    this.uploadsDir = isAbsolute(storageDir)
      ? join(storageDir, 'uploads', 'generated')
      : join(process.cwd(), storageDir, 'uploads', 'generated');
    this.publicUrl = (this.config.get<string>('publicUrl') ?? 'http://localhost:4000').replace(/\/$/, '');
    // Only honour a configured endpoint if it's actually a Google host; otherwise
    // use the canonical Gemini base. (Stale reseller URLs must never misroute.)
    const configured = this.config.get<string>('nanoBanana.endpoint') ?? '';
    this.fallbackBase = configured.includes('googleapis.com') ? configured : GEMINI_BASE;
  }

  /**
   * Report the live provider state and run one real attempt — used by the
   * /diagnostics/generation endpoint to debug why generation falls back to mock.
   */
  async diagnose(): Promise<Record<string, unknown>> {
    const { apiKey, endpoint } = await this.settings.getProviderConfig();
    const dbState = await this.settings.get();
    const envKey = this.config.get<string>('nanoBanana.apiKey') ?? '';
    const keySource = dbState.hasApiKey ? 'database' : envKey ? 'env' : 'none';
    const base = (endpoint.includes('googleapis.com') ? endpoint : this.fallbackBase).replace(/\/$/, '');
    const testModel = GEMINI_MODEL[DEFAULT_MODEL].apiId;

    const result: Record<string, unknown> = {
      keyPresent: !!apiKey,
      keySource,
      endpointBase: base,
      testModel,
    };

    if (!apiKey) {
      result.attempted = false;
      result.hint = 'No API key reached the adapter. Save your key in Settings → API, or set NANO_BANANA_API_KEY in apps/api/.env, then restart.';
      return result;
    }

    try {
      const res = await fetch(`${base}/models/${testModel}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'A photorealistic red apple on a wooden table' }] }],
          generationConfig: { responseModalities: ['IMAGE'] },
        }),
      });
      const text = await res.text();
      let json: GeminiResponse = {};
      try { json = JSON.parse(text) as GeminiResponse; } catch { /* non-JSON */ }
      const hasImage = !!json.candidates
        ?.flatMap((c) => c.content?.parts ?? [])
        .find((p) => p.inlineData?.data);
      result.attempted = true;
      result.httpStatus = res.status;
      result.ok = res.ok && hasImage;
      result.error = res.ok ? (hasImage ? null : '200 but no image in the response') : `HTTP ${res.status}`;
    } catch (err) {
      const e = err as Error & { cause?: { message?: string; code?: string; errno?: string } };
      result.attempted = true;
      result.ok = false;
      // Only the error code — upstream messages can carry URLs and host detail.
      result.error = 'network error reaching the provider';
      result.cause = e.cause ? { code: e.cause.code, errno: e.cause.errno } : null;
      this.logger.error(`diagnose() network failure: ${e.message}`, e.stack);
    }
    return result;
  }

  async generate(params: GenerateParams): Promise<GeneratedAsset[]> {
    const { apiKey, endpoint } = await this.settings.getProviderConfig();

    // No key → dev mode: return mock gradients so the system still works.
    if (!apiKey) {
      this.logger.warn(
        'No API key configured — returning placeholder gradients, not real images. ' +
          'Set one in Settings -> API, or NANO_BANANA_API_KEY in apps/api/.env.',
      );
      return this.mock(params.count);
    }

    // Key present → call the real API and surface failures to the caller
    // (never silently substitute a placeholder for a real result).
    return this.callRealApi(params, apiKey, endpoint);
  }

  private mock(count: number): GeneratedAsset[] {
    return Array.from({ length: count }, () => ({ grad: GRADS[counter++ % GRADS.length] }));
  }

  /** Call the Google Gemini image endpoint once per requested image. */
  private async callRealApi(
    params: GenerateParams,
    apiKey: string,
    endpoint: string,
  ): Promise<GeneratedAsset[]> {
    // Use the configured endpoint only if it's a Google host; otherwise the
    // Gemini default. (Keeps reseller endpoints from being mis-targeted.)
    const base = (endpoint.includes('googleapis.com') ? endpoint : this.fallbackBase).replace(/\/$/, '');
    const spec = GEMINI_MODEL[params.model] ?? GEMINI_MODEL[DEFAULT_MODEL];
    const model = spec.apiId;
    const url = `${base}/models/${model}:generateContent`;

    const promptText = params.negative
      ? `${params.prompt}\n\nAvoid: ${params.negative}`
      : params.prompt;

    const ratio = this.ratioString(params.ratioW, params.ratioH);
    // Ask for a specific imageSize only when THIS model accepts it. Models that
    // do not return 400 and burn the request, and which models support which
    // sizes changes with each generation, so it comes from the model spec
    // rather than a hardcoded "pro is special" check.
    const resolution =
      params.resolution &&
      SUPPORTED_RESOLUTIONS.has(params.resolution) &&
      spec.resolutions.has(params.resolution)
        ? params.resolution
        : null;
    // Reference images/PDFs first (visual identity), then the text instruction —
    // the order Gemini expects for style/subject-conditioned image generation.
    const refs = params.references ?? [];
    const parts = [
      ...refs.map((r) => ({ inlineData: { mimeType: r.mimeType, data: r.data } })),
      { text: promptText },
    ];
    const contents = [{ parts }];
    // imageConfig carries aspectRatio + imageSize (resolution). imageSize is
    // already filtered to what this model accepts; the fallback bodies below
    // drop imageConfig entirely if the model rejects the shape anyway.
    const imageConfig: Record<string, string> = {};
    if (ratio) imageConfig.aspectRatio = ratio;
    if (resolution) imageConfig.imageSize = resolution;
    const hasImageConfig = Object.keys(imageConfig).length > 0;
    // Candidate request bodies, tried in order — different Gemini image models
    // accept different generationConfig fields, so we degrade gracefully.
    const bodies: unknown[] = [
      hasImageConfig
        ? { contents, generationConfig: { responseModalities: ['IMAGE'], imageConfig } }
        : { contents, generationConfig: { responseModalities: ['IMAGE'] } },
      { contents, generationConfig: { responseModalities: ['IMAGE'] } },
      { contents },
    ];

    await mkdir(this.uploadsDir, { recursive: true });

    this.logger.log(
      `Nano Banana → Gemini model "${model}" ×${params.count} (ratio: ${ratio ?? 'default'}, size: ${resolution ?? 'default'}, refs: ${refs.length})`,
    );

    const requests = Array.from({ length: params.count }, () =>
      this.oneImage(url, apiKey, bodies),
    );
    const settled = await Promise.allSettled(requests);

    const assets: GeneratedAsset[] = [];
    const errors: string[] = [];
    for (const r of settled) {
      if (r.status === 'fulfilled' && r.value) assets.push(r.value);
      else if (r.status === 'rejected') {
        const msg = (r.reason as Error).message;
        errors.push(msg);
        this.logger.error(`Image request failed: ${msg}`);
      }
    }
    // Surface the model's own reason (e.g. "try rephrasing the prompt") rather
    // than a generic failure, so the user sees why nothing was produced.
    if (assets.length === 0) throw new Error(errors[0] ?? 'Image generation failed');
    return assets;
  }

  private async oneImage(
    url: string,
    apiKey: string,
    bodies: unknown[],
  ): Promise<GeneratedAsset> {
    let lastErr = 'no attempt made';

    for (const body of bodies) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
      });

      const text = await res.text();
      let json: GeminiResponse = {};
      try {
        json = JSON.parse(text) as GeminiResponse;
      } catch {
        /* non-JSON body */
      }

      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${json.error?.message ?? text.slice(0, 300)}`;
        // 400 = bad request shape → try the next (simpler) body. Otherwise stop.
        if (res.status === 400) continue;
        throw new Error(lastErr);
      }

      const part = json.candidates
        ?.flatMap((c) => c.content?.parts ?? [])
        .find((p) => p.inlineData?.data);
      const data = part?.inlineData?.data;
      if (!data) {
        // Prefer the model's own explanation (finishMessage / block reason).
        const cand = json.candidates?.[0];
        lastErr =
          cand?.finishMessage ??
          json.promptFeedback?.blockReasonMessage ??
          (cand?.finishReason ? `The model returned no image (${cand.finishReason}). Try rephrasing the prompt.` : null) ??
          (json.promptFeedback?.blockReason
            ? `Blocked by safety filter (${json.promptFeedback.blockReason}).`
            : `The model returned no image: ${text.slice(0, 200)}`);
        // A 200 with no image is a model *decision* (safety / IMAGE_OTHER) on the
        // exact same contents — retrying a simpler generationConfig won't change
        // it, so stop here instead of firing more slow, identical requests.
        break;
      }

      const mime = part?.inlineData?.mimeType ?? 'image/png';
      const ext = MIME_EXT[mime] ?? 'png';
      const filename = `${randomUUID()}.${ext}`;
      await writeFile(join(this.uploadsDir, filename), Buffer.from(data, 'base64'));

      return {
        url: `${this.publicUrl}/uploads/generated/${filename}`,
        grad: GRADS[counter++ % GRADS.length],
      };
    }

    throw new Error(lastErr);
  }

  /** Reduce w:h to a Gemini-supported aspect ratio string, or null if unsupported. */
  private ratioString(w?: number, h?: number): string | null {
    if (!w || !h) return null;
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(w, h) || 1;
    const s = `${w / g}:${h / g}`;
    return SUPPORTED_RATIOS.has(s) ? s : null;
  }
}
