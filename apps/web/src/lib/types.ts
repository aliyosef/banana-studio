/** Mirrors the API's ModelId enum, hyphenated. See lib/enums.ts for the converters. */
export type ModelId =
  | 'nano-banana-pro'
  | 'nano-banana-2-1'
  | 'nano-banana-2'
  | 'nano-banana-2-lite'
  | 'nano-banana';
export type TierId = 'standard' | 'flex' | 'batch';
export type ProjectStatus = 'active' | 'draft' | 'archived';
export type AspectId = 'square' | 'portrait' | 'landscape' | 'wide' | 'story';
export type MemberRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface IdentityAsset {
  id: string;
  name: string;
  kind: 'logo' | 'palette' | 'reference' | 'guide';
  /** swatch / thumbnail color shown on the asset chip */
  swatch?: string;
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientDetails: string;
  status: ProjectStatus;
  accent: string; // oklch string for the project chip
  imageCount: number;
  lastActiveDays: number;
  identity: IdentityAsset[];
  /** brand colors, also used as the gradient stops behind image tiles */
  palette: string[];
}

export interface GeneratedImage {
  id: string;
  projectId: string;
  prompt: string;
  model: ModelId;
  tier: TierId;
  aspect: AspectId;
  /** exact output ratio when produced from a format preset (overrides aspect) */
  ratio?: { w: number; h: number };
  createdDays: number;
  shared: boolean;
  /** hosted image URL when produced by the real API (otherwise null → show grad) */
  url?: string | null;
  /** gradient placeholder painted behind a tile until (or instead of) `url` */
  grad: { from: string; to: string; angle: number };
  /**
   * True when no image was actually rendered — the studio has no API key, so
   * the server stored a gradient instead. Surfaced in the UI so nobody mistakes
   * a placeholder for a real result.
   */
  placeholder?: boolean;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  you?: boolean;
  hue: number;
  /** Still signed in with the one-time password they were handed. */
  mustChangePassword?: boolean;
}

export type ModelKey = 'pro' | 'v21' | 'v2' | 'v2lite' | 'base';

/**
 * `unit` is a USD-per-image estimate used only by the cost preview — Google
 * prices these models itself and can change them, so treat it as a hint and
 * check your own billing. Only the Pro figure is taken from published pricing.
 */
export const MODELS: { id: ModelId; key: ModelKey; unit: number }[] = [
  { id: 'nano-banana-pro', key: 'pro', unit: 0.134 },
  { id: 'nano-banana-2-1', key: 'v21', unit: 0.06 },
  { id: 'nano-banana-2', key: 'v2', unit: 0.04 },
  { id: 'nano-banana-2-lite', key: 'v2lite', unit: 0.02 },
  { id: 'nano-banana', key: 'base', unit: 0.02 },
];

/** `mult` scales the per-image estimate; the ETA is localized (`tier.<id>.eta`). */
export const TIERS: { id: TierId; key: TierId; mult: number }[] = [
  { id: 'standard', key: 'standard', mult: 1 },
  { id: 'flex', key: 'flex', mult: 0.6 },
  { id: 'batch', key: 'batch', mult: 0.4 },
];

/** Used until the studio's saved generation defaults arrive from the server. */
export const DEFAULT_MODEL: ModelId = 'nano-banana-2-1';
export const DEFAULT_TIER: TierId = 'batch';
export const DEFAULT_COUNT = 1;

export const ASPECTS: { id: AspectId; ratio: string; w: number; h: number }[] = [
  { id: 'square', ratio: '1:1', w: 1, h: 1 },
  { id: 'portrait', ratio: '4:5', w: 4, h: 5 },
  { id: 'landscape', ratio: '3:2', w: 3, h: 2 },
  { id: 'wide', ratio: '16:9', w: 16, h: 9 },
  { id: 'story', ratio: '9:16', w: 9, h: 16 },
];
