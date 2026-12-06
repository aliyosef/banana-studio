import type { TFunction } from 'i18next';
import { ASPECTS, MODELS, TIERS } from './types';
import type { AspectId, ModelId, TierId } from './types';

type T = TFunction;

/*
 * Every lookup here tolerates an id this build doesn't know about. The server
 * can be ahead of the client (a new model shipped, an old row kept), and an
 * image rendered with an unknown id must not take down the whole gallery.
 */

export function modelLabel(id: ModelId, t: T): string {
  const m = MODELS.find((x) => x.id === id);
  // Unknown id: show it verbatim rather than guessing a friendlier name.
  return m ? t(`model.${m.key}.name`) : String(id);
}

export function modelDesc(id: ModelId, t: T): string {
  const m = MODELS.find((x) => x.id === id);
  return m ? t(`model.${m.key}.desc`) : '';
}

export function tierLabel(id: TierId, t: T): string {
  return TIERS.some((x) => x.id === id) ? t(`tier.${id}.name`) : String(id);
}

export function tierDesc(id: TierId, t: T): string {
  return TIERS.some((x) => x.id === id) ? t(`tier.${id}.desc`) : '';
}

export function tierEta(tier: TierId, t: T): string {
  return TIERS.some((x) => x.id === tier) ? t(`tier.${tier}.eta`) : '';
}

export function aspectLabel(id: AspectId, t: T): string {
  return ASPECTS.some((x) => x.id === id) ? t(`aspect.${id}`) : String(id);
}

export function aspectRatio(id: AspectId): { w: number; h: number; ratio: string } {
  const a = ASPECTS.find((x) => x.id === id) ?? ASPECTS[0];
  return { w: a.w, h: a.h, ratio: a.ratio };
}

/**
 * Per-batch cost preview from the catalog's per-image estimates. Those prices
 * are an operator-adjustable hint (see MODELS in `types.ts`), not a quote — an
 * unknown model contributes 0 rather than throwing.
 */
export function estimateCost(model: ModelId, tier: TierId, count: number): number {
  const unit = MODELS.find((x) => x.id === model)?.unit ?? 0;
  const mult = TIERS.find((x) => x.id === tier)?.mult ?? 1;
  return unit * mult * count;
}
