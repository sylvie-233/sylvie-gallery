import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import {
  Bell,
  Flag,
  Heart,
  Images,
  Lock,
  Share2,
  Video,
} from 'lucide-react-native';
import type { AlbumImageDto, MembershipPlanDto } from '@sylvie/types';
import { formatCount, formatDate, formatDateTime, formatPrice } from '@sylvie/utils';

import { AlbumComments } from '@/components/album-comments';
import { AlbumVideoCard } from '@/components/album-video';
import { Lightbox } from '@/components/lightbox';
import { ShareSheet } from '@/components/share-sheet';
import { Chip } from '@/components/ui/badges';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState, ErrorPanel, Skeleton } from '@/components/ui/feedback';
import { SectionHead, StackHeader } from '@/components/ui/screen';
import { SmartImage } from '@/components/ui/smart-image';
import { useToggleFavorite, useToggleSubscribe, useUnlockAlbum } from '@/hooks/mutations';
import { useAlbumDetail, usePlans } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { confirm } from '@/stores/confirm';
import { toast } from '@/stores/toast';
import { colors, radius, spacing } from '@/theme';
import {
  downloadAlbumZip,
  formatDownloadProgress,
} from '@/utils/download';
import { errorMessage, firstParam, formatPackageSize } from '@/utils/format';

const FALLBACK_PLAN: MembershipPlanDto = {
  id: 0,
  code: 'monthly',
  name: '付费会员 · 月卡',
  priceCents: 1900,
  durationDays: 30,
  benefits: [],
  status: 1,
};

