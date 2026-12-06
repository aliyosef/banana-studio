import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api';
import { fromApiModel, toApiModel } from '@/lib/enums';
import type { ModelId, TierId } from '@/lib/types';

interface SmtpFields {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpFrom: string;
  smtpSecure: boolean;
  hasSmtpPass: boolean;
  smtpPassMasked: string;
  /** A password is stored but ENCRYPTION_KEY no longer decrypts it. */
  smtpPassUndecryptable?: boolean;
}

interface ApiDefaults {
  defaultModel: string;
  defaultTier: TierId;
  defaultAspect: string;
  defaultCount: number;
}

interface ApiSettings extends SmtpFields, ApiDefaults {
  hasApiKey: boolean;
  apiKeyMasked: string;
  /** A key is stored but ENCRYPTION_KEY no longer decrypts it. */
  apiKeyUndecryptable?: boolean;
  endpoint: string;
}

export interface GenerationDefaults {
  defaultModel: ModelId;
  defaultTier: TierId;
  defaultAspect: string;
  defaultCount: number;
}

export interface SettingsView extends SmtpFields, GenerationDefaults {
  hasApiKey: boolean;
  apiKeyMasked: string;
  apiKeyUndecryptable?: boolean;
  endpoint: string;
}

function mapSettings(s: ApiSettings): SettingsView {
  return { ...s, defaultModel: fromApiModel(s.defaultModel) };
}

/** True when a query failed because the signed-in user isn't an admin. */
export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/**
 * The full settings record — admin only, because it exposes masked secrets, the
 * SMTP host and the provider endpoint. Non-admins get a 403; callers should
 * show the "admins only" state rather than retrying.
 */
export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => mapSettings(await apiClient.get<ApiSettings>('/settings')),
    retry: (count, error) => !isForbidden(error) && count < 2,
  });
}

/**
 * Just the generation defaults, readable by every signed-in user. The studio
 * uses this one — reading `/settings` there would 403 for members and viewers.
 */
export function useSettingsDefaults() {
  return useQuery({
    queryKey: ['settings', 'defaults'],
    queryFn: async (): Promise<GenerationDefaults> => {
      const d = await apiClient.get<ApiDefaults>('/settings/defaults');
      return { ...d, defaultModel: fromApiModel(d.defaultModel) };
    },
  });
}

export interface SettingsInput {
  apiKey?: string;
  endpoint?: string;
  defaultModel?: ModelId;
  defaultTier?: TierId;
  defaultAspect?: string;
  defaultCount?: number;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
  smtpSecure?: boolean;
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SettingsInput) => {
      const body = { ...input, defaultModel: input.defaultModel ? toApiModel(input.defaultModel) : undefined };
      return mapSettings(await apiClient.patch<ApiSettings>('/settings', body));
    },
    // Prefix key: refreshes both the admin record and the defaults the studio reads.
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
}
