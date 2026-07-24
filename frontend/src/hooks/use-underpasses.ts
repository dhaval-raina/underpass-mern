import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Underpass, UnderpassHistory, PaginatedResponse, Zone, Ward, AdminUser } from '@/types';

/** Data returned by the MAC binding endpoint. */
export interface MacBindingData {
  underpasses: { id: number; underpass_name: string; device_id: string | null; mac_id: string | null }[];
  macdevices: { id: number; mac_address: string; created_at: string }[];
}

/** Data returned by the OTA endpoint. */
export interface OtaData {
  underpasses: { id: number; underpass_name: string; device_id: string | null; mac_id: string | null; ota_status: number | null; ota_updated_at: string | null }[];
  macdevices: { id: number; mac_address: string }[];
}

function mapUnderpass(raw: Record<string, unknown>): Underpass {
  return { _id: String(raw.id ?? ''), ...raw } as Underpass;
}

/** Fetches the list of all underpasses (auto-refetches every 30s). */
export function useUnderpasses() {
  return useQuery({
    queryKey: ['underpasses'],
    queryFn: () =>
      api.get('/api/underpasses').then((r) => (r.data.data as Record<string, unknown>[]).map(mapUnderpass)),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

/** Fetches a single underpass by ID. */
export function useUnderpass(id: string) {
  return useQuery({
    queryKey: ['underpass', id],
    queryFn: () =>
      api.get(`/api/underpasses/${id}`).then((r) => mapUnderpass(r.data.data as Record<string, unknown>)),
    enabled: !!id,
  });
}

/** Fetches paginated history records for an underpass. */
export function useUnderpassHistory(
  id: string,
  page = 1,
  limit = 50,
  startDate?: string,
  endDate?: string
) {
  return useQuery({
    queryKey: ['underpass-history', id, page, limit, startDate, endDate],
    queryFn: () =>
      api
        .get(`/api/underpasses/${id}/history`, {
          params: { page, limit, start_date: startDate, end_date: endDate },
        })
        .then((r) => r.data as PaginatedResponse<UnderpassHistory>),
    enabled: !!id,
  });
}

/** Fetches chart data (water/barrier trends) for an underpass. */
export function useUnderpassChartData(id: string, startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['underpass-chart', id, startDate, endDate],
    queryFn: () =>
      api.get(`/api/underpasses/${id}/chart-data`, { params: { start_date: startDate, end_date: endDate } })
        .then((r) => r.data.data),
    enabled: !!id,
  });
}

/** Fetches a paginated list of error history records. */
export function useErrorHistory(page = 1, limit = 50, filters?: Record<string, string>) {
  return useQuery({
    queryKey: ['error-history', page, limit, filters],
    queryFn: () =>
      api.get('/api/underpasses/error-history/list', { params: { page, limit, ...filters } })
        .then((r) => r.data as PaginatedResponse<Record<string, unknown>>),
  });
}

/** Mutation to create a new underpass. */
export function useCreateUnderpass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Underpass>) => api.post('/api/underpasses', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['underpasses'] }),
  });
}

/** Mutation to update an existing underpass. */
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

/** Mutation to delete an underpass by ID. */
export function useDeleteUnderpass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/underpasses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['underpasses'] }),
  });
}

/** Mutation to raise/lower a barrier on an underpass. */
export function useChangeBarrier() {
  return useMutation({
    mutationFn: (data: { underpass_id: number; device_id: number; action: 'up' | 'down' }) =>
      api.post('/change-barrier', data),
  });
}

/** Fetches the list of all zones. */
export function useZones() {
  return useQuery({
    queryKey: ['zones'],
    queryFn: () => api.get('/api/zones').then((r) => r.data.data as Zone[]),
  });
}

/** Fetches a single zone by ID. */
export function useZone(id: number) {
  return useQuery({
    queryKey: ['zone', id],
    queryFn: () => api.get(`/api/zones/${id}`).then((r) => r.data.data as Zone),
    enabled: !!id,
  });
}

/** Mutation to create a new zone. */
export function useCreateZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string }) => api.post('/api/zones', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['zones'] }),
  });
}

/** Mutation to update an existing zone. */
export function useUpdateZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { name: string } }) =>
      api.put(`/api/zones/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zones'] });
      qc.invalidateQueries({ queryKey: ['zone'] });
    },
  });
}

/** Mutation to delete a zone by ID. */
export function useDeleteZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/zones/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['zones'] }),
  });
}

/** Fetches the list of all wards. */
export function useWards() {
  return useQuery({
    queryKey: ['wards'],
    queryFn: () => api.get('/api/wards').then((r) => r.data.data as Ward[]),
  });
}

/** Fetches wards belonging to a specific zone. */
export function useWardsByZone(zoneId: number) {
  return useQuery({
    queryKey: ['wards', 'by-zone', zoneId],
    queryFn: () => api.get(`/api/wards/by-zone/${zoneId}`).then((r) => r.data.data as Ward[]),
    enabled: !!zoneId,
  });
}

/** Fetches a single ward by ID. */
export function useWard(id: number) {
  return useQuery({
    queryKey: ['ward', id],
    queryFn: () => api.get(`/api/wards/${id}`).then((r) => r.data.data as Ward),
    enabled: !!id,
  });
}

/** Mutation to create a new ward. */
export function useCreateWard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { zones_id: number; name: string }) => api.post('/api/wards', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wards'] }),
  });
}

/** Mutation to update an existing ward. */
export function useUpdateWard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { zones_id: number; name: string } }) =>
      api.put(`/api/wards/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wards'] });
      qc.invalidateQueries({ queryKey: ['ward'] });
    },
  });
}

