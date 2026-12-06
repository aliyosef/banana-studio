import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Edge } from '@xyflow/react';
import { apiClient } from '@/lib/api';
import { fromApiModel, toApiModel } from '@/lib/enums';
import type { AppNode } from '@/store/canvas';
import type { ModelId } from '@/lib/types';

interface ApiCanvas {
  id: string;
  projectId: string;
  name: string;
  model: string;
  nodes: AppNode[];
  edges: Edge[];
  createdAt: string;
  updatedAt: string;
}

export interface CanvasDoc {
  id: string;
  projectId: string;
  name: string;
  model: ModelId;
  nodes: AppNode[];
  edges: Edge[];
  createdAt: string;
  updatedAt: string;
}

function mapCanvas(c: ApiCanvas): CanvasDoc {
  return { ...c, model: fromApiModel(c.model) };
}

export function useCanvases(projectId: string | undefined) {
  return useQuery({
    queryKey: ['canvases', projectId],
    queryFn: async () => (await apiClient.get<ApiCanvas[]>(`/projects/${projectId}/canvases`)).map(mapCanvas),
    enabled: !!projectId,
  });
}

export function useCanvas(canvasId: string | undefined) {
  return useQuery({
    queryKey: ['canvas', canvasId],
    queryFn: async () => mapCanvas(await apiClient.get<ApiCanvas>(`/canvases/${canvasId}`)),
    enabled: !!canvasId,
  });
}

export function useCreateCanvas(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { name: string; nodes?: AppNode[]; edges?: Edge[]; model?: ModelId }) =>
      mapCanvas(
        await apiClient.post<ApiCanvas>(`/projects/${projectId}/canvases`, {
          ...vars,
          model: vars.model ? toApiModel(vars.model) : undefined,
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['canvases', projectId] }),
  });
}

export function useUpdateCanvas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: string;
      patch: { name?: string; nodes?: AppNode[]; edges?: Edge[]; model?: ModelId };
    }) =>
      mapCanvas(
        await apiClient.patch<ApiCanvas>(`/canvases/${vars.id}`, {
          ...vars.patch,
          model: vars.patch.model ? toApiModel(vars.patch.model) : undefined,
        }),
      ),
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: ['canvas', data.id] });
      void qc.invalidateQueries({ queryKey: ['canvases', data.projectId] });
    },
  });
}

export function useDeleteCanvas(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.del<void>(`/canvases/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['canvases', projectId] }),
  });
}

export function useCopyCanvas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; toProjectId: string; name?: string }) =>
      apiClient.post<ApiCanvas>(`/canvases/${vars.id}/copy`, {
        toProjectId: vars.toProjectId,
        name: vars.name,
      }),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['canvases', vars.toProjectId] }),
  });
}
