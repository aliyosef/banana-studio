import {
  Instagram,
  Facebook,
  Twitter,
  Linkedin,
  Youtube,
  Music2,
  Pin,
  Ghost,
  Share2,
  Globe,
  Wallpaper,
  Printer,
} from 'lucide-react';
import type { ComponentType } from 'react';

export type FormatCategory = 'social' | 'web' | 'background' | 'print';
export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'twitter'
  | 'linkedin'
  | 'youtube'
  | 'tiktok'
  | 'pinterest'
  | 'snapchat';

export interface FormatPreset {
  id: string;
  category: FormatCategory;
  platform?: SocialPlatform;
  /** i18n key under `format.name.*` */
  nameKey: string;
  w: number;
  h: number;
  /** carousel formats generate several images of one idea at this size */
  carousel?: boolean;
}

export const CATEGORIES: { id: FormatCategory; icon: ComponentType<{ className?: string }> }[] = [
  { id: 'social', icon: Share2 },
  { id: 'web', icon: Globe },
  { id: 'background', icon: Wallpaper },
  { id: 'print', icon: Printer },
];

export const PLATFORMS: {
  id: SocialPlatform;
  label: string;
  icon: ComponentType<{ className?: string }>;
  hue: number;
}[] = [
  { id: 'instagram', label: 'Instagram', icon: Instagram, hue: 12 },
  { id: 'facebook', label: 'Facebook', icon: Facebook, hue: 255 },
  { id: 'twitter', label: 'X', icon: Twitter, hue: 230 },
  { id: 'linkedin', label: 'LinkedIn', icon: Linkedin, hue: 240 },
  { id: 'youtube', label: 'YouTube', icon: Youtube, hue: 25 },
  { id: 'tiktok', label: 'TikTok', icon: Music2, hue: 330 },
  { id: 'pinterest', label: 'Pinterest', icon: Pin, hue: 20 },
  { id: 'snapchat', label: 'Snapchat', icon: Ghost, hue: 95 },
];

export const FORMATS: FormatPreset[] = [
  // Instagram
  { id: 'ig-square', category: 'social', platform: 'instagram', nameKey: 'square', w: 1080, h: 1080 },
  { id: 'ig-portrait', category: 'social', platform: 'instagram', nameKey: 'portrait', w: 1080, h: 1350 },
  { id: 'ig-story', category: 'social', platform: 'instagram', nameKey: 'story', w: 1080, h: 1920 },
  { id: 'ig-carousel', category: 'social', platform: 'instagram', nameKey: 'carousel', w: 1080, h: 1350, carousel: true },
  // Facebook
  { id: 'fb-post', category: 'social', platform: 'facebook', nameKey: 'post', w: 1200, h: 630 },
  { id: 'fb-cover', category: 'social', platform: 'facebook', nameKey: 'cover', w: 1640, h: 624 },
  { id: 'fb-story', category: 'social', platform: 'facebook', nameKey: 'story', w: 1080, h: 1920 },
  // X / Twitter
  { id: 'tw-post', category: 'social', platform: 'twitter', nameKey: 'post', w: 1600, h: 900 },
  { id: 'tw-header', category: 'social', platform: 'twitter', nameKey: 'header', w: 1500, h: 500 },
  // LinkedIn
  { id: 'li-post', category: 'social', platform: 'linkedin', nameKey: 'post', w: 1200, h: 627 },
  { id: 'li-cover', category: 'social', platform: 'linkedin', nameKey: 'cover', w: 1584, h: 396 },
  // YouTube
  { id: 'yt-thumb', category: 'social', platform: 'youtube', nameKey: 'thumbnail', w: 1280, h: 720 },
  { id: 'yt-banner', category: 'social', platform: 'youtube', nameKey: 'banner', w: 2560, h: 1440 },
  // TikTok
  { id: 'tt-video', category: 'social', platform: 'tiktok', nameKey: 'reel', w: 1080, h: 1920 },
  // Pinterest
  { id: 'pin-pin', category: 'social', platform: 'pinterest', nameKey: 'pin', w: 1000, h: 1500 },
  { id: 'pin-square', category: 'social', platform: 'pinterest', nameKey: 'square', w: 1000, h: 1000 },
  // Snapchat
  { id: 'sc-ad', category: 'social', platform: 'snapchat', nameKey: 'story', w: 1080, h: 1920 },

  // Web
  { id: 'web-hero', category: 'web', nameKey: 'hero', w: 1920, h: 1080 },
  { id: 'web-og', category: 'web', nameKey: 'ogImage', w: 1200, h: 630 },
  { id: 'web-banner', category: 'web', nameKey: 'banner', w: 1456, h: 600 },
  { id: 'web-card', category: 'web', nameKey: 'card', w: 800, h: 600 },
  { id: 'web-fullbg', category: 'web', nameKey: 'fullBg', w: 2560, h: 1440 },
  { id: 'web-favicon', category: 'web', nameKey: 'favicon', w: 512, h: 512 },

  // Backgrounds / wallpapers
  { id: 'bg-desktop', category: 'background', nameKey: 'wallDesktop', w: 1920, h: 1080 },
  { id: 'bg-4k', category: 'background', nameKey: 'wall4k', w: 3840, h: 2160 },
  { id: 'bg-mobile', category: 'background', nameKey: 'wallMobile', w: 1080, h: 1920 },
  { id: 'bg-tablet', category: 'background', nameKey: 'wallTablet', w: 2048, h: 2732 },

  // Print (px @ 300dpi)
  { id: 'print-a4-p', category: 'print', nameKey: 'a4Portrait', w: 2480, h: 3508 },
  { id: 'print-a4-l', category: 'print', nameKey: 'a4Landscape', w: 3508, h: 2480 },
  { id: 'print-poster', category: 'print', nameKey: 'poster', w: 3000, h: 4500 },
  { id: 'print-square', category: 'print', nameKey: 'squarePrint', w: 3000, h: 3000 },
  { id: 'print-card', category: 'print', nameKey: 'businessCard', w: 1050, h: 600 },
];

export const DEFAULT_FORMAT_ID = 'ig-square';

export function formatById(id: string): FormatPreset {
  return FORMATS.find((f) => f.id === id) ?? FORMATS.find((f) => f.id === DEFAULT_FORMAT_ID)!;
}

export function formatsFor(category: FormatCategory, platform?: SocialPlatform): FormatPreset[] {
  return FORMATS.filter(
    (f) => f.category === category && (category !== 'social' || f.platform === platform),
  );
}

/** Reduced display ratio, e.g. {w:9,h:16} for a 1080×1920 preset. */
export function displayRatio(f: { w: number; h: number }): { w: number; h: number } {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const g = gcd(f.w, f.h) || 1;
  return { w: f.w / g, h: f.h / g };
}

export function platformsWithFormats(): SocialPlatform[] {
  return PLATFORMS.map((p) => p.id).filter((id) => FORMATS.some((f) => f.platform === id));
}
