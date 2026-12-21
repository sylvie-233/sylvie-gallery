/**
 * 写操作 Hooks：统一处理接口调用、Toast 文案、Query 缓存更新与失效。
 * 与 Web 端行为对齐：收藏 / 订阅为切换语义；解锁后刷新详情；评论先审后发。
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  AlbumCardDto,
  AlbumDetailDto,
  AuthorDetailDto,
  AuthorDto,
  PageResult,
  SiteBootstrap,
  UserProfile,
} from '@sylvie/types';

import { albumApi, authApi, authorApi, commentApi, notificationApi } from '@/api/endpoints';
import type { UploadAssetInput } from '@/api/endpoints';
import { queryKeys } from '@/api/keys';
import { errorMessage } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/stores/toast';

import { useAuth } from './use-auth';

export function invalidateAlbumCollections(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ['albums'] });
  void queryClient.invalidateQueries({ queryKey: ['feed'] });
  void queryClient.invalidateQueries({ queryKey: ['favorites'] });
  void queryClient.invalidateQueries({ queryKey: ['bootstrap'] });
  void queryClient.invalidateQueries({ queryKey: ['author'] });
  void queryClient.invalidateQueries({ queryKey: ['authors'] });
}

/** 图集详情接口会累加浏览量，收藏 / 订阅这类操作直接改缓存，不重新拉详情。 */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (albumId: number) => albumApi.favorite(albumId),
    onSuccess: (result, albumId) => {
      toast(result.favorited ? '已收藏' : '已取消收藏', 'success');
      queryClient.setQueriesData<AlbumDetailDto | undefined>(
        { queryKey: ['album', albumId] },
        (old) =>
          old ? { ...old, favorited: result.favorited, favCount: result.favCount } : old,
      );
      queryClient.setQueriesData<PageResult<AlbumCardDto> | undefined>(
        { queryKey: ['albums'] },
        (old) =>
          old
            ? {
                ...old,
                list: old.list.map((item) =>
                  item.id === albumId
                    ? { ...item, favorited: result.favorited, favCount: result.favCount }
                    : item,
                ),
              }
            : old,
      );
      queryClient.setQueriesData<{ pages: PageResult<AlbumCardDto>[] } | undefined>(
        { queryKey: ['feed'] },
        (old) =>
          old
            ? {
                ...old,
                pages: old.pages.map((page) => ({
                  ...page,
                  list: page.list.map((item) =>
                    item.id === albumId
                      ? { ...item, favorited: result.favorited, favCount: result.favCount }
                      : item,
                  ),
                })),
              }
            : old,
      );
      queryClient.setQueriesData<SiteBootstrap | undefined>(
        { queryKey: ['bootstrap'] },
        (old) =>
          old
            ? {
                ...old,
                latestAlbums: old.latestAlbums.map((item) =>
                  item.id === albumId
                    ? { ...item, favorited: result.favorited, favCount: result.favCount }
                    : item,
                ),
              }
            : old,
      );
      // 收藏页需要移除已取消收藏的条目；作者主页内的卡片也同步刷新。
      void queryClient.invalidateQueries({ queryKey: ['favorites'] });
      void queryClient.invalidateQueries({ queryKey: ['author'] });
    },
    onError: (error) => {
      toast(errorMessage(error, '操作失败'), 'error');
    },
  });
}

export function useToggleSubscribe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (authorId: number) => authorApi.subscribe(authorId),
    onSuccess: (result, authorId) => {
      toast(result.subscribed ? '已订阅该作者' : '已取消订阅', 'success');
      queryClient.setQueriesData<AuthorDetailDto | undefined>(
        { queryKey: ['author', authorId] },
        (old) => (old ? { ...old, author: { ...old.author, subscribed: result.subscribed } } : old),
      );
      queryClient.setQueriesData<AlbumDetailDto | undefined>(
        { queryKey: ['album'] },
        (old) =>
          old && old.author.id === authorId
            ? { ...old, author: { ...old.author, subscribed: result.subscribed } }
            : old,
      );
      queryClient.setQueriesData<AuthorDto[] | undefined>(
        { queryKey: ['authors'] },
        (old) =>
          old?.map((item) =>
            item.id === authorId ? { ...item, subscribed: result.subscribed } : item,
          ),
      );
      queryClient.setQueriesData<SiteBootstrap | undefined>(
        { queryKey: ['bootstrap'] },
        (old) =>
          old
            ? {
                ...old,
                authors: old.authors.map((item) =>
                  item.id === authorId ? { ...item, subscribed: result.subscribed } : item,
                ),
              }
            : old,
      );
      void queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      void queryClient.invalidateQueries({ queryKey: ['author', authorId] });
    },
    onError: (error) => {
      toast(errorMessage(error, '操作失败'), 'error');
    },
  });
}

