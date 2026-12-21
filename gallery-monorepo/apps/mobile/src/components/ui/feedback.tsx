import { useEffect } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useAnimatedValue,
  useWindowDimensions,
} from 'react-native';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  type LucideIcon,
} from 'lucide-react-native';

import { useConfirmStore } from '@/stores/confirm';
import { useToastStore } from '@/stores/toast';
import type { ToastItem } from '@/stores/toast';
import { colors, radius, spacing } from '@/theme';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** 骨架屏色块：呼吸动画（与 Web shimmer 同语义）。 */
export function Skeleton({ width = '100%', height = 16, radius: r = 8, style }: SkeletonProps) {
  const opacity = useAnimatedValue(0.4);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={[
        { width, height, borderRadius: r, backgroundColor: colors.skeleton, opacity },
        style,
      ]}
    />
  );
}

/** 图集网格骨架（首页 / 列表 / 收藏 / 瀑布流）。 */
export function AlbumGridSkeleton({ count = 6 }: { count?: number }) {
  const { width } = useWindowDimensions();
  const cols = width >= 720 ? 4 : width >= 520 ? 3 : 2;
  const cardWidth = Math.floor((width - spacing.pageX * 2 - spacing.gridGap * (cols - 1)) / cols);
  return (
    <View style={styles.skeletonGrid}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={{ width: cardWidth }}>
          <Skeleton height={cardWidth / 0.75} radius={14} />
          <Skeleton height={14} width="86%" style={{ marginTop: 10 }} />
          <Skeleton height={14} width="62%" style={{ marginTop: 6 }} />
          <View style={styles.skeletonRow}>
            <Skeleton width={20} height={20} radius={10} />
            <Skeleton width={76} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** 列表骨架（公告 / 通知 / 评论等）。 */
export function ListSkeleton({ count = 4, height = 76 }: { count?: number; height?: number }) {
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} height={height} radius={12} />
      ))}
    </View>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** 空态：图标圆环 + 标题 + 说明 + 可选操作按钮。 */
export function EmptyState({
  icon: IconComponent,
  title,
  text,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.empty, style]}>
      <View style={styles.emptyIcon}>
        <IconComponent size={24} color={colors.text3} strokeWidth={1.8} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [styles.emptyAction, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.emptyActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Pressable onPress={onSecondary} hitSlop={8} style={{ marginTop: 10 }}>
          <Text style={styles.emptySecondary}>{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorPanelProps {
  title: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** 错误状态：面板 + 重新加载按钮。 */
export function ErrorPanel({
  title,
  message,
  onRetry,
  retryLabel = '重新加载',
  style,
}: ErrorPanelProps) {
  return (
    <View style={[styles.errorPanel, style]}>
      <View style={styles.errorIcon}>
        <AlertCircle size={22} color={colors.brand} strokeWidth={2} />
      </View>
      <Text style={styles.errorTitle}>{title}</Text>
      {message ? <Text style={styles.errorText}>{message}</Text> : null}
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={({ pressed }) => [styles.errorButton, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.errorButtonText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 居中加载指示。 */
export function LoadingView({ label = '加载中…' }: { label?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.brand} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

function ToastRow({ item }: { item: ToastItem }) {
  const anim = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [anim]);
  const icon =
    item.type === 'success' ? (
      <CheckCircle2 size={16} color={colors.success} strokeWidth={2} />
    ) : item.type === 'error' ? (
      <XCircle size={16} color={colors.brand2} strokeWidth={2} />
    ) : (
      <Info size={16} color={colors.info} strokeWidth={2} />
    );
  return (
    <Animated.View
      style={[
        styles.toast,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }),
            },
          ],
        },
      ]}
    >
      {icon}
      <Text style={styles.toastText} numberOfLines={3}>
        {item.message}
      </Text>
    </Animated.View>
  );
}

/** 顶层 Toast 容器（渲染在根布局最上层，2.6 秒自动消失）。 */
export function ToastHost() {
  const toasts = useToastStore((state) => state.toasts);
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.toastHost, { top: insets.top + 10 }]}>
      {toasts.map((item) => (
        <ToastRow key={item.id} item={item} />
      ))}
    </View>
  );
}

/** 全局确认弹窗（Promise 化：取消 / 遮罩 / 返回键均 resolve(false)）。 */
export function ConfirmHost() {
  const current = useConfirmStore((state) => state.current);
  const close = useConfirmStore((state) => state.close);
  const options = current?.options;
  return (
    <Modal
      visible={Boolean(current)}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close(false)}
    >
      <Pressable style={styles.modalMask} onPress={() => close(false)}>
        <Pressable style={styles.dialog} onPress={() => undefined}>
          <View style={styles.dialogIcon}>
            <AlertTriangle size={22} color={colors.brand} strokeWidth={2} />
          </View>
          <Text style={styles.dialogTitle}>{options?.title ?? ''}</Text>
          {options?.text ? <Text style={styles.dialogText}>{options.text}</Text> : null}
          <View style={styles.dialogActions}>
            <Pressable
              onPress={() => close(false)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.dialogCancel, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.dialogCancelText}>{options?.cancelText ?? '取消'}</Text>
            </Pressable>
            <Pressable
              onPress={() => close(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.dialogOk, pressed && { opacity: 0.86 }]}
            >
              <Text style={styles.dialogOkText}>{options?.okText ?? '确认'}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gridGap,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 34,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    color: colors.text1,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 280,
  },
  emptyAction: {
    marginTop: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  emptyActionText: {
    color: colors.text1,
    fontSize: 13,
    fontWeight: '600',
  },
  emptySecondary: {
    color: colors.text3,
    fontSize: 12.5,
  },
  errorPanel: {
    alignItems: 'center',
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  errorIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.brandDim,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  errorTitle: {
    color: colors.text1,
    fontSize: 14.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    color: colors.text3,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    textAlign: 'center',
  },
  errorButton: {
    marginTop: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  errorButtonText: {
    color: colors.text1,
    fontSize: 13,
    fontWeight: '600',
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 32,
  },
  loadingText: {
    color: colors.text3,
    fontSize: 12.5,
  },
  toastHost: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
    elevation: 40,
    alignItems: 'center',
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '92%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.toastBg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: colors.black,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  toastText: {
    color: colors.text1,
    fontSize: 13,
    lineHeight: 19,
    flexShrink: 1,
  },
  modalMask: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.overlay,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    padding: 24,
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOpacity: 0.6,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 20,
  },
  dialogIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.3)',
    backgroundColor: colors.brandDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dialogTitle: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  dialogText: {
    marginTop: 8,
    color: colors.text3,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },
  dialogActions: {
    marginTop: 24,
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
  },
  dialogCancel: {
    flex: 1,
    height: 42,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogCancelText: {
    color: colors.text1,
    fontSize: 14,
    fontWeight: '600',
  },
  dialogOk: {
    flex: 1,
    height: 42,
    borderRadius: radius.button,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogOkText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});