/** Mutation to delete a ward by ID. */
export function useDeleteWard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/wards/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wards'] }),
  });
}

/** Fetches a paginated list of admin users, optionally filtered by role. */
export function useUsers(role?: string) {
  return useQuery({
    queryKey: ['users', role],
    queryFn: () =>
      api.get('/api/users', { params: { role, limit: 100 } }).then((r) => r.data as PaginatedResponse<AdminUser>),
  });
}

/** Fetches a single admin user by ID. */
export function useUser(id: number) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => api.get(`/api/users/${id}`).then((r) => r.data.data as AdminUser),
    enabled: !!id,
  });
}

/** Fetches a minimal list of underpasses (id + name) for dropdowns. */
export function useUnderpassList() {
  return useQuery({
    queryKey: ['underpass-list'],
    queryFn: () =>
      api.get('/api/users/underpass-list').then((r) => r.data.data as { id: number; underpass_name: string }[]),
  });
}

/** Mutation to create a new admin user. */
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/api/users', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

/** Mutation to update an existing admin user. */
export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      api.put(`/api/users/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['user'] });
    },
  });
}

/** Mutation to delete an admin user by ID. */
export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

/** Mutation to toggle a user's active status. */
export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/api/users/${id}/toggle-active`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

/** Fetches MAC binding data (underpasses + MAC devices). */
export function useMacBinding() {
  return useQuery({
    queryKey: ['mac-binding'],
    queryFn: () => api.get('/api/mac-binding').then((r) => r.data.data as MacBindingData),
  });
}

/** Mutation to bind MAC addresses to underpasses. */
export function useBindMac() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { underpass_ids: number[]; mac_id: string }) => api.post('/api/mac-binding/bind', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mac-binding'] }),
  });
}

/** Mutation to remove a MAC-to-underpass binding. */
export function useRemoveMacBinding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { underpass_id?: number; mac_id?: string }) => api.post('/api/mac-binding/remove', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mac-binding'] }),
  });
}

/** Mutation to delete a MAC device by ID. */
export function useDeleteMacDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/mac-binding/macdevice/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mac-binding'] }),
  });
}

/** Fetches OTA data (underpasses + MAC devices with OTA status). */
export function useOtaData() {
  return useQuery({
    queryKey: ['ota'],
    queryFn: () => api.get('/api/ota').then((r) => r.data.data as OtaData),
  });
}

/** Mutation to upload a firmware binary for OTA update. */
export function useUploadOta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => api.post('/api/ota/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ota'] }),
  });
}

/** Mutation to reset OTA status for an underpass. */
export function useResetOta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/api/ota/reset/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ota'] }),
  });
}

/** Fetches the currently logged-in user's profile. */
export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get('/api/profile').then((r) => r.data.data),
  });
}

/** Mutation to update the current user's profile. */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.put('/api/profile', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

/** Mutation to change the current user's password. */
export function useChangePassword() {
  return useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) =>
      api.post('/api/profile/change-password', data),
  });
}

/** Mutation to set or reset an underpass sensor calibration. */
export function useCalibrate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { underpass_id: number; action: 'set' | 'reset' }) =>
      api.post('/api/ota/calibrate', data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['underpass', String(variables.underpass_id)] });
      qc.invalidateQueries({ queryKey: ['underpasses'] });
    },
  });
}

/** Mutation to set or reset an underpass LiDAR calibration. */
export function useLidarCalibrate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { underpass_id: number; action: 'set' | 'reset' }) =>
      api.post('/api/ota/lidar-calibrate', data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['underpass', String(variables.underpass_id)] });
      qc.invalidateQueries({ queryKey: ['underpasses'] });
    },
  });
}

/** Mutation to start a camera stream for an underpass. */
export function useStartStream() {
  return useMutation({
    mutationFn: (data: { cameraId: number; userpassId: number }) =>
      api.post('/api/stream/start', data).then((r) => r.data as { success: boolean; stream_url: string }),
  });
}

/** Mutation to stop one or more camera streams for an underpass. */
export function useStopStream() {
  return useMutation({
    mutationFn: (data: { cameraId?: number; userpassId: number; cameraIds?: number[] }) =>
      api.post('/api/stream/stop', data).then((r) => r.data),
  });
}

/** Mutation to send a keep-alive heartbeat for an active stream. */
export function useStreamHeartbeat() {
  return useMutation({
    mutationFn: (data: { cameraId: number; userpassId: number }) =>
      api.post('/api/stream/heartbeat', data).then((r) => r.data),
  });
}
