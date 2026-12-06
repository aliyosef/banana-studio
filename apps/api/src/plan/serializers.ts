import type { Campaign, Post } from '@prisma/client';

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface PostResults {
  impressions?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  spend?: number;
}

export function serializeCampaign(c: Campaign) {
  return {
    id: c.id,
    projectId: c.projectId,
    name: c.name,
    description: c.description,
    color: c.color,
    startDate: c.startDate,
    endDate: c.endDate,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export function serializePost(p: Post & { image?: { id: string; storagePath: string | null } | null }) {
  return {
    id: p.id,
    projectId: p.projectId,
    campaignId: p.campaignId,
    imageId: p.imageId,
    imageUrl: p.image?.storagePath ?? null,
    title: p.title,
    caption: p.caption,
    platforms: parseJson<string[]>(p.platforms, []),
    status: p.status,
    isPaid: p.isPaid,
    budget: p.budget,
    scheduledAt: p.scheduledAt,
    publishedAt: p.publishedAt,
    reminderAt: p.reminderAt,
    reminderSent: p.reminderSent,
    results: parseJson<PostResults>(p.results, {}),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
