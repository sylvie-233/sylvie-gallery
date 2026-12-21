/**
 * TanStack Query 键工厂。
 * 与 Web 的 SWR key 约定一致：带个性化字段的查询把 token（游客为 'guest'）纳入 key，
 * 登录 / 退出 / 切换账号后自动切换缓存，避免收藏、订阅状态串号。
 */
import type { SortType } from '@sylvie/types';

const tokenPart = (token: string | null) => token ?? 'guest';

export const queryKeys = {
  me: (token: string | null) => ['me', tokenPart(token)] as const,
  bootstrap: (token: string | null) => ['bootstrap', tokenPart(token)] as const,
  plans: () => ['plans'] as const,
  tags: () => ['tags'] as const,
  albums: (
    params: {
      page: number;
      pageSize: number;
      sort: SortType;
      tag?: string;
      keyword?: string;
      authorId?: number;
    },
    token: string | null,
  ) => ['albums', params, tokenPart(token)] as const,
  album: (id: number, token: string | null) => ['album', id, tokenPart(token)] as const,
  feed: (token: string | null) => ['feed', tokenPart(token)] as const,
  authors: (token: string | null) => ['authors', tokenPart(token)] as const,
  author: (id: number, page: number, token: string | null) =>
    ['author', id, page, tokenPart(token)] as const,
  announcements: (page: number, keyword: string, token: string | null) =>
    ['announcements', page, keyword, tokenPart(token)] as const,
  favorites: (page: number, pageSize: number, token: string | null) =>
    ['favorites', page, pageSize, tokenPart(token)] as const,
  subscriptions: (page: number, pageSize: number, token: string | null) =>
    ['subscriptions', page, pageSize, tokenPart(token)] as const,
  notifications: (filter: 'all' | 'unread', page: number, token: string | null) =>
    ['notifications', filter, page, tokenPart(token)] as const,
  purchases: (ordersPage: number, unlocksPage: number, pageSize: number, token: string | null) =>
    ['purchases', ordersPage, unlocksPage, pageSize, tokenPart(token)] as const,
  checkin: (token: string | null) => ['checkin', tokenPart(token)] as const,
};
