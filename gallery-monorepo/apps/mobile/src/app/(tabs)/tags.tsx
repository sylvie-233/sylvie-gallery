import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Tags as TagsIcon } from 'lucide-react-native';
import type { TagDto } from '@sylvie/types';

import { EmptyState, ErrorPanel, Skeleton } from '@/components/ui/feedback';
import { PageTitle } from '@/components/ui/screen';
import { useTags } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme';
import { errorMessage, tagFontLevel } from '@/utils/format';

const LEVEL_STYLES: Record<1 | 2 | 3 | 4 | 5, { fontSize: number; fontWeight: '400' | '600' | '700'; color: string }> = {
  1: { fontSize: 13, fontWeight: '400', color: colors.text2 },
  2: { fontSize: 14, fontWeight: '400', color: colors.text2 },
  3: { fontSize: 16, fontWeight: '400', color: '#d8d8dd' },
  4: { fontSize: 18, fontWeight: '600', color: '#ededf0' },
  5: { fontSize: 21, fontWeight: '700', color: colors.white },
};

function TagCloudSkeleton() {
  const widths = [62, 84, 54, 96, 70, 78, 58, 88, 66, 74, 92, 60, 80, 68, 56, 86];
  return (
    <View style={styles.panel}>
      <View style={styles.cloud}>
        {widths.map((width, index) => (
          <Skeleton key={index} width={width} height={34} radius={12} />
        ))}
      </View>
    </View>
  );
}

/** 标签云：字号按收录套数 5 档分级，点击进入图集筛选结果。 */
export default function TagsScreen() {
  const router = useRouter();
  const { data, error, isLoading, refetch, isRefetching } = useTags();

  const openTag = (tag: TagDto) => {
    router.navigate({
      pathname: '/albums',
      params: { sort: 'new', page: '1', tag: tag.name, keyword: '' },
    });
  };

  if (isLoading && !data) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PageTitle title="标签" subtitle="收录标签 · 字号按收录套数分级" />
        <TagCloudSkeleton />
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <PageTitle title="标签" subtitle="收录标签 · 字号按收录套数分级" />
        <ErrorPanel
          title="标签加载失败"
          message={errorMessage(error, '请稍后重试')}
          onRetry={() => {
            void refetch();
          }}
        />
      </ScrollView>
    );
  }

  const tags = data ?? [];
  const maxCount = Math.max(1, ...tags.map((tag) => tag.useCount));

  return (
    <ScrollView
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
      <PageTitle
        title="标签"
        subtitle={`收录 ${tags.length} 个标签 · 字号按收录套数分级`}
      />

      {tags.length === 0 ? (
        <View style={styles.panel}>
          <EmptyState
            icon={TagsIcon}
            title="暂无标签"
            text="管理员发布图集后，标签会展示在这里。"
          />
        </View>
      ) : (
        <View style={styles.panel}>
          <View style={styles.cloud}>
            {tags.map((tag) => {
              const level = tagFontLevel(tag.useCount, maxCount);
              const levelStyle = LEVEL_STYLES[level];
              return (
                <Pressable
                  key={tag.id}
                  onPress={() => openTag(tag)}
                  accessibilityRole="button"
                  accessibilityLabel={`标签 ${tag.name}，收录 ${tag.useCount} 套`}
                  android_ripple={{ color: 'rgba(255,45,85,0.14)' }}
                  style={({ pressed }) => [styles.tag, pressed && { opacity: 0.8 }]}
                >
                  <Text
                    style={[
                      styles.tagName,
                      {
                        fontSize: levelStyle.fontSize,
                        fontWeight: levelStyle.fontWeight,
                        color: levelStyle.color,
                      },
                    ]}
                  >
                    #{tag.name}
                  </Text>
                  <Text style={styles.tagCount}>{tag.useCount}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Text style={styles.note}>
        标签由管理员在发布图集时维护。点击任意标签可进入对应的图集筛选结果页。
      </Text>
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
    paddingBottom: 36,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 14,
  },
  cloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
    paddingHorizontal: 11,
    paddingVertical: 7,
    overflow: 'hidden',
  },
  tagName: {
    includeFontPadding: false,
  },
  tagCount: {
    color: colors.text3,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  note: {
    marginTop: 16,
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 18,
    textAlign: 'center',
  },
});
