import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

export type PostStatus = 'draft' | 'scheduled' | 'published';

export const PLATFORMS = [
  'instagram',
  'facebook',
  'tiktok',
  'x',
  'linkedin',
  'youtube',
  'pinterest',
  'snapchat',
] as const;
export type Platform = (typeof PLATFORMS)[number];

export interface PostResults {
  impressions?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  spend?: number;
}

export interface Campaign {
  id: string;
  projectId: string;
  name: string;
  description: string;
  color: string;
  startDate: string;
  endDate: string;
}

export interface Post {
  id: string;
  projectId: string;
  campaignId: string | null;
  imageId: string | null;
  imageUrl: string | null;
  title: string;
  caption: string;
  platforms: string[];
  status: PostStatus;
  isPaid: boolean;
  budget: number | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  reminderAt: string | null;
  reminderSent: boolean;
  results: PostResults;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
}

// ---- Campaigns ----
export function useCampaigns(projectId: string | undefined) {
  return useQuery({
    queryKey: ['campaigns', projectId],
    queryFn: () => apiClient.get<Campaign[]>(`/projects/${projectId}/campaigns`),
    enabled: !!projectId,
  });
}

export interface CampaignInput {
  name: string;
  description?: string;
  color?: string;
  startDate: string;
  endDate: string;
}

export function useCampaignMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['campaigns', projectId] });
  return {
    create: useMutation({
      mutationFn: (body: CampaignInput) => apiClient.post<Campaign>(`/projects/${projectId}/campaigns`, body),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; patch: Partial<CampaignInput> }) =>
        apiClient.patch<Campaign>(`/campaigns/${v.id}`, v.patch),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiClient.del<void>(`/campaigns/${id}`),
      onSuccess: () => {
        void invalidate();
        void qc.invalidateQueries({ queryKey: ['posts', projectId] });
      },
    }),
  };
}

// ---- Posts ----
export function usePosts(projectId: string | undefined, campaignId?: string) {
  const qs = campaignId ? `?campaignId=${campaignId}` : '';
  return useQuery({
    queryKey: ['posts', projectId, campaignId ?? 'all'],
    queryFn: () => apiClient.get<Post[]>(`/projects/${projectId}/posts${qs}`),
    enabled: !!projectId,
  });
}

export interface PostInput {
  imageId?: string | null;
  campaignId?: string | null;
  title?: string;
  caption?: string;
  platforms?: string[];
  status?: PostStatus;
  isPaid?: boolean;
  budget?: number | null;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  reminderAt?: string | null;
  results?: PostResults;
}

export function usePostMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['posts', projectId] });
  return {
    create: useMutation({
      mutationFn: (body: PostInput) => apiClient.post<Post>(`/projects/${projectId}/posts`, body),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; patch: PostInput }) => apiClient.patch<Post>(`/posts/${v.id}`, v.patch),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiClient.del<void>(`/posts/${id}`),
      onSuccess: invalidate,
    }),
    remind: useMutation({
      mutationFn: (v: { id: string; to: string }) =>
        apiClient.post<{ sent: boolean }>(`/posts/${v.id}/remind`, { to: v.to }),
    }),
  };
}

// ---- Email templates + SMTP ----
export function useEmailTemplates() {
  return useQuery({ queryKey: ['emailTemplates'], queryFn: () => apiClient.get<EmailTemplate[]>('/email-templates') });
}

export function useEmailTemplateMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['emailTemplates'] });
  return {
    create: useMutation({
      mutationFn: (body: { name: string; subject: string; body: string }) =>
        apiClient.post<EmailTemplate>('/email-templates', body),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; patch: Partial<{ name: string; subject: string; body: string }> }) =>
        apiClient.patch<EmailTemplate>(`/email-templates/${v.id}`, v.patch),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiClient.del<void>(`/email-templates/${id}`),
      onSuccess: invalidate,
    }),
  };
}

export function useSmtpTest() {
  return useMutation({
    mutationFn: (to: string) => apiClient.post<{ sent: boolean }>('/settings/smtp/test', { to }),
  });
}
