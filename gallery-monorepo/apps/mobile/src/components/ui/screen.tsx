import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';

import { colors, spacing } from '@/theme';

interface StackHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** 二级页面顶部栏：返回按钮 + 标题 + 可选右侧操作；自动适配状态栏安全区。 */
export function StackHeader({ title, subtitle, onBack, right, style }: StackHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };
  return (
    <View style={[styles.header, { paddingTop: insets.top, height: insets.top + 52 }, style]}>
      <Pressable
        onPress={handleBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="返回"
        style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
      >
        <ChevronLeft size={24} color={colors.text1} strokeWidth={2} />
      </Pressable>
      <View style={styles.headerTitleWrap}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

interface SectionHeadProps {
  title: string;
  subtitle?: string;
  red?: boolean;
  linkLabel?: string;
  onLink?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** 区块标题：玫红竖条 + 标题 + 副标题 + 右侧链接。 */
export function SectionHead({
  title,
  subtitle,
  red = false,
  linkLabel,
  onLink,
  style,
}: SectionHeadProps) {
  return (
    <View style={[styles.sectionHead, style]}>
      <View style={styles.sectionTitleRow}>
        <View style={[styles.sectionBar, red && { backgroundColor: colors.brand }]} />
        <Text style={[styles.sectionTitle, red && { color: colors.brand2 }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {linkLabel && onLink ? (
        <Pressable
          onPress={onLink}
          hitSlop={10}
          accessibilityRole="button"
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.sectionLink}>{linkLabel} ›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface PageTitleProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** 页内标题区（图集 / 瀑布流 / 标签 / 公告 / 会员等）。 */
export function PageTitle({ title, subtitle, right, style }: PageTitleProps) {
  return (
    <View style={[styles.pageTitleWrap, style]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.pageTitle}>{title}</Text>
        {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.pageRight}>{right}</View> : null}
    </View>
  );
}

/** 统一内容区水平内边距。 */
export const pagePadding = {
  paddingHorizontal: spacing.pageX,
} as const;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 10,
    zIndex: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  headerTitleWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  headerTitle: {
    color: colors.text1,
    fontSize: 16.5,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: colors.text3,
    fontSize: 11,
    marginTop: 1,
  },
  headerRight: {
    minWidth: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingRight: 6,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    flexGrow: 1,
  },
  sectionBar: {
    width: 3,
    height: 15,
    borderRadius: 2,
    backgroundColor: colors.brand,
  },
  sectionTitle: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sectionSubtitle: {
    color: colors.text3,
    fontSize: 12,
    flexShrink: 1,
  },
  sectionLink: {
    color: colors.text3,
    fontSize: 12,
  },
  pageTitleWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 16,
  },
  pageTitle: {
    color: colors.text1,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  pageSubtitle: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 5,
  },
  pageRight: {
    paddingBottom: 2,
    alignItems: 'flex-end',
  },
});
