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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, ChevronLeft, Images } from 'lucide-react-native';
import { formatDate } from '@sylvie/utils';

import { AlbumCard } from '@/components/album-card';
import { AuthorAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorPanel,
  Skeleton,
} from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { SectionHead, StackHeader } from '@/components/ui/screen';
import { useToggleSubscribe } from '@/hooks/mutations';
import { useAuthorDetail } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { colors, radius, spacing } from '@/theme';
import { errorMessage, firstParam } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

/** 作者主页：介绍卡（订阅、简介折叠）+ 相关图集分页。 */
export default function AuthorDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const rawId = firstParam(params.id);
  const authorId = Number.parseInt(rawId, 10);
  const validId = Number.isInteger(authorId) && authorId > 0 ? authorId : null;

  const scrollRef = useRef<ScrollViewInstance>(null);
  const grid = useGridMetrics();
  const [page, setPage] = useState(1);
  const [bioExpanded, setBioExpanded] = useState(false);

  const { data, error, isLoading, refetch, isRefetching } = useAuthorDetail(validId, page);
  const subscribe = useToggleSubscribe();
  const { requireAuth } = useAuth();

  const author = data?.author;
  const albums = data?.albums ?? [];
  const bio = author?.bio?.trim() ?? '';
  const longBio = bio.length > 90;

  const handleSubscribe = async () => {
    if (!author || subscribe.isPending) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    try {
      await subscribe.mutateAsync(author.id);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  if (isLoading && !data) {
    return (
      <View style={styles.root}>
        <StackHeader title="作者主页" />
        <ScrollView contentContainerStyle={styles.content}>
          <Skeleton height={180} radius={16} />
          <View style={{ height: 24 }} />
          <AlbumGridSkeleton count={6} />
        </ScrollView>
      </View>
    );
  }

  if ((error && !data) || !author) {
    return (
      <View style={styles.root}>
        <StackHeader title="作者主页" />
        <ScrollView contentContainerStyle={styles.content}>
          <ErrorPanel
            title="作者信息加载失败"
            message={errorMessage(error, '作者可能已隐藏或不存在')}
            onRetry={() => {
              void refetch();
            }}
          />
        </ScrollView>
      </View>
    );
  }

  const pending = subscribe.isPending;

  return (
    <View style={styles.root}>
      <StackHeader title={author.name} />
      <ScrollView
        ref={scrollRef}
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
            onPress={() => router.push('/authors')}
            accessibilityRole="link"
          >
            个人写真
          </Text>
          <Text style={styles.crumbSep}>›</Text>
          <Text style={styles.crumbActive} numberOfLines={1}>
            {author.name}
          </Text>
        </View>

        {/* 介绍卡 */}
        <View style={styles.introCard}>
          <View style={styles.introTop}>
            <AuthorAvatar author={author} size={92} square />
            <View style={styles.introInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1}>
                  {author.name}
                </Text>
                <Button
                  label={author.subscribed ? '已订阅' : '订阅'}
                  variant="outline"
                  size="sm"
                  loading={pending}
                  disabled={pending}
                  icon={
                    <Bell
                      size={13}
                      color={author.subscribed ? colors.text2 : colors.amberText}
                      strokeWidth={2}
                    />
                  }
                  onPress={() => {
                    void handleSubscribe();
                  }}
                  style={author.subscribed ? styles.subscribeButtonSubscribed : styles.subscribeButton}
                  textStyle={{ color: author.subscribed ? colors.text2 : colors.amberText }}
                />
              </View>
              <Text style={styles.metaLine}>
                收录 {author.albumCount} 套 · 当前可下载 {author.albumCount} 套
              </Text>
              <Text style={styles.metaLine}>最近更新 {formatDate(author.lastUpdateAt)}</Text>
              {author.alias ? (
                <Text style={styles.metaLine} numberOfLines={1}>
                  别名：{author.alias}
                </Text>
              ) : null}
            </View>
          </View>

          <Text style={styles.introSentence}>
            其中 {author.albumCount} 套提供原图/视频压缩包；积分解锁后可在线查看全部并下载，付费会员全站畅看。
          </Text>

          {bio ? (
            <View style={styles.bioBlock}>
              <Text style={styles.bioText} numberOfLines={bioExpanded ? undefined : 3}>
                {bio}
              </Text>
              {longBio ? (
                <Pressable
                  onPress={() => setBioExpanded((value) => !value)}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.bioToggle}>{bioExpanded ? '收起' : '展开更多'}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {author.styleTags.length > 0 ? (
            <View style={styles.styleTags}>
              {author.styleTags.map((tag) => (
                <View key={tag} style={styles.styleTag}>
                  <Text style={styles.styleTagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* 相关图集 */}
        <SectionHead
          title="相关图集"
          red
          subtitle={`共 ${data?.albumTotal ?? 0} 套`}
          linkLabel="返回作者列表"
          onLink={() => router.push('/authors')}
          style={{ marginTop: 24 }}
        />

        {albums.length > 0 ? (
          <>
            <View style={styles.grid}>
              {albums.map((album, index) => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  width={grid.cardWidth}
                  index={index}
                />
              ))}
            </View>
            <Pagination
              page={data?.albumPage ?? page}
              totalPages={data?.albumTotalPages ?? 1}
              onChange={changePage}
            />
          </>
        ) : (
          <View style={styles.emptyPanel}>
            <EmptyState
              icon={Images}
              title="该作者暂时没有公开图集"
              text="稍后再来看看吧。"
              actionLabel="返回作者列表"
              onAction={() => router.push('/authors')}
            />
          </View>
        )}

        <Pressable
          onPress={() => router.push('/authors')}
          accessibilityRole="button"
          style={styles.backLink}
        >
          <ChevronLeft size={14} color={colors.text3} strokeWidth={2.2} />
          <Text style={styles.backLinkText}>返回作者列表</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 14,
    paddingBottom: 40,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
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
  },
  introCard: {
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.detailCard,
    padding: 18,
  },
  introTop: {
    flexDirection: 'row',
    gap: 14,
  },
  introInfo: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    color: colors.brand2,
    fontSize: 21,
    fontWeight: '800',
    flexShrink: 1,
  },
  subscribeButton: {
    height: 32,
    paddingHorizontal: 11,
    borderColor: colors.amberBorder,
    backgroundColor: colors.amberDim,
  },
  subscribeButtonSubscribed: {
    height: 32,
    paddingHorizontal: 11,
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  metaLine: {
    color: colors.text2,
    fontSize: 12,
    lineHeight: 18,
  },
  introSentence: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 20,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bioBlock: {
    marginTop: 10,
    gap: 6,
  },
  bioText: {
    color: colors.textSoft,
    fontSize: 13,
    lineHeight: 21,
  },
  bioToggle: {
    color: colors.brand2,
    fontSize: 12.5,
    fontWeight: '600',
  },
  styleTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  styleTag: {
    borderRadius: 7,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  styleTagText: {
    color: colors.text2,
    fontSize: 11.5,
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
  backLink: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 8,
  },
  backLinkText: {
    color: colors.text3,
    fontSize: 12.5,
  },
});

