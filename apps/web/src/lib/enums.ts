import { ASPECTS, MODELS, TIERS } from './types';
import type { AspectId, ModelId, TierId } from './types';

/** Frontend model ids use hyphens; the API enum uses underscores. */
export function toApiModel(m: ModelId): string {
  return m.replace(/-/g, '_');
}

export function isModelId(v: string): v is ModelId {
  return MODELS.some((m) => m.id === v);
}

export function isTierId(v: string): v is TierId {
  return TIERS.some((x) => x.id === v);
}

export function isAspectId(v: string): v is AspectId {
  return ASPECTS.some((a) => a.id === v);
}

/**
 * An API model enum turned back into a UI id. A value this build doesn't know
 * (server shipped a new model, or an old image row) is passed through as-is:
 * every catalog lookup falls back safely, so it renders as itself instead of
 * being silently relabelled as a different model.
 */
export function fromApiModel(m: string): ModelId {
  return m.replace(/_/g, '-') as ModelId;
}
