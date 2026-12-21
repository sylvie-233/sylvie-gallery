import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Bell, ChevronRight } from 'lucide-react-native';
import type { AnnouncementDto } from '@sylvie/types';
import { formatDate } from '@sylvie/utils';

import { AnnouncementModal } from '@/components/announcement-modal';
import { EmptyState, ErrorPanel, ListSkeleton } from '@/components/ui/feedback';
import { SearchBar } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { PageTitle } from '@/components/ui/screen';
import { useAnnouncements } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';

/** 公告列表：置顶优先，支持标题 / 内容 / 类型搜索（260ms 防抖）与每页 8 条分页。 */
export default function AnnouncementsScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [keyword, setKeyword] = useState('');
  const [queryKeyword, setQueryKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<AnnouncementDto | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQueryKeyword(keyword.trim());
      setPage(1);
    }, 260);
    return () => clearTimeout(timer);
  }, [keyword]);

  const { data, error, isLoading, refetch, isRefetching } = useAnnouncements(
    page,
    queryKeyword,
  );

  const header = (
    <>
      <PageTitle title="公告" subtitle="站点更新、活动、维护与规则说明" />
      <View style={styles.searchBlock}>
        <SearchBar
          value={keyword}
          onChangeText={setKeyword}
          placeholder="搜索公告标题 / 内容"
          onClear={() => setKeyword('')}
        />
        <View style={styles.countRow}>
          {data ? (
            <Text style={styles.countText}>
              共 {data.total} 条 · 第 {data.page} / {data.totalPages} 页
            </Text>
          ) : (
            <Text style={styles.countText}>加载中…</Text>
          )}
          <Text style={styles.pageSizeText}>每页 8 条</Text>
        </View>
      </View>
    </>
  );

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const renderContent = () => {
    if (isLoading && !data) {
      return <ListSkeleton count={5} height={88} />;
    }
    if (error && !data) {
      return (
        <ErrorPanel
          title="公告加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    const list = data?.list ?? [];
    if (list.length === 0) {
      return queryKeyword ? (
        <EmptyState
          icon={Bell}
          title="没有找到相关公告"
          text="换个关键词试试。"
          actionLabel="清空搜索"
          onAction={() => setKeyword('')}
        />
      ) : (
        <EmptyState icon={Bell} title="暂无公告" text="有新公告时会在这里展示。" />
      );
    }
    return (
      <>
        <View style={styles.panel}>
          {list.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => setActive(item)}
              accessibilityRole="button"
              accessibilityLabel={`公告：${item.title}`}
              android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.rowDivider,
                pressed && { backgroundColor: colors.surface2 },
              ]}
            >
              <View style={styles.rowTop}>
                {item.isTop ? (
                  <View style={styles.topChip}>
                    <Text style={styles.topChipText}>置顶</Text>
                  </View>
                ) : null}
                <View style={styles.typeChip}>
                  <Text style={styles.typeChipText}>{item.typeLabel}</Text>
                </View>
                <Text style={styles.date}>{formatDate(item.publishedAt)}</Text>
              </View>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <ChevronRight size={16} color={colors.text3} strokeWidth={2} />
              </View>
              {item.summary ? (
                <Text style={styles.summary} numberOfLines={2}>
                  {item.summary}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
        <Pagination
          page={page}
          totalPages={data?.totalPages ?? 1}
          onChange={changePage}
        />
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
        {header}
        {renderContent()}
      </ScrollView>
      <AnnouncementModal announcement={active} onClose={() => setActive(null)} />
    </>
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
  searchBlock: {
    marginBottom: 16,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  countText: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  pageSizeText: {
    color: colors.text3,
    fontSize: 11.5,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    overflow: 'hidden',
  },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 7,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  topChip: {
    borderRadius: 6,
    backgroundColor: colors.brandDim,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.3)',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  topChipText: {
    color: colors.brand2,
    fontSize: 10.5,
    fontWeight: '700',
  },
  typeChip: {
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  typeChipText: {
    color: colors.text2,
    fontSize: 10.5,
    fontWeight: '600',
  },
  date: {
    color: colors.text3,
    fontSize: 11.5,
    marginLeft: 'auto',
    fontVariant: ['tabular-nums'],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
    color: colors.text1,
    fontSize: 14.5,
    fontWeight: '600',
    lineHeight: 21,
  },
  summary: {
    color: colors.text2,
    fontSize: 12.5,
    lineHeight: 19,
  },
});
