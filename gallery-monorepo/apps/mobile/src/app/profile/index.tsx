import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  CalendarCheck,
  Heart,
  LogOut,
  SquarePen,
  Users,
} from 'lucide-react-native';
import { formatDate } from '@sylvie/utils';

import { AlbumCard } from '@/components/album-card';
import { AuthGate } from '@/components/auth-gate';
import { AuthorCard } from '@/components/author-card';
import { UserAvatar } from '@/components/ui/avatar';
import { DotBadge, RoleBadge } from '@/components/ui/badges';
import { Button } from '@/components/ui/button';
import {
  AlbumGridSkeleton,
  EmptyState,
  Skeleton,
} from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { SectionHead, StackHeader } from '@/components/ui/screen';
import { useCheckinStatus, useFavorites, usePurchases, useSubscriptions } from '@/hooks/queries';
import { useCheckin } from '@/hooks/mutations';
import { useAuth } from '@/hooks/use-auth';
import { confirm } from '@/stores/confirm';
import { toast } from '@/stores/toast';
import { colors, radius, spacing } from '@/theme';
import { useGridMetrics } from '@/utils/layout';

/** 个人中心：资料卡、统计、签到、最近收藏与已订阅作者。 */
export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <View style={styles.root}>
      <StackHeader
        title="个人中心"
        right={
          user ? (
            <Pressable
              onPress={() => router.push('/notifications')}
              accessibilityRole="button"
              accessibilityLabel="我的通知"
              hitSlop={8}
              style={styles.headerBell}
            >
              <Bell size={20} color={colors.text1} strokeWidth={1.9} />
              {user.unreadCount > 0 ? (
                <View style={styles.headerBadge}>
                  <DotBadge count={user.unreadCount} />
                </View>
              ) : null}
            </Pressable>
          ) : undefined
        }
      />
      <AuthGate>
        <ProfileContent />
      </AuthGate>
    </View>
  );
}

