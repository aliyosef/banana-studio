import type { GeneratedImage } from '@prisma/client';

export function serializeImage(img: GeneratedImage) {
  return {
    id: img.id,
    projectId: img.projectId,
    prompt: img.prompt,
    model: img.model,
    tier: img.tier,
    aspect: img.aspect,
    ratio: { w: img.ratioW, h: img.ratioH },
    shared: img.shared,
    url: img.storagePath ?? null,
    /**
     * True when no real image was produced and the row carries only a gradient.
     * That happens in mock mode (no API key configured). Without this flag the
     * UI renders a pretty placeholder and the operator believes generation is
     * working — label it instead.
     */
    placeholder: img.storagePath == null,
    grad:
      img.gradFrom && img.gradTo && img.gradAngle != null
        ? { from: img.gradFrom, to: img.gradTo, angle: img.gradAngle }
        : null,
    createdAt: img.createdAt,
  };
}
