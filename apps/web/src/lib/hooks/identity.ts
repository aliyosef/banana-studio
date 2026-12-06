import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

export interface IdentityDoc {
  id: string;
  name: string;
  size: number;
  ext: string;
  addedAt: string;
}

export interface FullIdentity {
  projectId: string;
  clientName: string;
  clientDetails: string;
  palette: string[];
  assets: { id: string; name: string; kind: string; swatch?: string }[];
  documents: IdentityDoc[];
}

export function useIdentity(projectId: string | undefined) {
  return useQuery({
    queryKey: ['identity', projectId],
    queryFn: () => apiClient.get<FullIdentity>(`/projects/${projectId}/identity`),
    enabled: !!projectId,
  });
}

export function useUploadDocument(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return apiClient.upload<IdentityDoc>(`/projects/${projectId}/identity/documents`, form);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['identity', projectId] });
      // `project.identity` and the overview's identity stat come from the
      // project endpoint, so they go stale too.
      void qc.invalidateQueries({ queryKey: ['projects', projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useDeleteDocument(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.del<void>(`/projects/${projectId}/identity/documents/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['identity', projectId] });
      void qc.invalidateQueries({ queryKey: ['projects', projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
