import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import type { Project, ProjectStatus } from '@/lib/types';

interface ApiProject {
  id: string;
  name: string;
  clientName: string;
  clientDetails: string;
  status: ProjectStatus;
  accent: string;
  palette: string[];
  imageCount: number;
  identity: { id: string; name: string; kind: Project['identity'][number]['kind']; swatch?: string }[];
  createdAt: string;
  updatedAt: string;
}

function mapProject(p: ApiProject): Project {
  const days = Math.max(0, Math.floor((Date.now() - new Date(p.updatedAt).getTime()) / 86_400_000));
  return {
    id: p.id,
    name: p.name,
    clientName: p.clientName,
    clientDetails: p.clientDetails,
    status: p.status,
    accent: p.accent,
    palette: p.palette,
    imageCount: p.imageCount,
    lastActiveDays: days,
    identity: p.identity.map((a) => ({ id: a.id, name: a.name, kind: a.kind, swatch: a.swatch })),
  };
}

export interface ProjectInput {
  name: string;
  clientName: string;
  clientDetails?: string;
  status?: ProjectStatus;
  accent?: string;
  palette?: string[];
}

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: async () => (await apiClient.get<ApiProject[]>('/projects')).map(mapProject),
  });
}

export function useProject(id: string | undefined) {
  return useQuery({
    queryKey: ['projects', id],
    queryFn: async () => mapProject(await apiClient.get<ApiProject>(`/projects/${id}`)),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProjectInput) => apiClient.post<ApiProject>('/projects', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<ProjectInput>) => apiClient.patch<ApiProject>(`/projects/${id}`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.invalidateQueries({ queryKey: ['projects', id] });
      // The brand identity embeds the client name and details, and the studio
      // and canvas build their prompts from it — stale identity means stale
      // brand text sent to the model.
      void qc.invalidateQueries({ queryKey: ['identity', id] });
    },
  });
}