/** 图集详情：信息卡、预览 / 全量媒体、锁定区、下载、评论与作者其他作品。 */
export default function AlbumDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string }>();
  const rawId = firstParam(params.id);
  const albumId = Number.parseInt(rawId, 10);
  const validId = Number.isInteger(albumId) && albumId > 0 ? albumId : null;

  const detailQuery = useAlbumDetail(validId);
  const plansQuery = usePlans();
  const favorite = useToggleFavorite();
  const subscribe = useToggleSubscribe();
  const unlock = useUnlockAlbum();
  const { user, requireAuth, refreshUser } = useAuth();

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const lastProgressAt = useRef(0);

  const detail = detailQuery.data;
  const error = detailQuery.error;
  const isLoading = detailQuery.isLoading;

  const images = useMemo(
    () => (detail?.images ?? []).filter((item) => item.mediaType === 'image'),
    [detail?.images],
  );
  const imageIndexOf = useMemo(
    () => new Map(images.map((image, index) => [image.id, index])),
    [images],
  );

  const handleUnlock = useCallback(async () => {
    if (!detail || unlock.isPending) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    const latestUser = user ?? (await refreshUser());
    const currentPoints = latestUser?.points ?? 0;
    if (detail.points > currentPoints) {
      toast(
        `解锁积分不足，还需 ${detail.points - currentPoints} 积分，可每日签到或开通会员`,
        'error',
      );
      return;
    }
    const ok = await confirm({
      title: '使用积分解锁图集？',
      text: `将消耗 ${detail.points} 解锁积分（当前 ${currentPoints}，解锁后剩余 ${currentPoints - detail.points}）。\n解锁后可查看完整 ${detail.totalImages} 张图片并支持下载。`,
      okText: `${detail.points} 积分解锁`,
    });
    if (!ok) {
      return;
    }
    try {
      await unlock.mutateAsync(detail.id);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  }, [detail, refreshUser, requireAuth, unlock, user]);

  const handleDownload = useCallback(async () => {
    if (!detail || downloading) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    if (!detail.canDownload) {
      await handleUnlock();
      return;
    }
    setDownloading(true);
    setProgressText('');
    lastProgressAt.current = 0;
    toast('打包下载已开始', 'success');
    try {
      const result = await downloadAlbumZip(detail.id, `${detail.title}.zip`, ({ received, total }) => {
        const now = Date.now();
        if (now - lastProgressAt.current > 150 || (total > 0 && received >= total)) {
          lastProgressAt.current = now;
          setProgressText(formatDownloadProgress(received, total));
        }
      });
      toast(`已保存到「下载」：${result.fileName}`, 'success');
      void refreshUser();
    } catch (err) {
      toast(errorMessage(err, '下载失败'), 'error');
    } finally {
      setDownloading(false);
      setProgressText('');
    }
  }, [detail, downloading, handleUnlock, refreshUser, requireAuth]);

  const handleFavorite = useCallback(async () => {
    if (!detail || favorite.isPending) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    try {
      await favorite.mutateAsync(detail.id);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  }, [detail, favorite, requireAuth]);

  const handleSubscribe = useCallback(async () => {
    if (!detail || subscribe.isPending) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    try {
      await subscribe.mutateAsync(detail.author.id);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  }, [detail, requireAuth, subscribe]);

  if (!validId) {
    return (
      <View style={styles.root}>
        <StackHeader title="图集详情" />
        <View style={styles.stateWrap}>
          <EmptyState
            icon={Lock}
            title="图集不存在或已下架"
            text="可能已被管理员下架，去看看其他作品吧。"
            actionLabel="返回图集列表"
            onAction={() => router.navigate('/albums')}
          />
        </View>
      </View>
    );
  }

  if (isLoading && !detail) {
    return (
      <View style={styles.root}>
        <StackHeader title="图集详情" />
        <ScrollView contentContainerStyle={styles.content}>
          <Skeleton height={300} radius={16} />
          <Skeleton height={420} radius={12} style={{ marginTop: 16 }} />
          <Skeleton height={420} radius={12} style={{ marginTop: 14 }} />
        </ScrollView>
      </View>
    );
  }

  if ((error && !detail) || !detail) {
    return (
      <View style={styles.root}>
        <StackHeader title="图集详情" />
        <View style={styles.stateWrap}>
          <ErrorPanel
            title="图集不存在或已下架"
            message={errorMessage(error, '可能已被管理员下架，去看看其他作品吧。')}
            onRetry={() => {
              void detailQuery.refetch();
            }}
          />
          <View style={{ marginTop: 14 }}>
            <Button
              label="返回图集列表"
              variant="outline"
              size="md"
              onPress={() => router.navigate('/albums')}
            />
          </View>
        </View>
      </View>
    );
  }

  const plan = plansQuery.data?.[0] ?? FALLBACK_PLAN;
  const favorited = detail.favorited;
  const favoritePending = favorite.isPending;
  const sideBySide = screenWidth >= 420;

  let primaryLabel = '下载全部';
  if (downloading) {
    primaryLabel = progressText ? `正在打包 ${progressText}` : '正在打包…';
  } else if (!user) {
    primaryLabel = '登录解锁';
  } else if (detail.locked) {
    primaryLabel = detail.points > 0 ? `${detail.points} 积分解锁` : '立即开通会员';
  }

  const handlePrimary = () => {
    if (downloading) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    if (detail.locked) {
      if (detail.points <= 0) {
        router.navigate('/membership');
        return;
      }
      void handleUnlock();
      return;
    }
    void handleDownload();
  };

  const goTag = (tagName: string) => {
    router.navigate({
      pathname: '/albums',
      params: { sort: 'new', page: '1', tag: tagName, keyword: '' },
    });
  };

  const renderMedia = ({ item }: ListRenderItemInfo<AlbumImageDto>) => {
    if (item.mediaType === 'video') {
      return <AlbumVideoCard video={item} />;
    }
    const imageIndex = imageIndexOf.get(item.id) ?? 0;
    const aspectRatio = item.width && item.height ? item.width / item.height : 3 / 4;
    return (
      <Pressable
        onPress={() => setLightboxIndex(imageIndex)}
        accessibilityRole="button"
        accessibilityLabel={`查看第 ${imageIndex + 1} 张图片`}
        style={({ pressed }) => [styles.mediaCard, pressed && { opacity: 0.94 }]}
      >
        <SmartImage
          uri={item.url}
          style={[styles.mediaImage, { aspectRatio }]}
          fallbackLabel="希"
          recyclingKey={`album-media-${detail.id}-${item.id}`}
          accessibilityLabel={`${detail.title} 第 ${imageIndex + 1} 张`}
        />
        <View style={styles.mediaCounter} pointerEvents="none">
          <Text style={styles.mediaCounterText}>
            {imageIndex + 1} / {detail.totalImages}
          </Text>
        </View>
        {detail.watermark ? (
          <View style={styles.watermarkBadge} pointerEvents="none">
            <Text style={styles.watermarkText}>预览 · 水印</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const header = (
    <View>
      {/* 面包屑 */}
      <View style={styles.breadcrumb}>
        <Text
          style={styles.crumb}
          onPress={() => router.navigate('/')}
          accessibilityRole="link"
        >
          首页
        </Text>
        <Text style={styles.crumbSep}>›</Text>
        <Text
          style={styles.crumb}
          onPress={() => router.navigate('/albums')}
          accessibilityRole="link"
        >
          图集
        </Text>
        <Text style={styles.crumbSep}>›</Text>
        <Text
          style={styles.crumb}
          onPress={() => router.push(`/author/${detail.author.id}`)}
          accessibilityRole="link"
          numberOfLines={1}
        >
          {detail.author.name}
        </Text>
        <Text style={styles.crumbSep}>›</Text>
        <Text style={styles.crumbActive} numberOfLines={1}>
          {detail.title}
        </Text>
      </View>

      {/* 信息卡 */}
      <View style={styles.infoCard}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{detail.title}</Text>
          <View style={styles.titleActions}>
            <Pressable
              onPress={() => {
                void handleFavorite();
              }}
              disabled={favoritePending}
              accessibilityRole="button"
              accessibilityLabel={favorited ? '取消收藏' : '收藏'}
              accessibilityState={{ selected: favorited }}
              style={({ pressed }) => [
                styles.favPill,
                favorited && styles.favPillActive,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Heart
                size={14}
                color={favorited ? colors.brand2 : colors.text1}
                fill={favorited ? colors.brand2 : 'none'}
                strokeWidth={2}
              />
              <Text style={[styles.favPillText, favorited && { color: colors.brand2 }]}>
                {favorited ? '已收藏' : '收藏'}
              </Text>
            </Pressable>
            <IconButton
              icon={Share2}
              size={36}
              iconSize={15}
              onPress={() => setShareOpen(true)}
              accessibilityLabel="分享"
            />
          </View>
        </View>

        <Text style={styles.metaLine}>
          {formatDateTime(detail.publishedAt)} · {formatCount(detail.viewCount)} 次浏览
        </Text>

        <Text style={styles.statusLine}>
          {detail.canDownload
            ? `已解锁，可在线查看全部；原图/视频压缩包 ${detail.packageSize} MB，可打包下载`
            : user
              ? `可预览 3 张，解锁后在线看全部；原图/视频压缩包 ${detail.packageSize} MB，解锁后下载`
              : `登录可预览 3 张，解锁后在线看全部；原图/视频压缩包 ${detail.packageSize} MB，解锁后下载`}
        </Text>

        {detail.description ? (
          <Text style={styles.description}>{detail.description}</Text>
        ) : null}

        <View style={styles.chips}>
          <Chip
            label={detail.author.name}
            tone="gray"
            icon={<Flag size={12} color={colors.brand2} strokeWidth={2} />}
            onPress={() => router.push(`/author/${detail.author.id}`)}
            accessibilityLabel={`作者 ${detail.author.name}`}
          />
          <Chip
            label={detail.author.subscribed ? '已订阅' : '订阅'}
            tone={detail.author.subscribed ? 'gray' : 'amber'}
            icon={
              <Bell
                size={12}
                color={detail.author.subscribed ? colors.text2 : colors.amberText}
                strokeWidth={2}
              />
            }
            onPress={() => {
              void handleSubscribe();
            }}
            accessibilityLabel={detail.author.subscribed ? '取消订阅作者' : '订阅作者'}
          />
          <Chip
            label={`${detail.imageCount}P`}
            tone="gray"
            icon={<Images size={12} color={colors.text2} strokeWidth={2} />}
          />
          {detail.videoCount > 0 ? (
            <Chip
              label={`${detail.videoCount}V`}
              tone="gray"
              icon={<Video size={12} color={colors.text2} strokeWidth={2} />}
            />
          ) : null}
          {detail.tags.map((tag) => (
            <Chip
              key={tag.id}
              label={`#${tag.name}`}
              tone="gray"
              onPress={() => goTag(tag.name)}
              accessibilityLabel={`标签 ${tag.name}`}
            />
          ))}
        </View>

        <View style={styles.statsGrid}>
          <StatCell label="图片" value={`${detail.imageCount}P`} />
          <StatCell label="视频" value={detail.videoCount > 0 ? `${detail.videoCount}V` : '—'} />
          <StatCell label="解锁积分" value={detail.points > 0 ? String(detail.points) : '会员'} highlight={detail.points > 0} />
          <StatCell label="压缩包" value={formatPackageSize(detail.packageSize)} />
        </View>
      </View>
    </View>
  );

  const footer = (
    <View>
      {/* 锁定区 / 已解锁下载条 */}
      {detail.locked ? (
        <View style={styles.lockSection}>
          <View style={styles.lockIcon}>
            <Lock size={21} color={colors.brand2} strokeWidth={2} />
          </View>
          <Text style={styles.lockTitle}>还有 {detail.lockedCount} 张图片未解锁</Text>
          <View style={[styles.lockCards, sideBySide && styles.lockCardsRow]}>
            <View style={styles.lockCard}>
              <Text style={styles.lockCardTitle}>
                {user
                  ? detail.points > 0
                    ? `${detail.points} 积分看这一套`
                    : '仅限付费会员'
                  : '免费注册'}
              </Text>
              <Text style={styles.lockCardDesc}>
                {!user
                  ? `登录后用 ${detail.points} 积分解锁完整 ${detail.totalImages} 张图集`
                  : detail.points > 0
                    ? `解锁后可查看完整 ${detail.totalImages} 张图片并支持下载`
                    : '该图集未开放积分解锁，开通付费会员即可畅看并下载原图与视频。'}
              </Text>
              {!user ? (
                <Button
                  label="登录 / 注册"
                  variant="brandOutline"
                  size="md"
                  fullWidth
                  onPress={() => router.push('/register')}
                  style={{ marginTop: 'auto' }}
                />
              ) : detail.points > 0 ? (
                <Button
                  label={unlock.isPending ? '解锁中…' : `${detail.points} 积分解锁`}
                  variant="brandOutline"
                  size="md"
                  fullWidth
                  loading={unlock.isPending}
                  disabled={unlock.isPending}
                  onPress={() => {
                    void handleUnlock();
                  }}
                  style={{ marginTop: 'auto' }}
                />
              ) : (
                <Button
                  label="立即开通会员"
                  variant="brandOutline"
                  size="md"
                  fullWidth
                  onPress={() => router.navigate('/membership')}
                  style={{ marginTop: 'auto' }}
                />
              )}
            </View>

            <View style={[styles.lockCard, styles.lockCardPaid]}>
              <Text style={styles.lockCardTitle}>付费会员</Text>
              <View style={styles.paidPriceRow}>
                <Text style={styles.paidPrice}>{formatPrice(plan.priceCents)}</Text>
                <Text style={styles.paidPeriod}>/ {plan.durationDays} 天</Text>
              </View>
              <Text style={styles.lockCardDesc}>全站图集无限畅看，整包下载原图与视频</Text>
              <Button
                label="立即开通"
                size="md"
                fullWidth
                onPress={() => router.navigate('/membership')}
                style={{ marginTop: 'auto' }}
              />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.unlockedBar}>
          <Text style={styles.unlockedText}>
            已解锁全部 {detail.totalImages} 张内容 · 打包下载（{detail.packageSize} MB）
          </Text>
          <Pressable
            onPress={() => {
              void handleDownload();
            }}
            disabled={downloading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="下载图集压缩包"
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.unlockedAction}>{downloading ? '正在打包…' : '下载'}</Text>
          </Pressable>
        </View>
      )}

      {/* 评论区 */}
      <AlbumComments
        albumId={detail.id}
        comments={detail.comments}
        commentTotal={detail.commentTotal}
      />

      {/* TA 的其他作品 */}
      {detail.otherWorks.length > 0 ? (
        <View style={styles.otherWorks}>
          <SectionHead
            title="TA 的其他作品"
            linkLabel="查看更多"
            onLink={() => router.push(`/author/${detail.author.id}`)}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.otherWorksRow}
          >
            {detail.otherWorks.map((work) => (
              <Pressable
                key={work.id}
                onPress={() => router.push(`/album/${work.id}`)}
                accessibilityRole="button"
                accessibilityLabel={work.title}
                style={({ pressed }) => [styles.otherWorkCard, pressed && { opacity: 0.85 }]}
              >
                <SmartImage
                  uri={work.coverUrl}
                  style={styles.otherWorkCover}
                  fallbackLabel="希"
                  recyclingKey={`other-work-${work.id}`}
                />
                <Text style={styles.otherWorkTitle} numberOfLines={2}>
                  {work.title}
                </Text>
                <Text style={styles.otherWorkMeta} numberOfLines={1}>
                  {work.imageCount}P{work.videoCount > 0 ? ` · ${work.videoCount}V` : ''} ·{' '}
                  {formatDate(work.publishedAt)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* 继续浏览 */}
      <View style={styles.continueSection}>
        <Text style={styles.continueTitle}>继续浏览</Text>
        <View style={styles.chips}>
          <Chip
            label={detail.author.name}
            tone="gray"
            icon={<Flag size={12} color={colors.brand2} strokeWidth={2} />}
            onPress={() => router.push(`/author/${detail.author.id}`)}
          />
          {detail.tags.map((tag) => (
            <Chip key={tag.id} label={`#${tag.name}`} tone="gray" onPress={() => goTag(tag.name)} />
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <StackHeader
        title="图集详情"
        right={
          <IconButton
            icon={Share2}
            size={34}
            iconSize={15}
            onPress={() => setShareOpen(true)}
            accessibilityLabel="分享"
          />
        }
      />

      <FlashList
        data={detail.images}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderMedia}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshing={detailQuery.isRefetching}
        onRefresh={() => {
          void detailQuery.refetch();
        }}
        extraData={`${detail.id}-${favorited}-${detail.author.subscribed}-${detail.locked}`}
      />

      {/* 底部固定操作条 */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        <Button
          label={primaryLabel}
          size="lg"
          loading={downloading}
          disabled={downloading}
          onPress={handlePrimary}
          style={{ flex: 1 }}
        />
        <IconButton
          icon={Heart}
          size={46}
          iconSize={19}
          active={favorited}
          filled={favorited}
          onPress={() => {
            void handleFavorite();
          }}
          accessibilityLabel={favorited ? '取消收藏' : '收藏'}
        />
        <IconButton
          icon={Share2}
          size={46}
          iconSize={18}
          onPress={() => setShareOpen(true)}
          accessibilityLabel="分享"
        />
      </View>

      <Lightbox
        visible={lightboxIndex !== null}
        images={images}
        initialIndex={lightboxIndex ?? 0}
        onClose={() => setLightboxIndex(null)}
        albumId={detail.id}
      />

      <ShareSheet
        visible={shareOpen}
        title={detail.title}
        url={Linking.createURL(`/album/${detail.id}`)}
        onClose={() => setShareOpen(false)}
      />
    </View>
  );
}

function StatCell({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={styles.statCell}>
      <Text style={[styles.statValue, highlight && { color: colors.brand2 }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  stateWrap: {
    flex: 1,
    paddingHorizontal: spacing.pageX,
    paddingTop: 24,
    alignItems: 'stretch',
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 12,
    paddingBottom: 24,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  crumb: {
    color: colors.text3,
    fontSize: 12,
  },
  crumbSep: {
    color: colors.text3,
    fontSize: 12,
  },
  crumbActive: {
    color: colors.text2,
    fontSize: 12,
    flexShrink: 1,
    maxWidth: '45%',
  },
  infoCard: {
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.detailCard,
    padding: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: {
    flex: 1,
    color: colors.brand,
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 31,
    letterSpacing: -0.4,
  },
  titleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  favPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  favPillActive: {
    borderColor: 'rgba(255,45,85,0.42)',
    backgroundColor: colors.brandDim,
  },
  favPillText: {
    color: colors.text1,
    fontSize: 12,
    fontWeight: '600',
  },
  metaLine: {
    color: colors.text3,
    fontSize: 12,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  statusLine: {
    color: colors.text2,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 12,
  },
  description: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 20,
    marginTop: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
    overflow: 'hidden',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 3,
  },
  statValue: {
    color: colors.text1,
    fontSize: 14.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    color: colors.text3,
    fontSize: 10.5,
  },
  mediaCard: {
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.mediaBg,
    overflow: 'hidden',
    marginBottom: 14,
  },
  mediaImage: {
    width: '100%',
  },
  mediaCounter: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  mediaCounterText: {
    color: colors.text1,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  watermarkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(255,45,85,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  watermarkText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  lockSection: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  lockIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.brandDim,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockTitle: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 14,
  },
  lockCards: {
    flexDirection: 'column',
    gap: 12,
    alignSelf: 'stretch',
  },
  lockCardsRow: {
    flexDirection: 'row',
  },
  lockCard: {
    flex: 1,
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceDeep,
    padding: 16,
    gap: 8,
    minHeight: 168,
  },
  lockCardPaid: {
    borderColor: 'rgba(255,45,85,0.6)',
    backgroundColor: colors.surface1,
  },
  lockCardTitle: {
    color: colors.text1,
    fontSize: 14.5,
    fontWeight: '800',
  },
  lockCardDesc: {
    color: colors.text3,
    fontSize: 12,
    lineHeight: 19,
    flexGrow: 0,
  },
  paidPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  paidPrice: {
    color: colors.text1,
    fontSize: 24,
    fontWeight: '800',
  },
  paidPeriod: {
    color: colors.text3,
    fontSize: 12,
  },
  unlockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  unlockedText: {
    flex: 1,
    color: colors.text2,
    fontSize: 12.5,
    lineHeight: 19,
  },
  unlockedAction: {
    color: colors.brand2,
    fontSize: 13,
    fontWeight: '700',
  },
  otherWorks: {
    marginTop: 28,
  },
  otherWorksRow: {
    gap: 12,
    paddingRight: 4,
  },
  otherWorkCard: {
    width: 150,
    gap: 6,
  },
  otherWorkCover: {
    width: 150,
    height: 200,
    borderRadius: 10,
  },
  otherWorkTitle: {
    color: '#ff7d90',
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  otherWorkMeta: {
    color: colors.text3,
    fontSize: 11,
  },
  continueSection: {
    marginTop: 26,
  },
  continueTitle: {
    color: colors.text2,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: 'rgba(11,11,14,0.97)',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
