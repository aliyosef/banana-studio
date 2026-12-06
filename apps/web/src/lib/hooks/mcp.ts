import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_URL } from '@/lib/api';
import { isForbidden } from './settings';

export interface McpConnector {
  endpoint: string;
  /**
   * Only the hash is stored server-side, so this is non-null exactly once —
   * on the call that mints the connector. Afterwards the UI has `prefix` and
   * nothing else, and the only way back to a usable token is regenerating.
   */
  token: string | null;
  prefix: string;
  hasToken: boolean;
  lastUsedAt: string | null;
  tools: { name: string; group: string }[];
  clients: { id: string; name: string; app: string; lastSeenAt: string }[];
}

/** Absolute MCP URL (the API base without the /v1 version segment + /mcp). */
export function mcpUrl(): string {
  return `${API_URL.replace(/\/v\d+$/, '')}/mcp`;
}

export function useMcpConnector() {
  return useQuery({
    queryKey: ['mcp-connector'],
    queryFn: () => apiClient.get<McpConnector>('/mcp-connector'),
    // Admin-only endpoint: a 403 is the answer, not a transient failure.
    retry: (count, error) => !isForbidden(error) && count < 2,
  });
}

export function useRegenerateMcpToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post<{ token: string }>('/mcp-connector/regenerate'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mcp-connector'] }),
  });
}
