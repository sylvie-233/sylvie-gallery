import { useCallback, useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { FilterX } from 'lucide-react-native';
import { SORT_LABELS, type AlbumCardDto } from '@sylvie/types';

import { AlbumCard } from '@/components/album-card';
import { Chip } from '@/components/ui/badges';
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorPanel,
} from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { PageTitle } from '@/components/ui/screen';
import { useAlbumList } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme';
import { chunkRows, errorMessage, firstParam } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

const SORTS = ['new', 'hot', 'fav'] as const;

interface Row {
  key: string;
  items: AlbumCardDto[];
  startIndex: number;
}

/** 图集列表：排序 + 标签 / 关键词筛选 + 页码分页（每页 24 套），筛选条件写入路由参数。 */
export default function AlbumsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    sort?: string;
    page?: string;
    tag?: string;
    keyword?: string;
  }>();
  const grid = useGridMetrics();
  const listRef = useRef<FlashListRef<Row>>(null);

  const rawSort = firstParam(params.sort);
  const sort = rawSort === 'hot' || rawSort === 'fav' ? rawSort : 'new';
  const rawPage = Number.parseInt(firstParam(params.page) || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const tag = firstParam(params.tag).trim();
  const keyword = firstParam(params.keyword).trim();

  const query = useAlbumList({ page, sort, tag, keyword });
  const { data, error, isLoading, refetch, isRefetching } = query;

  const rows: Row[] = useMemo(() => {
    const list = data?.list ?? [];
    return chunkRows(list, grid.columns).map((items, rowIndex) => ({
      key: `${page}-${rowIndex}-${items.map((item) => item.id).join('-')}`,
      items,
      startIndex: rowIndex * grid.columns,
    }));
  }, [data?.list, grid.columns, page]);

  const setParams = useCallback(
    (patch: Record<string, string>) => {
      router.setParams(patch as never);
    },
    [router],
  );

  const changeSort = (next: (typeof SORTS)[number]) => {
    if (next === sort) {
      return;
    }
    setParams({ sort: next, page: '1' });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const changePage = (next: number) => {
    setParams({ page: String(next) });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const header = (
    <View style={styles.header}>
      <PageTitle title="图集" subtitle="按标签与关键词筛选 · 每页 24 套图集" />

      <View style={styles.toolbar}>
        <View style={styles.segment}>
          {SORTS.map((option) => {
            const active = option === sort;
            return (
              <Pressable
                key={option}
                onPress={() => changeSort(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.segmentItem, active && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {SORT_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.countText}>
          {data ? `共 ${data.total} 套 · 第 ${data.page} / ${data.totalPages} 页` : '加载中…'}
        </Text>
      </View>

      {tag || keyword ? (
        <View style={styles.filters}>
          {tag ? (
            <Chip
              label={`标签 #${tag}`}
              tone="brand"
              onRemove={() => setParams({ tag: '', page: '1' })}
            />
          ) : null}
          {keyword ? (
            <Chip
              label={`关键词 ${keyword}`}
              tone="pinkSoft"
              onRemove={() => setParams({ keyword: '', page: '1' })}
            />
          ) : null}
          <Pressable
            onPress={() => setParams({ tag: '', keyword: '', page: '1' })}
            accessibilityRole="button"
            accessibilityLabel="清除全部筛选"
            style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.7 }]}
          >
            <FilterX size={13} color={colors.text3} strokeWidth={2} />
            <Text style={styles.clearText}>清除全部</Text>
          </Pressable>
        </View>
      ) : null}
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
        <AlbumGridSkeleton count={10} />
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        {header}
        <ErrorPanel
          title="图集加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      </ScrollView>
    );
  }

  const list = data?.list ?? [];
  const isEmpty = list.length === 0;

  return (
    <FlashList
      ref={listRef}
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={({ item: row }) => (
        <View style={styles.row}>
          {row.items.map((album, index) => (
            <AlbumCard
              key={album.id}
              album={album}
              width={grid.cardWidth}
              index={row.startIndex + index}
            />
          ))}
        </View>
      )}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <EmptyState
          icon={FilterX}
          title="没有找到匹配的图集"
          text="换个关键词或清除标签筛选后再试试。"
          actionLabel="查看全部图集"
          onAction={() => setParams({ tag: '', keyword: '', page: '1' })}
        />
      }
      ListFooterComponent={
        isEmpty ? null : (
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={changePage} />
        )
      }
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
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
    paddingBottom: 36,
  },
  header: {
    marginBottom: 16,
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
  countText: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  clearText: {
    color: colors.text3,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.gridGap,
    marginBottom: spacing.gridGap,
  },
});
