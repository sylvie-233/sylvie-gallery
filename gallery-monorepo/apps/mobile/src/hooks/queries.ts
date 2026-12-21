/**
 * 服务端数据查询 Hooks（TanStack Query）。
 * 查询键统一由 `queryKeys` 生成，个性化查询携带 token / guest。
 */
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import type { SortType } from '@sylvie/types';

import {
  announcementApi,
  authorApi,
  authApi,
  feedApi,
  meApi,
  notificationApi,
  orderApi,
  siteApi,
  tagApi,
  albumApi,
} from '@/api/endpoints';
import { queryKeys } from '@/api/keys';
import { useAuthStore } from '@/stores/auth';

export const ALBUM_PAGE_SIZE = 24;
export const FEED_PAGE_SIZE = 12;
export const FEED_INITIAL_COUNT = 24;
export const FEED_MAX_COUNT = 48;

export function useBootstrap() {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.bootstrap(token),
    queryFn: () => siteApi.bootstrap(),
    staleTime: 30_000,
  });
}

export function usePlans() {
  return useQuery({
    queryKey: queryKeys.plans(),
    queryFn: () => orderApi.plans(),
    staleTime: 5 * 60_000,
  });
}

export function useAlbumList(params: {
  page: number;
  sort: SortType;
  tag?: string;
  keyword?: string;
}) {
  const token = useAuthStore((state) => state.token);
  const normalized = {
    page: params.page,
    pageSize: ALBUM_PAGE_SIZE,
    sort: params.sort,
    tag: params.tag ?? '',
    keyword: params.keyword ?? '',
  };
  return useQuery({
    queryKey: queryKeys.albums(normalized, token),
    queryFn: () =>
      albumApi.list({
        page: normalized.page,
        pageSize: normalized.pageSize,
        sort: normalized.sort,
        tag: normalized.tag || undefined,
        keyword: normalized.keyword || undefined,
      }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useAlbumDetail(id: number | null) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.album(id ?? 0, token),
    queryFn: () => albumApi.detail(id as number),
    enabled: typeof id === 'number' && Number.isInteger(id) && id > 0,
    // 详情接口会累加浏览量，避免频繁重新拉取；解锁 / 评论等操作后显式失效。
    staleTime: 20_000,
  });
}

export function useFeed() {
  const token = useAuthStore((state) => state.token);
  return useInfiniteQuery({
    queryKey: queryKeys.feed(token),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => feedApi.list({ page: pageParam, pageSize: FEED_PAGE_SIZE }),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0);
      if (loaded >= FEED_MAX_COUNT) {
        return undefined;
      }
      return lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined;
    },
    staleTime: 15_000,
  });
}

export function useTags() {
  return useQuery({
    queryKey: queryKeys.tags(),
    queryFn: () => tagApi.list(),
    staleTime: 2 * 60_000,
  });
}

export function useAnnouncements(page: number, keyword: string) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.announcements(page, keyword, token),
    queryFn: () => announcementApi.list({ page, pageSize: 8, keyword: keyword || undefined }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useAuthors() {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.authors(token),
    queryFn: () => authorApi.list(),
    staleTime: 30_000,
  });
}

export function useAuthorDetail(id: number | null, page: number) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.author(id ?? 0, page, token),
    queryFn: () => authorApi.detail(id as number, { page, pageSize: 12 }),
    enabled: typeof id === 'number' && Number.isInteger(id) && id > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useFavorites(page: number, pageSize: number) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.favorites(page, pageSize, token),
    queryFn: () => meApi.favorites({ page, pageSize }),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useSubscriptions(page: number, pageSize: number) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.subscriptions(page, pageSize, token),
    queryFn: () => meApi.subscriptions({ page, pageSize }),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useNotifications(page: number, filter: 'all' | 'unread') {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.notifications(filter, page, token),
    queryFn: () => notificationApi.list({ page, pageSize: 5, filter }),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

export function usePurchases(ordersPage: number, unlocksPage: number, pageSize = 6) {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.purchases(ordersPage, unlocksPage, pageSize, token),
    queryFn: () => orderApi.mine({ ordersPage, unlocksPage, pageSize }),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useCheckinStatus() {
  const token = useAuthStore((state) => state.token);
  return useQuery({
    queryKey: queryKeys.checkin(token),
    queryFn: () => authApi.checkinStatus(),
    enabled: Boolean(token),
    staleTime: 30_000,
  });
}
