/**
 * 前台 API 端点封装：与 gallery-monorepo/apps/api 的 createRoute 声明一一对应，
 * 返回类型统一复用 `@sylvie/types` 中的 DTO。
 */
import type {
  AlbumCardDto,
  AlbumDetailDto,
  AnnouncementDto,
  AuthResult,
  AuthorDetailDto,
  AuthorDto,
  CheckinResult,
  CheckinStatus,
  CommentDto,
  FavoriteResult,
  MembershipPlanDto,
  NotificationPageResult,
  OrderDto,
  PageResult,
  PurchaseData,
  SendCodeResult,
  SiteBootstrap,
  SortType,
  SubscriptionResult,
  TagDto,
  UnlockResult,
  UserProfile,
  VipOrderResult,
} from '@sylvie/types';

import { File } from 'expo-file-system';

import { request } from './client';

export interface AlbumListParams {
  page?: number;
  pageSize?: number;
  sort?: SortType;
  tag?: string;
  keyword?: string;
  authorId?: number;
}

export interface UploadAssetInput {
  uri: string;
  name: string;
  type: string;
}

export const authApi = {
  sendCode: (email: string) =>
    request<SendCodeResult>('/auth/send-code', {
      method: 'POST',
      body: { email, scene: 'register' },
    }),
  register: (input: { nickname: string; email: string; password: string; code: string }) =>
    request<AuthResult>('/auth/register', { method: 'POST', body: input }),
  login: (email: string, password: string) =>
    request<AuthResult>('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => request<UserProfile>('/auth/me'),
  updateProfile: (input: { nickname?: string; avatarType?: 0 | 1; avatarIndex?: number }) =>
    request<UserProfile>('/auth/profile', { method: 'PATCH', body: input }),
  uploadAvatar: (file: UploadAssetInput) => {
    const form = new FormData();
    // SDK 58 的全局 fetch 为 expo/fetch，需要 Blob/File 部件；expo-file-system 的 File 实现了 Blob。
    const nativeFile = new File(file.uri);
    form.append('file', nativeFile as unknown as Blob, file.name);
    return request<UserProfile>('/auth/avatar', {
      method: 'POST',
      formData: form,
      timeoutMs: 60_000,
    });
  },
  checkinStatus: () => request<CheckinStatus>('/auth/checkin'),
  checkin: () => request<CheckinResult>('/auth/checkin', { method: 'POST' }),
};

export const siteApi = {
  bootstrap: () => request<SiteBootstrap>('/site/bootstrap'),
  config: () => request<Record<string, string>>('/site/config'),
};

export const albumApi = {
  list: (params: AlbumListParams = {}) =>
    request<PageResult<AlbumCardDto>>('/albums', {
      query: {
        page: params.page,
        pageSize: params.pageSize,
        sort: params.sort,
        tag: params.tag,
        keyword: params.keyword,
        authorId: params.authorId,
      },
    }),
  detail: (id: number) => request<AlbumDetailDto>(`/albums/${id}`),
  favorite: (id: number) => request<FavoriteResult>(`/albums/${id}/favorite`, { method: 'POST' }),
  unlock: (id: number) => request<UnlockResult>(`/albums/${id}/unlock`, { method: 'POST' }),
  comment: (
    id: number,
    input: { content: string; parentId?: number | null; replyToUserId?: number | null },
  ) => request<CommentDto>(`/albums/${id}/comments`, { method: 'POST', body: input }),
};

export const authorApi = {
  list: () => request<AuthorDto[]>('/authors'),
  detail: (id: number, params: { page?: number; pageSize?: number } = {}) =>
    request<AuthorDetailDto>(`/authors/${id}`, {
      query: { page: params.page, pageSize: params.pageSize },
    }),
  subscribe: (id: number) =>
    request<SubscriptionResult>(`/authors/${id}/subscribe`, { method: 'POST' }),
};

export const feedApi = {
  list: (params: { page?: number; pageSize?: number } = {}) =>
    request<PageResult<AlbumCardDto>>('/feed', {
      query: { page: params.page, pageSize: params.pageSize },
    }),
};

export const tagApi = {
  list: () => request<TagDto[]>('/tags'),
};

export const announcementApi = {
  list: (params: { page?: number; pageSize?: number; keyword?: string } = {}) =>
    request<PageResult<AnnouncementDto>>('/announcements', {
      query: { page: params.page, pageSize: params.pageSize, keyword: params.keyword },
    }),
};

export const orderApi = {
  plans: () => request<MembershipPlanDto[]>('/orders/plans'),
  createVip: (planCode: string) =>
    request<VipOrderResult>('/orders/vip', { method: 'POST', body: { planCode } }),
  pay: (orderNo: string) => request<OrderDto>(`/orders/${orderNo}/pay`, { method: 'POST' }),
  status: (orderNo: string) => request<OrderDto>(`/orders/${orderNo}/status`),
  mine: (params: { ordersPage?: number; unlocksPage?: number; pageSize?: number } = {}) =>
    request<PurchaseData>('/orders/mine', {
      query: {
        ordersPage: params.ordersPage,
        unlocksPage: params.unlocksPage,
        pageSize: params.pageSize,
      },
    }),
};

export const meApi = {
  favorites: (params: { page?: number; pageSize?: number } = {}) =>
    request<PageResult<AlbumCardDto>>('/me/favorites', {
      query: { page: params.page, pageSize: params.pageSize },
    }),
  subscriptions: (params: { page?: number; pageSize?: number } = {}) =>
    request<PageResult<AuthorDto>>('/me/subscriptions', {
      query: { page: params.page, pageSize: params.pageSize },
    }),
};

export const notificationApi = {
  list: (params: { page?: number; pageSize?: number; filter?: 'all' | 'unread' } = {}) =>
    request<NotificationPageResult>('/notifications', {
      query: { page: params.page, pageSize: params.pageSize, filter: params.filter },
    }),
  read: (id: number) => request<null>(`/notifications/${id}/read`, { method: 'POST' }),
  readAll: () => request<null>('/notifications/read-all', { method: 'POST' }),
};

export const commentApi = {
  remove: (id: number) => request<null>(`/comments/${id}`, { method: 'DELETE' }),
};
