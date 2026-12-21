import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { buildPageItems } from '@/utils/format';
import { colors, radius } from '@/theme';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  style?: object;
}

/** 页码分页：上一页 / 数字 / 下一页；总页数 ≤ 7 全展示，否则首尾 + 当前 ±1 + 省略号。 */
export function Pagination({ page, totalPages, onChange, style }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }
  const items = buildPageItems(page, totalPages);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, style]}
      style={{ marginTop: 22 }}
    >
      <Pressable
        onPress={() => page > 1 && onChange(page - 1)}
        disabled={page <= 1}
        accessibilityRole="button"
        accessibilityLabel="上一页"
        style={({ pressed }) => [
          styles.navButton,
          page <= 1 && styles.disabled,
          pressed && page > 1 && { opacity: 0.75 },
        ]}
      >
        <ChevronLeft size={16} color={colors.text2} strokeWidth={2.2} />
      </Pressable>

      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <View key={`ellipsis-${index}`} style={styles.ellipsis}>
            <Text style={styles.ellipsisText}>…</Text>
          </View>
        ) : (
          <Pressable
            key={item}
            onPress={() => item !== page && onChange(item)}
            accessibilityRole="button"
            accessibilityLabel={`第 ${item} 页`}
            accessibilityState={{ selected: item === page }}
            style={({ pressed }) => [
              styles.pageButton,
              item === page && styles.pageButtonActive,
              pressed && item !== page && { opacity: 0.75 },
            ]}
          >
            <Text style={[styles.pageText, item === page && styles.pageTextActive]}>{item}</Text>
          </Pressable>
        ),
      )}

      <Pressable
        onPress={() => page < totalPages && onChange(page + 1)}
        disabled={page >= totalPages}
        accessibilityRole="button"
        accessibilityLabel="下一页"
        style={({ pressed }) => [
          styles.navButton,
          page >= totalPages && styles.disabled,
          pressed && page < totalPages && { opacity: 0.75 },
        ]}
      >
        <ChevronRight size={16} color={colors.text2} strokeWidth={2.2} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 2,
    flexGrow: 1,
  },
  navButton: {
    width: 34,
    height: 34,
    borderRadius: radius.buttonSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageButton: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: radius.buttonSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageButtonActive: {
    borderColor: 'rgba(255,45,85,0.5)',
    backgroundColor: colors.brandDim,
  },
  pageText: {
    color: colors.text2,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  pageTextActive: {
    color: colors.brand2,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.35,
  },
  ellipsis: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ellipsisText: {
    color: colors.text3,
    fontSize: 13,
  },
});
