import { useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Users } from 'lucide-react-native';

import { AuthorCard } from '@/components/author-card';
import { EmptyState, ErrorPanel, Skeleton } from '@/components/ui/feedback';
import { SearchBar } from '@/components/ui/input';
import { PageTitle, StackHeader } from '@/components/ui/screen';
import { useAuthors } from '@/hooks/queries';
import { colors, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

/** 作者列表：本地即时过滤（姓名 / 别名 / 风格标签），点击进入作者主页。 */
export default function AuthorsScreen() {
  const grid = useGridMetrics({ variant: 'author' });
  const { data, error, isLoading, refetch, isRefetching } = useAuthors();
  const [keyword, setKeyword] = useState('');

  const filtered = useMemo(() => {
    const list = data ?? [];
    const term = keyword.trim().toLowerCase();
    if (!term) {
      return list;
    }
    return list.filter((author) => {
      const haystack = [author.name, author.alias ?? '', ...author.styleTags]
        .join('\n')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [data, keyword]);

  const renderBody = () => {
    if (isLoading && !data) {
      return (
        <View style={styles.grid}>
          {Array.from({ length: 6 }).map((_, index) => (
            <View key={index} style={{ width: grid.cardWidth, gap: 8 }}>
              <Skeleton height={grid.cardWidth} radius={12} />
              <Skeleton height={13} width="60%" style={{ alignSelf: 'center' }} />
            </View>
          ))}
        </View>
      );
    }
    if (error && !data) {
      return (
        <ErrorPanel
          title="作者列表加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    if (filtered.length === 0) {
      return (
        <EmptyState
          icon={Users}
          title="没有找到这位作者"
          text="换个名字或别名试试。"
          actionLabel="清空搜索"
          onAction={() => setKeyword('')}
        />
      );
    }
    return (
      <View style={styles.grid}>
        {filtered.map((author) => (
          <AuthorCard key={author.id} author={author} width={grid.cardWidth} />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StackHeader title="个人写真" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
        <PageTitle title="个人写真" subtitle="图集作者 · 写真本人 · 点击进入作者主页" />
        <View style={styles.searchRow}>
          <SearchBar
            value={keyword}
            onChangeText={setKeyword}
            placeholder="搜索作者名 / 别名"
            onClear={() => setKeyword('')}
            style={{ flex: 1 }}
          />
          <Text style={styles.count}>{data ? `共 ${filtered.length} 位作者` : '加载中…'}</Text>
        </View>
        {renderBody()}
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
    paddingTop: 18,
    paddingBottom: 40,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  count: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gridGap,
  },
});
