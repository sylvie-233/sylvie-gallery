import { useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Crown,
  Image as ImageIcon,
  Info,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react-native';
import type { NotificationDto, NotificationPageResult, NotificationType } from '@sylvie/types';
import { formatDateTime } from '@sylvie/utils';

import { AuthGate } from '@/components/auth-gate';
import { NotificationDetailModal } from '@/components/notification-detail-modal';
import { queryKeys } from '@/api/keys';
import { EmptyState, ErrorPanel, ListSkeleton } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { StackHeader } from '@/components/ui/screen';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/hooks/mutations';
import { useNotifications } from '@/hooks/queries';
import { useAuthStore } from '@/stores/auth';
import { colors, notificationColors, radius, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';

const ICONS: Record<NotificationType, LucideIcon> = {
  review: ShieldCheck,
  update: ImageIcon,
  benefit: Crown,
  system: Info,
};

/** 我的通知：全部 / 未读切换、标记已读、详情弹层与关联图集跳转。 */
export default function NotificationsScreen() {
  return (
    <View style={styles.root}>
      <StackHeader title="我的通知" />
      <AuthGate>
        <NotificationsContent />
      </AuthGate>
    </View>
  );
}

function NotificationsContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<NotificationDto | null>(null);

  const { data, error, isLoading, refetch, isRefetching } = useNotifications(page, filter);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  // 「全部」条数：未读筛选下列表 total 为未读数，这里沿用已缓存的全部列表总数。
  const cachedAll = queryClient.getQueryData<NotificationPageResult>(
    queryKeys.notifications('all', 1, token),
  );

  const switchFilter = (next: 'all' | 'unread') => {
    if (next === filter) {
      return;
    }
    setFilter(next);
    setPage(1);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const openNotification = (item: NotificationDto) => {
    setActive(item);
    if (!item.isRead) {
      markRead.mutate(item.id);
    }
  };

  const list = data?.list ?? [];
  const unread = data?.unread ?? 0;
  const displayAllTotal = filter === 'all' ? (data?.total ?? 0) : (cachedAll?.total ?? 0);
  const totalLabel = data ? data.total : 0;

  const renderBody = () => {
    if (isLoading && !data) {
      return <ListSkeleton count={4} height={104} />;
    }
    if (error && !data) {
      return (
        <ErrorPanel
          title="通知加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    if (list.length === 0) {
      if (filter === 'unread') {
        return (
          <View style={styles.emptyPanel}>
            <EmptyState
              icon={Bell}
              title="没有未读通知"
              text="所有通知都看完啦，切换到「全部」可以回看历史消息。"
              actionLabel="查看全部通知"
              onAction={() => switchFilter('all')}
            />
          </View>
        );
      }
      return (
        <View style={styles.emptyPanel}>
          <EmptyState
            icon={Bell}
            title="暂无通知"
            text="审核结果、订阅更新与权益变更会在这里通知你。"
            actionLabel="去逛图集"
            onAction={() => router.navigate('/albums')}
          />
        </View>
      );
    }
    return (
      <>
        <View style={styles.list}>
          {list.map((item) => {
            const palette = notificationColors[item.type] ?? notificationColors.system;
            const IconComponent = ICONS[item.type] ?? Info;
            return (
              <Pressable
                key={item.id}
                onPress={() => openNotification(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.typeLabel}通知：${item.title}`}
                android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
                style={({ pressed }) => [
                  styles.card,
                  item.isRead && styles.cardRead,
                  pressed && { opacity: 0.86 },
                ]}
              >
                <View style={[styles.cardIcon, { backgroundColor: palette?.background }]}>
                  <IconComponent
                    size={18}
                    color={palette?.color ?? colors.info}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.cardBody}>
                  <View style={styles.cardTop}>
                    <Text
                      style={[styles.cardTitle, !item.isRead && styles.cardTitleUnread]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    {!item.isRead ? <View style={styles.unreadDot} /> : null}
                  </View>
                  <View style={styles.cardMeta}>
                    <View style={styles.typeTag}>
                      <Text style={styles.typeTagText}>{item.typeLabel}</Text>
                    </View>
                    <Text style={styles.cardTime}>{formatDateTime(item.createdAt)}</Text>
                  </View>
                  <Text style={styles.cardContent} numberOfLines={2}>
                    {item.content}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Pagination page={data?.page ?? page} totalPages={data?.totalPages ?? 1} onChange={changePage} />
      </>
    );
  };

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface1}
          />
        }
      >
        <Text style={styles.subtitle}>审核结果、作者更新、权益变更与系统消息</Text>

        <View style={styles.toolbar}>
          <View style={styles.segment}>
            <Pressable
              onPress={() => switchFilter('all')}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === 'all' }}
              style={[styles.segmentItem, filter === 'all' && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, filter === 'all' && styles.segmentTextActive]}>
                全部 {displayAllTotal}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchFilter('unread')}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === 'unread' }}
              style={[styles.segmentItem, filter === 'unread' && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, filter === 'unread' && styles.segmentTextActive]}>
                未读 {unread}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => markAll.mutate()}
            disabled={markAll.isPending || unread === 0}
            accessibilityRole="button"
            accessibilityState={{ disabled: markAll.isPending || unread === 0 }}
            style={({ pressed }) => [
              styles.readAllButton,
              (markAll.isPending || unread === 0) && styles.disabled,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={styles.readAllText}>
              {markAll.isPending ? '处理中…' : '全部标为已读'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.countText}>
          {data ? `共 ${totalLabel} 条 · 第 ${data.page} / ${data.totalPages} 页` : '加载中…'}
        </Text>

        {renderBody()}
      </ScrollView>

      <NotificationDetailModal
        notification={active}
        onClose={() => setActive(null)}
        onOpenAlbum={(albumId) => router.push(`/album/${albumId}`)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 16,
    paddingBottom: 40,
  },
  subtitle: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 14,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  segment: {
    flexDirection: 'row',
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 3,
    gap: 2,
  },
  segmentItem: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
  },
  segmentItemActive: {
    backgroundColor: colors.brandDim,
  },
  segmentText: {
    color: colors.text2,
    fontSize: 12.5,
    fontWeight: '500',
  },
  segmentTextActive: {
    color: colors.brand2,
    fontWeight: '700',
  },
  readAllButton: {
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  readAllText: {
    color: colors.text2,
    fontSize: 12.5,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.4,
  },
  countText: {
    color: colors.text3,
    fontSize: 12,
    marginTop: 10,
    marginBottom: 14,
    fontVariant: ['tabular-nums'],
  },
  list: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    gap: 11,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 13,
  },
  cardRead: {
    opacity: 0.62,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    color: '#b9b9c2',
    fontSize: 13.5,
    fontWeight: '500',
  },
  cardTitleUnread: {
    color: '#ececef',
    fontWeight: '700',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeTag: {
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  typeTagText: {
    color: colors.text2,
    fontSize: 10.5,
    fontWeight: '600',
  },
  cardTime: {
    color: colors.text3,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  cardContent: {
    color: colors.text2,
    fontSize: 12.5,
    lineHeight: 19,
  },
  emptyPanel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
  },
});
