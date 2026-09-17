import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import api from '@/lib/api';
import type { ReactNode } from 'react';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
  setAuthToken: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: null });
});

describe('useAuth', () => {
  it('starts with null user and loading=false when no token', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('login sets user and token', async () => {
    const userData = { id: 1, name: 'Admin', email: 'admin@test.com', role: 'SuperAdmin' as const };
    vi.mocked(api.post).mockResolvedValue({ data: { data: { token: 'jwt-token', user: userData } } });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.login('admin@test.com', 'password');
    });

    expect(result.current.token).toBe('jwt-token');
    expect(result.current.user).toEqual(userData);
  });

  it('logout clears user and token', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { data: { token: 'jwt', user: { id: 1, name: 'A', email: 'a@b.com', role: 'SuperAdmin' as const } } } });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => result.current.login('a@b.com', 'p'));
    act(() => result.current.logout());
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('loads user from saved token on mount', async () => {
    window.localStorage.setItem('token', 'saved-token');
    const userData = { id: '2', name: 'User', email: 'u@t.com', role: 'Visitor' as const };
    vi.mocked(api.get).mockResolvedValue({ data: userData });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toEqual(userData);
    expect(result.current.token).toBe('saved-token');
  });

  it('clears token on /api/me failure', async () => {
    window.localStorage.setItem('token', 'bad-token');
    vi.mocked(api.get).mockRejectedValue(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
  });
});
