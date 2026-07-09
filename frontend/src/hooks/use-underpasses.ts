import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Underpass, UnderpassHistory, PaginatedResponse } from '@/types';

function mapUnderpass(raw: Record<string, unknown>): Underpass {
  return { _id: String(raw.id ?? ''), ...raw } as Underpass;
}

export function useUnderpasses() {
  return useQuery({
    queryKey: ['underpasses'],
    queryFn: () =>
      api.get('/api/underpasses').then((r) => (r.data.data as Record<string, unknown>[]).map(mapUnderpass)),
    refetchInterval: 30_000,
  });
}

export function useUnderpass(id: string) {
  return useQuery({
    queryKey: ['underpass', id],
    queryFn: () =>
      api.get(`/api/underpasses/${id}`).then((r) => mapUnderpass(r.data.data as Record<string, unknown>)),
    enabled: !!id,
  });
}

export function useUnderpassHistory(id: string, page = 1, limit = 50) {
  return useQuery({
    queryKey: ['underpass-history', id, page, limit],
    queryFn: () =>
      api
        .get(`/api/underpasses/${id}/history`, { params: { page, limit } })
        .then((r) => r.data as PaginatedResponse<UnderpassHistory>),
    enabled: !!id,
  });
}

export function useCreateUnderpass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Underpass>) => api.post('/api/underpasses', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['underpasses'] }),
  });
}

export function useUpdateUnderpass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Underpass> }) =>
      api.put(`/api/underpasses/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['underpasses'] });
      qc.invalidateQueries({ queryKey: ['underpass'] });
    },
  });
}

export function useDeleteUnderpass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/underpasses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['underpasses'] }),
  });
}

export function useChangeBarrier() {
  return useMutation({
    mutationFn: (data: { underpass_id: number; device_id: number; action: 'up' | 'down' }) =>
      api.post('/change-barrier', data),
  });
}
