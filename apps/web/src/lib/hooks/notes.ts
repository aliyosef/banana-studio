import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

export interface ApiNote {
  id: string;
  projectId: string;
  authorId: string;
  author: { id: string; name: string; hue: number };
  body: string;
  at: string;
}

export function useNotes(projectId: string | undefined) {
  return useQuery({
    queryKey: ['notes', projectId],
    queryFn: () => apiClient.get<ApiNote[]>(`/projects/${projectId}/notes`),
    enabled: !!projectId,
  });
}

export function useNoteMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['notes', projectId] });
  return {
    create: useMutation({
      mutationFn: (body: string) => apiClient.post<ApiNote>(`/projects/${projectId}/notes`, { body }),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiClient.del<void>(`/notes/${id}`),
      onSuccess: invalidate,
    }),
  };
}
