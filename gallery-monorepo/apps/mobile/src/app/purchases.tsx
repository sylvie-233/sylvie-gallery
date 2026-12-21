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
import { Crown, Eye, Receipt } from 'lucide-react-native';
import { formatDateTime, formatPrice } from '@sylvie/utils';

import { AuthGate } from '@/components/auth-gate';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorPanel, Skeleton } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { SectionHead, StackHeader } from '@/components/ui/screen';
import { SmartImage } from '@/components/ui/smart-image';
import { usePurchaseVip } from '@/hooks/use-purchase-vip';
import { usePlans, usePurchases } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { colors, radius, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';

/** 我的购买：消费概览、会员订单（续费）与积分解锁记录。 */
export default function PurchasesScreen() {
  return (
    <View style={styles.root}>
      <StackHeader title="我的购买" />
      <AuthGate>
        <PurchasesContent />
      </AuthGate>
    </View>
  );
}

function PurchasesContent() {
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { user } = useAuth();
  const [ordersPage, setOrdersPage] = useState(1);
  const [unlocksPage, setUnlocksPage] = useState(1);
  const [renewing, setRenewing] = useState(false);

  const { data, error, isLoading, refetch, isRefetching } = usePurchases(
    ordersPage,
    unlocksPage,
    6,
  );
  const plansQuery = usePlans();
  const purchase = usePurchaseVip();

  const handleRenew = async () => {
    if (renewing) {
      return;
    }
    const plan = plansQuery.data?.[0];
    if (!plan) {
      return;
    }
    setRenewing(true);
    try {
      await purchase(plan);
    } finally {
      setRenewing(false);
    }
  };

  const changeOrdersPage = (next: number) => {
    setOrdersPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const changeUnlocksPage = (next: number) => {
    setUnlocksPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const overview = data?.overview;
  const orders = data?.orders ?? [];
  const unlocks = data?.unlocks ?? [];
  const ordersTotal = data?.ordersTotal ?? 0;
  const unlocksTotal = data?.unlocksTotal ?? 0;

  return (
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
      <Text style={styles.subtitle}>会员订单与积分解锁记录</Text>

      {isLoading && !data ? (
        <View style={{ gap: 12 }}>
          <Skeleton height={82} radius={14} />
          <Skeleton height={116} radius={14} />
          <Skeleton height={116} radius={14} />
        </View>
      ) : error && !data ? (
        <ErrorPanel
          title="购买记录加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <>
          {/* 概览三卡 */}
          <View style={styles.overviewRow}>
            <View style={styles.overviewBox}>
              <Text style={styles.overviewValue}>
                {formatPrice(overview?.totalSpentCents ?? 0)}
              </Text>
              <Text style={styles.overviewLabel}>累计消费</Text>
            </View>
            <View style={styles.overviewBox}>
              <Text style={styles.overviewValue}>{overview?.vipOrderCount ?? 0}</Text>
              <Text style={styles.overviewLabel}>会员订单数</Text>
            </View>
            <View style={styles.overviewBox}>
              <Text style={styles.overviewValue}>{overview?.unlockedCount ?? 0}</Text>
              <Text style={styles.overviewLabel}>已解锁图集数</Text>
            </View>
          </View>

          {ordersTotal === 0 && unlocksTotal === 0 ? (
            <View style={styles.emptyPanel}>
              <EmptyState
                icon={Receipt}
                title="还没有购买记录"
                text="开通付费会员可全站畅看与下载，或用签到积分解锁单套图集。"
                actionLabel="去看看会员"
                onAction={() => router.navigate('/membership')}
              />
            </View>
          ) : null}

          {/* 会员订单 */}
          {ordersTotal > 0 ? (
            <View style={{ marginTop: 22 }}>
              <SectionHead
                title="会员订单"
                subtitle={`共 ${ordersTotal} 单 · 第 ${data?.ordersPage ?? ordersPage} / ${data?.ordersTotalPages ?? 1} 页`}
              />
              <View style={styles.list}>
                {orders.map((order) => (
                  <View key={order.id} style={styles.orderCard}>
                    <View style={styles.orderIcon}>
                      <Crown size={18} color={colors.gold} strokeWidth={2} />
                    </View>
                    <View style={styles.orderBody}>
                      <View style={styles.orderTopRow}>
                        <Text style={styles.orderTitle} numberOfLines={1}>
                          {order.planName ?? '付费会员'}
                        </Text>
                        <Text style={styles.orderAmount}>
                          {formatPrice(order.amountCents)}
                        </Text>
                      </View>
                      <Text style={styles.orderMeta} numberOfLines={1}>
                        订单号 {order.orderNo} ·{' '}
                        {order.paidAt ? formatDateTime(order.paidAt) : '—'}
                      </Text>
                      <View style={styles.orderBottomRow}>
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusBadgeText}>
                            {user?.isVip ? '生效中' : '已到期'} · {order.vipDays} 天
                          </Text>
                        </View>
                        <Button
                          label={renewing ? '处理中…' : '续费'}
                          variant="outline"
                          size="sm"
                          loading={renewing}
                          disabled={renewing}
                          onPress={() => {
                            void handleRenew();
                          }}
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </View>
              <Pagination
                page={data?.ordersPage ?? ordersPage}
                totalPages={data?.ordersTotalPages ?? 1}
                onChange={changeOrdersPage}
              />
            </View>
          ) : null}

          {/* 图集解锁 */}
          {unlocksTotal > 0 ? (
            <View style={{ marginTop: 22 }}>
              <SectionHead
                title="图集解锁"
                subtitle={`共 ${unlocksTotal} 条 · 第 ${data?.unlocksPage ?? unlocksPage} / ${data?.unlocksTotalPages ?? 1} 页`}
              />
              <View style={styles.list}>
                {unlocks.map((unlock) => (
                  <View key={unlock.id} style={styles.unlockCard}>
                    <SmartImage
                      uri={unlock.album.coverUrl}
                      style={styles.unlockCover}
                      fallbackLabel="希"
                      recyclingKey={`unlock-${unlock.id}`}
                    />
                    <View style={styles.unlockBody}>
                      <Text style={styles.unlockTitle} numberOfLines={2}>
                        {unlock.album.title}
                      </Text>
                      <Text style={styles.unlockMeta} numberOfLines={1}>
                        {unlock.album.imageCount}P
                        {unlock.album.videoCount > 0
                          ? ` · ${unlock.album.videoCount}V`
                          : ''}{' '}
                        · {unlock.album.packageSize} MB · {unlock.album.author.name}
                      </Text>
                      <Text style={styles.unlockMeta} numberOfLines={1}>
                        消耗 {unlock.pointsCost} 积分 · {formatDateTime(unlock.createdAt)}
                      </Text>
                      <View style={styles.unlockBottomRow}>
                        <View style={styles.unlockedBadge}>
                          <Text style={styles.unlockedText}>已解锁</Text>
                        </View>
                        <Pressable
                          onPress={() => router.push(`/album/${unlock.album.id}`)}
                          accessibilityRole="button"
                          accessibilityLabel={`查看 ${unlock.album.title}`}
                          hitSlop={8}
                          style={({ pressed }) => [styles.viewButton, pressed && { opacity: 0.7 }]}
                        >
                          <Eye size={14} color={colors.brand2} strokeWidth={2} />
                          <Text style={styles.viewText}>查看</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
              <Pagination
                page={data?.unlocksPage ?? unlocksPage}
                totalPages={data?.unlocksTotalPages ?? 1}
                onChange={changeUnlocksPage}
              />
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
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
  overviewRow: {
    flexDirection: 'row',
    gap: 10,
  },
  overviewBox: {
    flex: 1,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 5,
  },
  overviewValue: {
    color: colors.text1,
    fontSize: 18,
    fontWeight: '800',
  },
  overviewLabel: {
    color: colors.text3,
    fontSize: 11,
  },
  list: {
    gap: 12,
  },
  orderCard: {
    flexDirection: 'row',
    gap: 11,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 13,
  },
  orderIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderBody: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderTitle: {
    flex: 1,
    color: colors.text1,
    fontSize: 14,
    fontWeight: '700',
  },
  orderAmount: {
    color: colors.text1,
    fontSize: 15,
    fontWeight: '800',
  },
  orderMeta: {
    color: colors.text3,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  orderBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: 6,
    backgroundColor: colors.successDim,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusBadgeText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  unlockCard: {
    flexDirection: 'row',
    gap: 11,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 11,
  },
  unlockCover: {
    width: 64,
    height: 86,
    borderRadius: 8,
  },
  unlockBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  unlockTitle: {
    color: colors.text1,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  unlockMeta: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 17,
  },
  unlockBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: 4,
  },
  unlockedBadge: {
    borderRadius: 6,
    backgroundColor: colors.successDim,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  unlockedText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingLeft: 6,
  },
  viewText: {
    color: colors.brand2,
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyPanel: {
    marginTop: 18,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
  },
});
