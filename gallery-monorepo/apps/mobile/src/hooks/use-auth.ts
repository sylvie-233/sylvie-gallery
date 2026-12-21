/**
 * 登录态 Hook：组合 zustand 会话存储与 `/api/auth/me` 校验。
 * - 冷启动时从 SecureStore 读取 token，再向 /auth/me 校验并刷新资料；
 * - 401 自动清理本地会话；
 * - 登录 / 注册 / 退出后切换 token keyed 缓存并全局失效，保证个性化字段同步。
 */
import { useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { AuthResult, UserProfile } from '@sylvie/types';

import { ApiError } from '@/api/client';
import { authApi } from '@/api/endpoints';
import { queryKeys } from '@/api/keys';
import { useAuthStore } from '@/stores/auth';

const PERSONAL_QUERY_ROOTS = new Set([
  'me',
  'notifications',
  'favorites',
  'subscriptions',
  'purchases',
  'checkin',
]);

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const profile = useAuthStore((state) => state.profile);
  const hydrated = useAuthStore((state) => state.hydrated);
  const setSession = useAuthStore((state) => state.setSession);
  const setProfileStore = useAuthStore((state) => state.setProfile);
  const clear = useAuthStore((state) => state.clear);

  const meQuery = useQuery({
    queryKey: queryKeys.me(token),
    queryFn: () => authApi.me(),
    enabled: Boolean(token),
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data) {
      setProfileStore(meQuery.data);
    }
  }, [meQuery.data, setProfileStore]);

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      void clear();
    }
  }, [meQuery.error, clear]);

  const user: UserProfile | null = token ? (profile ?? meQuery.data ?? null) : null;
  const loading = hydrated && Boolean(token) && !user && meQuery.isPending;
  const authError =
    token && !user && meQuery.isError && !(meQuery.error instanceof ApiError && meQuery.error.status === 401)
      ? (meQuery.error as Error)
      : null;

  const applySession = useCallback(
    async (result: AuthResult) => {
      await setSession(result.token, result.profile);
      queryClient.setQueryData(queryKeys.me(result.token), result.profile);
      await queryClient.invalidateQueries();
      return result.profile;
    },
    [queryClient, setSession],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login(email, password);
      return applySession(result);
    },
    [applySession],
  );

  const register = useCallback(
    async (input: { nickname: string; email: string; password: string; code: string }) => {
      const result = await authApi.register(input);
      return applySession(result);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await clear();
    queryClient.removeQueries({
      predicate: (query) => PERSONAL_QUERY_ROOTS.has(String(query.queryKey[0])),
    });
    await queryClient.invalidateQueries();
  }, [clear, queryClient]);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    const currentToken = useAuthStore.getState().token;
    if (!currentToken) {
      return null;
    }
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.me(currentToken),
        queryFn: () => authApi.me(),
        staleTime: 0,
      });
      setProfileStore(data);
      return data;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clear();
      }
      return null;
    }
  }, [clear, queryClient, setProfileStore]);

  const setProfile = useCallback(
    (next: UserProfile) => {
      setProfileStore(next);
      const currentToken = useAuthStore.getState().token;
      if (currentToken) {
        queryClient.setQueryData(queryKeys.me(currentToken), next);
      }
    },
    [queryClient, setProfileStore],
  );

  /** 需要登录的操作统一调用：未登录时跳转登录页并返回 false。 */
  const requireAuth = useCallback((): boolean => {
    if (useAuthStore.getState().token) {
      return true;
    }
    router.push('/login');
    return false;
  }, [router]);

  return {
    user,
    token,
    hydrated,
    loading,
    authError,
    login,
    register,
    logout,
    refreshUser,
    setProfile,
    requireAuth,
    retryMe: () => void meQuery.refetch(),
  };
}