function ProfileContent() {
  const router = useRouter();
  const { user, refreshUser, logout } = useAuth();
  const [subPage, setSubPage] = useState(1);
  const albumGrid = useGridMetrics();
  const authorGrid = useGridMetrics({ variant: 'author' });

  const favoritesQuery = useFavorites(1, 4);
  const overviewQuery = usePurchases(1, 1, 1);
  const subscriptionsQuery = useSubscriptions(subPage, 12);
  const checkinStatusQuery = useCheckinStatus();
  const checkinMutation = useCheckin();

  if (!user) {
    return null;
  }

  const favoritesTotal = favoritesQuery.data?.total ?? 0;
  const overview = overviewQuery.data?.overview;
  const purchaseCount = (overview?.vipOrderCount ?? 0) + (overview?.unlockedCount ?? 0);
  const subscriptionsTotal = subscriptionsQuery.data?.total ?? 0;
  const recentFavorites = favoritesQuery.data?.list ?? [];
  const subscriptions = subscriptionsQuery.data?.list ?? [];
  const checkedIn = checkinStatusQuery.data?.checkedIn ?? false;
  const dailyPoints = checkinStatusQuery.data?.dailyPoints ?? 2;

  const refreshing =
    favoritesQuery.isRefetching ||
    overviewQuery.isRefetching ||
    subscriptionsQuery.isRefetching ||
    checkinStatusQuery.isRefetching;

  const handleRefresh = () => {
    void Promise.all([
      refreshUser(),
      favoritesQuery.refetch(),
      overviewQuery.refetch(),
      subscriptionsQuery.refetch(),
      checkinStatusQuery.refetch(),
    ]);
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: '退出登录？',
      text: '退出后本地解锁记录会保留，下次登录仍可继续查看。',
      okText: '退出登录',
    });
    if (!ok) {
      return;
    }
    await logout();
    toast('已退出登录', 'success');
    router.navigate('/');
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.brand}
          colors={[colors.brand]}
          progressBackgroundColor={colors.surface1}
        />
      }
    >
      {/* 资料卡 */}
      <View style={styles.panel}>
        <View style={styles.profileRow}>
          <UserAvatar user={user} size={58} />
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.nickname} numberOfLines={1}>
                {user.nickname}
              </Text>
              <RoleBadge role={user.effectiveRole} />
            </View>
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
            <Button
              label="编辑资料"
              variant="outline"
              size="sm"
              icon={<SquarePen size={13} color={colors.text1} />}
              onPress={() => router.push('/profile/edit')}
              style={styles.editButton}
            />
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatBox
            label="收藏"
            value={favoritesTotal}
            onPress={() => router.push('/favorites')}
          />
          <StatBox
            label="购买"
            value={purchaseCount}
            onPress={() => router.push('/purchases')}
          />
          <StatBox label="订阅" value={subscriptionsTotal} />
        </View>
      </View>

      {/* 账号详情 */}
      <View style={[styles.panel, styles.detailPanel]}>
        <View style={styles.detailGrid}>
          <DetailItem label="邮箱" value={user.email} />
          <DetailItem
            label="会员状态"
            value={
              user.isVip ? `付费会员 · 至 ${formatDate(user.vipExpireAt)}` : '注册会员 · 未开通付费会员'
            }
          />
          <DetailItem label="解锁积分" value={`${user.points} 分`} />
          <DetailItem label="已订阅作者" value={`${subscriptionsTotal} 位`} />
        </View>
      </View>

      {/* 每日签到 */}
      <View style={[styles.panel, styles.checkinPanel]}>
        <View style={styles.checkinHeader}>
          <View style={styles.checkinTitleRow}>
            <CalendarCheck size={17} color={colors.brand2} strokeWidth={2} />
            <Text style={styles.checkinTitle}>每日签到</Text>
          </View>
          <Text style={styles.checkinPoints}>当前 {user.points} 积分</Text>
        </View>
        <Text style={styles.checkinDesc}>
          每天签到可领取 {dailyPoints} 解锁积分，积分仅用于解锁图集，下载不扣分。
        </Text>
        <View style={styles.checkinFooter}>
          <Text style={styles.checkinStatus}>
            {checkedIn ? '今日已签到 · 明天再来' : '今日尚未签到'}
          </Text>
          <Button
            label={checkedIn ? '已签到' : checkinMutation.isPending ? '签到中…' : `签到 +${dailyPoints}`}
            variant={checkedIn ? 'outline' : 'primary'}
            size="sm"
            disabled={checkedIn || checkinMutation.isPending}
            loading={checkinMutation.isPending}
            onPress={() => checkinMutation.mutate()}
          />
        </View>
      </View>

      {/* 最近收藏 */}
      <SectionHead
        title="最近收藏"
        linkLabel={recentFavorites.length > 0 ? '查看全部' : undefined}
        onLink={() => router.push('/favorites')}
        style={{ marginTop: 26 }}
      />
      {favoritesQuery.isLoading && !favoritesQuery.data ? (
        <AlbumGridSkeleton count={2} />
      ) : recentFavorites.length > 0 ? (
        <View style={styles.grid}>
          {recentFavorites.map((album, index) => (
            <AlbumCard key={album.id} album={album} width={albumGrid.cardWidth} index={index} />
          ))}
        </View>
      ) : (
        <View style={styles.emptyPanel}>
          <EmptyState
            icon={Heart}
            title="还没有收藏"
            text="喜欢某套图集时点一下星标，会出现在这里。"
            actionLabel="去逛图集"
            onAction={() => router.navigate('/albums')}
          />
        </View>
      )}

      {/* 已订阅作者 */}
      <SectionHead
        title="已订阅作者"
        subtitle={
          subscriptions.length > 0 && subscriptionsQuery.data
            ? `${subscriptionsQuery.data.total} 位 · 第 ${subscriptionsQuery.data.page} / ${subscriptionsQuery.data.totalPages} 页`
            : undefined
        }
        linkLabel="我的购买"
        onLink={() => router.push('/purchases')}
        style={{ marginTop: 28 }}
      />
      {subscriptionsQuery.isLoading && !subscriptionsQuery.data ? (
        <View style={styles.grid}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} width={authorGrid.cardWidth} height={authorGrid.cardWidth + 28} radius={12} />
          ))}
        </View>
      ) : subscriptions.length > 0 ? (
        <>
          <View style={styles.grid}>
            {subscriptions.map((author) => (
              <AuthorCard key={author.id} author={author} width={authorGrid.cardWidth} />
            ))}
          </View>
          <Pagination
            page={subscriptionsQuery.data?.page ?? subPage}
            totalPages={subscriptionsQuery.data?.totalPages ?? 1}
            onChange={(next) => setSubPage(next)}
          />
        </>
      ) : (
        <View style={styles.emptyPanel}>
          <EmptyState
            icon={Users}
            title="还没有订阅作者"
            text="在作者主页点击订阅，有新图时会收到站内通知。"
            actionLabel="去发现作者"
            onAction={() => router.push('/authors')}
          />
        </View>
      )}

      {/* 退出登录 */}
      <View style={[styles.panel, { marginTop: 28 }]}>
        <Pressable
          onPress={() => {
            void handleLogout();
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.logoutRow, pressed && { opacity: 0.75 }]}
        >
          <LogOut size={16} color={colors.danger} strokeWidth={2} />
          <Text style={styles.logoutText}>退出登录</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function StatBox({
  label,
  value,
  onPress,
}: {
  label: string;
  value: number;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${value}`}
        style={({ pressed }) => [styles.statBox, pressed && { opacity: 0.78 }]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={styles.statBox}>{content}</View>;
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailItem}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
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
    paddingTop: 18,
    paddingBottom: 40,
  },
  headerBell: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadge: {
    position: 'absolute',
    top: 1,
    right: -2,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  nickname: {
    color: colors.text1,
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
  email: {
    color: colors.text3,
    fontSize: 12.5,
  },
  editButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    height: 32,
    paddingHorizontal: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  statBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    color: colors.text1,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.text3,
    fontSize: 11.5,
  },
  detailPanel: {
    marginTop: 14,
    paddingVertical: 8,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  detailItem: {
    width: '50%',
    paddingVertical: 8,
    paddingRight: 8,
    gap: 3,
  },
  detailLabel: {
    color: colors.text3,
    fontSize: 11.5,
  },
  detailValue: {
    color: colors.text1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  checkinPanel: {
    marginTop: 14,
  },
  checkinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkinTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  checkinTitle: {
    color: colors.text1,
    fontSize: 15,
    fontWeight: '700',
  },
  checkinPoints: {
    color: colors.brand2,
    fontSize: 12.5,
    fontWeight: '700',
  },
  checkinDesc: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 8,
  },
  checkinFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
  },
  checkinStatus: {
    color: colors.text2,
    fontSize: 12.5,
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gridGap,
  },
  emptyPanel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 4,
  },
  logoutText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
});