export function useUnlockAlbum() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: (albumId: number) => albumApi.unlock(albumId),
    onSuccess: async (result, albumId) => {
      toast(
        result.already ? '当前已可查看全部内容' : `解锁成功，当前剩余 ${result.points} 积分`,
        'success',
      );
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['album', albumId] });
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      invalidateAlbumCollections(queryClient);
    },
    onError: (error) => {
      toast(errorMessage(error, '解锁失败'), 'error');
    },
  });
}

export function useCheckin() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: () => authApi.checkin(),
    onSuccess: async (result) => {
      toast(result.message, result.checkin ? 'success' : 'info');
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['checkin'] });
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
    },
    onError: (error) => {
      toast(errorMessage(error, '签到失败'), 'error');
    },
  });
}

export function useSubmitComment() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: (input: {
      albumId: number;
      content: string;
      parentId?: number | null;
      replyToUserId?: number | null;
    }) =>
      albumApi.comment(input.albumId, {
        content: input.content,
        parentId: input.parentId ?? undefined,
        replyToUserId: input.replyToUserId ?? undefined,
      }),
    onSuccess: async (result, input) => {
      toast(
        input.parentId ? '回复已提交，审核通过后展示' : '评论已提交，审核通过后展示',
        'success',
      );
      // 本人 pending 评论会随详情返回，重新拉取即可立即展示「审核中」。
      void queryClient.invalidateQueries({ queryKey: ['album', input.albumId] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await refreshUser();
      void result;
    },
    onError: (error, input) => {
      toast(errorMessage(error, input.parentId ? '回复失败' : '评论失败'), 'error');
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: (input: { commentId: number; albumId: number }) =>
      commentApi.remove(input.commentId),
    onSuccess: async (_data, input) => {
      toast('评论已删除', 'success');
      void queryClient.invalidateQueries({ queryKey: ['album', input.albumId] });
      await refreshUser();
    },
    onError: (error) => {
      toast(errorMessage(error, '删除失败'), 'error');
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: (id: number) => notificationApi.read(id),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await refreshUser();
    },
    // 标已读失败不打断查看详情（与 Web 一致，静默忽略）。
    onError: () => undefined,
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: () => notificationApi.readAll(),
    onSuccess: async () => {
      toast('全部通知已标记为已读', 'success');
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await refreshUser();
    },
    onError: (error) => {
      toast(errorMessage(error, '操作失败'), 'error');
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { setProfile } = useAuth();
  return useMutation({
    mutationFn: (input: { nickname?: string; avatarType?: 0 | 1; avatarIndex?: number }) =>
      authApi.updateProfile(input),
    onSuccess: async (profile: UserProfile) => {
      setProfile(profile);
      toast('资料已更新', 'success');
      const token = useAuthStore.getState().token;
      if (token) {
        queryClient.setQueryData(queryKeys.me(token), profile);
      }
    },
    onError: (error) => {
      toast(errorMessage(error, '保存失败'), 'error');
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  const { setProfile } = useAuth();
  return useMutation({
    mutationFn: (file: UploadAssetInput) => authApi.uploadAvatar(file),
    onSuccess: (profile: UserProfile) => {
      setProfile(profile);
      toast('头像已更新', 'success');
      const token = useAuthStore.getState().token;
      if (token) {
        queryClient.setQueryData(queryKeys.me(token), profile);
      }
    },
    onError: (error) => {
      toast(errorMessage(error, '头像上传失败'), 'error');
    },
  });
}
