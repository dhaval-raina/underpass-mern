import React, { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '@/lib/api';
import { useUnderpasses, useUnderpass, useCreateUnderpass, useDeleteUnderpass } from '@/hooks/use-underpasses';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}));

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return React.createElement(QueryClientProvider, { client: qc }, children);
  };
}

beforeEach(() => { vi.clearAllMocks(); });

describe('useUnderpasses', () => {
  it('fetches underpass list', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [{ id: 1, underpass_name: 'Test' }] } });
    const { result } = renderHook(() => useUnderpasses(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });
});

describe('useUnderpass', () => {
  it('fetches single underpass by id', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: { id: '42', underpass_name: 'Single' } } });
    const { result } = renderHook(() => useUnderpass('42'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.underpass_name).toBe('Single');
  });

  it('is disabled when id is empty', () => {
    const { result } = renderHook(() => useUnderpass(''), { wrapper: createWrapper() });
    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useCreateUnderpass', () => {
  it('posts and invalidates', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => useCreateUnderpass(), { wrapper: createWrapper() });
    act(() => result.current.mutate({ underpass_name: 'New' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.post).toHaveBeenCalledWith('/api/underpasses', { underpass_name: 'New' });
  });
});

describe('useDeleteUnderpass', () => {
  it('deletes and invalidates', async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => useDeleteUnderpass(), { wrapper: createWrapper() });
    act(() => result.current.mutate('1'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.delete).toHaveBeenCalledWith('/api/underpasses/1');
  });
});