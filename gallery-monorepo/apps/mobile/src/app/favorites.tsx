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
import { Heart } from 'lucide-react-native';

import { AlbumCard } from '@/components/album-card';
import { AuthGate } from '@/components/auth-gate';
import { AlbumGridSkeleton, EmptyState, ErrorPanel } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { StackHeader } from '@/components/ui/screen';
import { useFavorites } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

/** 我的收藏：每页 12 套，可在卡片上直接取消收藏。 */
export default function FavoritesScreen() {
  return (
    <View style={styles.root}>
      <StackHeader title="我的收藏" />
      <AuthGate>
        <FavoritesContent />
      </AuthGate>
    </View>
  );
}

function FavoritesContent() {
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const grid = useGridMetrics();
  const [page, setPage] = useState(1);
  const { data, error, isLoading, refetch, isRefetching } = useFavorites(page, 12);

  const list = data?.list ?? [];

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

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
      <View style={styles.subHeader}>
        <Text style={styles.subtitle}>
          {data ? `共 ${data.total} 套 · 第 ${data.page} / ${data.totalPages} 页` : '加载中…'}
        </Text>
        <Pressable
          onPress={() => router.navigate('/albums')}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.link}>去发现更多 ›</Text>
        </Pressable>
      </View>

      {isLoading && !data ? (
        <AlbumGridSkeleton count={8} />
      ) : error && !data ? (
        <ErrorPanel
          title="收藏列表加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : list.length === 0 ? (
        <View style={styles.emptyPanel}>
          <EmptyState
            icon={Heart}
            title="还没有收藏任何图集"
            text="在图集卡片右下角点击星标即可收藏。"
            actionLabel="去逛图集"
            onAction={() => router.navigate('/albums')}
          />
        </View>
      ) : (
        <>
          <View style={styles.grid}>
            {list.map((album, index) => (
              <AlbumCard key={album.id} album={album} width={grid.cardWidth} index={index} />
            ))}
          </View>
          <Pagination page={data?.page ?? page} totalPages={data?.totalPages ?? 1} onChange={changePage} />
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
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  subtitle: {
    color: colors.text3,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  link: {
    color: colors.text2,
    fontSize: 12.5,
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
});
