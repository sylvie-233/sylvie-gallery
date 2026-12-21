import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Check,
  Crown,
  Sparkles,
  UserCheck,
} from 'lucide-react-native';
import type { MembershipPlanDto } from '@sylvie/types';
import { formatDate, formatPrice } from '@sylvie/utils';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { useAuth } from '@/hooks/use-auth';
import { usePurchaseVip } from '@/hooks/use-purchase-vip';
import { usePlans } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme';

const FALLBACK_PLAN: MembershipPlanDto = {
  id: 0,
  code: 'monthly',
  name: '付费会员 · 月卡',
  priceCents: 1900,
  durationDays: 30,
  benefits: ['全站图集在线畅看', '不限量打包下载无水印原图', '新图提前 3 天看', '专属客服'],
  status: 1,
};

const MEMBER_BENEFITS = [
  '每套图集可预览前 3 张',
  '收藏 / 关注作者 / 参与评论',
  '每日签到领取解锁积分',
  '积分解锁单套图集后永久查看',
  '订阅作者更新提醒',
];

/** 会员中心：注册会员与付费会员双卡，开通 / 续费走支付宝（本地为模拟支付）。 */
export default function MembershipScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const plansQuery = usePlans();
  const purchase = usePurchaseVip();
  const [pending, setPending] = useState(false);

  const plan = plansQuery.data?.[0] ?? FALLBACK_PLAN;
  const benefits = plan.benefits.length > 0 ? plan.benefits : FALLBACK_PLAN.benefits;
  const isVip = Boolean(user?.isVip);

  const handlePaidAction = async () => {
    if (pending) {
      return;
    }
    if (!user) {
      router.push('/login');
      return;
    }
    setPending(true);
    try {
      const ok = await purchase(plan);
      if (ok) {
        await plansQuery.refetch();
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={plansQuery.isRefetching}
          onRefresh={() => {
            void plansQuery.refetch();
          }}
          tintColor={colors.brand}
          colors={[colors.brand]}
          progressBackgroundColor={colors.surface1}
        />
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroPill}>
          <Sparkles size={12} color={colors.brand2} strokeWidth={2} />
          <Text style={styles.heroPillText}>会员中心</Text>
        </View>
        <Text style={styles.heroTitle}>选择适合你的会员方式</Text>
        <Text style={styles.heroSubtitle}>
          注册会员可免费预览与积分解锁，付费会员全站畅看并可打包下载原图与视频。会员均不提供上传或发布入口。
        </Text>
      </View>

      {plansQuery.isLoading && !plansQuery.data ? (
        <View style={{ gap: 16 }}>
          <Skeleton height={300} radius={18} />
          <Skeleton height={380} radius={18} />
        </View>
      ) : (
        <>
          {/* 注册会员 */}
          <View style={styles.card}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowIcon}>
                <UserCheck size={14} color={colors.text2} strokeWidth={2} />
              </View>
              <Text style={styles.eyebrow}>注册会员</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.freePrice}>免费</Text>
              <Text style={styles.priceSuffix}>邮箱注册即得</Text>
            </View>
            <Text style={styles.cardDesc}>先预览，再用积分收藏你喜欢的每一套。</Text>

            <View style={styles.benefits}>
              {MEMBER_BENEFITS.map((benefit) => (
                <View key={benefit} style={styles.benefitRow}>
                  <Check size={15} color={colors.text2} strokeWidth={2.2} />
                  <Text style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}
            </View>

            <Button
              label={
                user
                  ? isVip
                    ? '付费会员已包含注册会员权益'
                    : '当前账号已注册'
                  : '免费注册'
              }
              variant={user ? 'outline' : 'primary'}
              size="lg"
              fullWidth
              disabled={Boolean(user)}
              onPress={() => router.push('/register')}
              style={{ marginTop: 20 }}
            />
          </View>

          {/* 付费会员 */}
          <View style={[styles.card, styles.paidCard]}>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,45,85,0.18)', 'rgba(20,20,23,0)']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.paidGlow}
            />
            <View style={styles.eyebrowRow}>
              <View style={[styles.eyebrowIcon, styles.paidIcon]}>
                <Crown size={14} color={colors.brand2} strokeWidth={2} />
              </View>
              <Text style={[styles.eyebrow, { color: colors.brand2 }]}>付费会员</Text>
              {isVip ? (
                <View style={styles.activeBadge}>
                  <Crown size={11} color={colors.gold} fill={colors.gold} strokeWidth={1.6} />
                  <Text style={styles.activeBadgeText}>生效中</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.paidPrice}>{formatPrice(plan.priceCents)}</Text>
              <Text style={styles.priceSuffix}>/ {plan.durationDays} 天</Text>
            </View>
            <Text style={styles.cardDesc}>按月计费，续费在剩余有效期上叠加，不清零。</Text>

            <View style={styles.benefits}>
              {benefits.map((benefit) => (
                <View key={benefit} style={styles.benefitRow}>
                  <Check size={15} color={colors.brand2} strokeWidth={2.4} />
                  <Text style={[styles.benefitText, { color: colors.text1 }]}>{benefit}</Text>
                </View>
              ))}
            </View>

            {isVip && user?.vipExpireAt ? (
              <View style={styles.expireRow}>
                <Crown size={13} color={colors.gold} strokeWidth={2} />
                <Text style={styles.expireText}>当前有效期至 {formatDate(user.vipExpireAt)}</Text>
              </View>
            ) : null}

            <Button
              label={pending ? '正在处理…' : isVip ? `续费 ${plan.durationDays} 天` : '立即开通（支付宝）'}
              size="lg"
              fullWidth
              loading={pending}
              onPress={() => {
                void handlePaidAction();
              }}
              icon={<Crown size={16} color={colors.white} strokeWidth={2} />}
              style={{ marginTop: 18 }}
            />
            <Text style={styles.finePrint}>仅支持支付宝 · 虚拟内容不支持退款（后台可人工处理）</Text>
          </View>
        </>
      )}

      <View style={styles.notes}>
        <Text style={styles.note}>
          付费会员全站图集在线畅看，可打包下载无水印原图；积分解锁的图集也可重复下载。
        </Text>
        <Text style={styles.note}>
          所有图集仅由管理员统一发布与审核，注册会员与付费会员均无上传 / 发布权限。
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 16,
  },
  hero: {
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 2,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.35)',
    backgroundColor: colors.brandDim,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroPillText: {
    color: colors.brand2,
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: colors.text1,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 33,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    color: colors.text2,
    fontSize: 13,
    lineHeight: 21,
  },
  card: {
    borderRadius: radius.plan,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 20,
    overflow: 'hidden',
  },
  paidCard: {
    borderColor: 'rgba(255,45,85,0.42)',
  },
  paidGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 190,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface3,
  },
  paidIcon: {
    backgroundColor: colors.brandDim,
  },
  eyebrow: {
    color: colors.text2,
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    borderRadius: radius.pill,
    backgroundColor: colors.goldDim,
    borderWidth: 1,
    borderColor: 'rgba(255,215,119,0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  activeBadgeText: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 14,
  },
  freePrice: {
    color: colors.text1,
    fontSize: 30,
    fontWeight: '800',
  },
  paidPrice: {
    color: colors.text1,
    fontSize: 34,
    fontWeight: '800',
  },
  priceSuffix: {
    color: colors.text3,
    fontSize: 13,
  },
  cardDesc: {
    color: colors.text2,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 6,
  },
  benefits: {
    marginTop: 16,
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  benefitText: {
    color: colors.text2,
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  expireRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
  },
  expireText: {
    color: colors.gold,
    fontSize: 12.5,
    fontWeight: '600',
  },
  finePrint: {
    color: colors.text3,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 17,
  },
  notes: {
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 2,
  },
  note: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 19,
  },
});
