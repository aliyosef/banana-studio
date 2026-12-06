import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { fromApiModel, isAspectId, isTierId, toApiModel } from '@/lib/enums';
import type { GeneratedImage, ModelId, TierId } from '@/lib/types';

interface ApiImage {
  id: string;
  projectId: string;
  prompt: string;
  model: string;
  tier: string;
  aspect: string;
  ratio: { w: number; h: number };
  shared: boolean;
  url: string | null;
  /** The server rendered nothing — no API key is configured. */
  placeholder?: boolean;
  grad: { from: string; to: string; angle: number } | null;
  createdAt: string;
}

const FALLBACK_GRAD = { from: 'oklch(0.62 0.13 150)', to: 'oklch(0.34 0.05 155)', angle: 135 };

export function mapImage(im: ApiImage): GeneratedImage {
  const days = Math.max(0, Math.floor((Date.now() - new Date(im.createdAt).getTime()) / 86_400_000));
  return {
    id: im.id,
    projectId: im.projectId,
    prompt: im.prompt,
    model: fromApiModel(im.model),
    // Validate rather than cast: an enum value this build doesn't know would
    // otherwise reach the catalog lookups and break the whole grid.
    tier: isTierId(im.tier) ? im.tier : 'standard',
    aspect: isAspectId(im.aspect) ? im.aspect : 'square',
    ratio: im.ratio,
    createdDays: days,
    shared: im.shared,
    url: im.url ?? null,
    placeholder: im.placeholder ?? im.url == null,
    grad: im.grad ?? FALLBACK_GRAD,
  };
}

export function useProjectImages(projectId: string | undefined) {
  return useQuery({
    queryKey: ['images', 'project', projectId],
    queryFn: async () =>
      (await apiClient.get<ApiImage[]>(`/projects/${projectId}/images`)).map(mapImage),
    enabled: !!projectId,
  });
}

export interface ImageFilters {
  projectId?: string;
  model?: ModelId;
  sharedOnly?: boolean;
}

export function useImages(filters: ImageFilters = {}) {
  const params = new URLSearchParams();
  if (filters.projectId) params.set('projectId', filters.projectId);
  if (filters.model) params.set('model', toApiModel(filters.model));
  if (filters.sharedOnly) params.set('shared', 'true');
  const qs = params.toString();
  return useQuery({
    queryKey: ['images', 'all', filters],
    queryFn: async () => (await apiClient.get<ApiImage[]>(`/images${qs ? `?${qs}` : ''}`)).map(mapImage),
  });
}

export interface GenerateInput {
  prompt: string;
  model?: ModelId;
  tier?: TierId;
  count?: number;
  aspect?: string;
  ratioW?: number;
  ratioH?: number;
  /** output resolution: '1K' | '2K' | '4K' (2K/4K honored by Nano Banana Pro) */
  resolution?: string;
  /** identity document IDs to attach as visual-identity reference inputs */
  referenceDocumentIds?: string[];
  /** previously-generated image IDs to attach as reference inputs (canvas edit/variation) */
  referenceImageIds?: string[];
}

export function useGenerate(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GenerateInput) => {
      const body = { ...input, model: input.model ? toApiModel(input.model) : undefined };
      return (await apiClient.post<ApiImage[]>(`/projects/${projectId}/generate`, body)).map(mapImage);
    },
    onSuccess: () => {
      // Prefix invalidation: ['images','all', …] feeds the gallery, overview and
      // billing. Invalidating only the project list left a fresh render missing
      // from /gallery for a full staleTime.
      void qc.invalidateQueries({ queryKey: ['images'] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export interface UploadImageInput {
  /** Base64 (with or without data: prefix) */
  base64: string;
  ext?: string;
  prompt?: string;
}

/** Upload an arbitrary image → stored as a GeneratedImage, usable as a reference. */
export function useUploadImage(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UploadImageInput) =>
      mapImage(await apiClient.post<ApiImage>(`/projects/${projectId}/images/upload`, input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['images'] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useShareImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; expiresInDays?: number }) =>
      apiClient.post<{ token: string; expiresAt: string | null }>(`/images/${vars.id}/share`, {
        expiresInDays: vars.expiresInDays,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['images'] }),
  });
}

/** Revoke an image's share link (and clear its `shared` flag). */
export function useUnshareImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.del<void>(`/images/${id}/share`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['images'] }),
  });
}

export function useDeleteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.del<void>(`/images/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['images'] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
