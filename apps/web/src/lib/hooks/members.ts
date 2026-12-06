import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import type { Member, MemberRole } from '@/lib/types';

/** `POST /members` answers with a one-time password, shown once and never stored. */
export interface AddedMember extends Member {
  temporaryPassword?: string;
}

export function useMembers() {
  return useQuery({
    queryKey: ['members'],
    queryFn: () => apiClient.get<Member[]>('/members'),
  });
}

export function useAddMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; email: string; role: MemberRole }) =>
      apiClient.post<AddedMember>('/members', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members'] }),
  });
}

export function useSetRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; role: MemberRole }) =>
      apiClient.patch<Member>(`/members/${vars.id}/role`, { role: vars.role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members'] }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.del<void>(`/members/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members'] }),
  });
}
