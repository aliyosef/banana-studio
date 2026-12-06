import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import type { TaskStatus } from '@/store/tasks';

export interface ApiSubtask {
  id: string;
  title: string;
  done: boolean;
}
export interface ApiComment {
  id: string;
  authorId: string;
  author: { id: string; name: string; hue: number };
  body: string;
  at: string;
}
export interface ApiTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  assigneeId: string | null;
  subtasks: ApiSubtask[];
  comments: ApiComment[];
  createdAt: string;
}

function key(projectId: string) {
  return ['tasks', projectId] as const;
}

export function useTasks(projectId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => apiClient.get<ApiTask[]>(`/projects/${projectId}/tasks`),
    enabled: !!projectId,
  });
}

export function useTaskMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: key(projectId) });

  return {
    create: useMutation({
      mutationFn: (vars: { title: string; status?: TaskStatus }) =>
        apiClient.post<ApiTask>(`/projects/${projectId}/tasks`, vars),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: (vars: {
        id: string;
        patch: Partial<{ title: string; description: string; status: TaskStatus; assigneeId: string | null }>;
      }) => apiClient.patch<ApiTask>(`/tasks/${vars.id}`, vars.patch),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiClient.del<void>(`/tasks/${id}`),
      onSuccess: invalidate,
    }),
    addSubtask: useMutation({
      mutationFn: (vars: { taskId: string; title: string }) =>
        apiClient.post<ApiTask>(`/tasks/${vars.taskId}/subtasks`, { title: vars.title }),
      onSuccess: invalidate,
    }),
    toggleSubtask: useMutation({
      mutationFn: (vars: { subId: string; done: boolean }) =>
        apiClient.patch<ApiTask>(`/subtasks/${vars.subId}`, { done: vars.done }),
      onSuccess: invalidate,
    }),
    removeSubtask: useMutation({
      mutationFn: (subId: string) => apiClient.del<ApiTask>(`/subtasks/${subId}`),
      onSuccess: invalidate,
    }),
    addComment: useMutation({
      mutationFn: (vars: { taskId: string; body: string }) =>
        apiClient.post<ApiTask>(`/tasks/${vars.taskId}/comments`, { body: vars.body }),
      onSuccess: invalidate,
    }),
  };
}
