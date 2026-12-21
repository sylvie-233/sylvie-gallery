import { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Sparkles } from 'lucide-react-native';
import type { AlbumCardDto } from '@sylvie/types';

import { AlbumCard } from '@/components/album-card';
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorPanel,
} from '@/components/ui/feedback';
import { PageTitle } from '@/components/ui/screen';
import {
  FEED_INITIAL_COUNT,
  FEED_MAX_COUNT,
  useFeed,
} from '@/hooks/queries';
import { colors, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

/**
 * 瀑布流「个人推荐」：首批铺满 24 张（两页 × 12），滚动接近底部每次追加 12 张，
 * 累计 48 张后提示已到底；跨页按 id 去重。
 */
export default function WaterfallScreen() {
  const router = useRouter();
  const grid = useGridMetrics();
  const feed = useFeed();
  const {
    data,
    error,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = feed;

  const items = useMemo(() => {
    const seen = new Set<number>();
    const merged: AlbumCardDto[] = [];
    for (const pageData of data?.pages ?? []) {
      for (const album of pageData.list) {
        if (!seen.has(album.id)) {
          seen.add(album.id);
          merged.push(album);
        }
      }
    }
    return merged;
  }, [data?.pages]);

  const total = data?.pages[0]?.total ?? 0;
  const pageCount = data?.pages.length ?? 0;

  // 首屏自动补齐到 24 张（pageSize 固定 12 才能保证后端 offset 正确）。
  useEffect(() => {
    if (
      pageCount === 1 &&
      items.length < FEED_INITIAL_COUNT &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, items.length, pageCount]);

  const reachedEnd = Boolean(data) && !hasNextPage && items.length > 0;
  const isEmpty = !isLoading && !error && items.length === 0;

  const header = (
    <View style={styles.header}>
      <PageTitle
        title="瀑布流"
        subtitle={`根据浏览与收藏偏好推荐${data ? ` · 已加载 ${items.length} 套` : ' · 正在加载…'}`}
        right={
          <View style={styles.recommendTag}>
            <Sparkles size={13} color={colors.brand2} strokeWidth={2} />
            <Text style={styles.recommendText}>个人推荐</Text>
          </View>
        }
      />
    </View>
  );

  if (isLoading && !data) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {header}
        <AlbumGridSkeleton count={8} />
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        {header}
        <ErrorPanel
          title="推荐内容加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      </ScrollView>
    );
  }

  if (isEmpty) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        {header}
        <EmptyState
          icon={Sparkles}
          title="暂时没有推荐内容"
          text="去图集页逛逛，收藏几套喜欢的作品吧。"
          actionLabel="去看看图集"
          onAction={() => router.navigate('/albums')}
        />
      </ScrollView>
    );
  }

  return (
    <FlashList
      data={items}
      masonry
      numColumns={2}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item, index }) => (
        <AlbumCard
          album={item}
          width={grid.cardWidth}
          masonry
          index={index}
          style={styles.card}
        />
      )}
      ListHeaderComponent={header}
      ListFooterComponent={
        <View style={styles.footer}>
          {isFetchingNextPage ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={colors.brand} />
              <Text style={styles.footerText}>正在加载更多…</Text>
            </View>
          ) : reachedEnd ? (
            <Text style={styles.footerText}>
              {total > FEED_MAX_COUNT ? '已经到底啦，去图集页发现更多' : '已经到底啦'}
            </Text>
          ) : null}
        </View>
      }
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage && items.length < FEED_MAX_COUNT) {
          void fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.5}
      refreshing={isRefetching}
      onRefresh={() => {
        void refetch();
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 20,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 4,
  },
  recommendTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingBottom: 2,
  },
  recommendText: {
    color: colors.text3,
    fontSize: 12,
  },
  card: {
    marginBottom: spacing.gridGap,
  },
  footer: {
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    color: colors.text3,
    fontSize: 12.5,
  },
});
