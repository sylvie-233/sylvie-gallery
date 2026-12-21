/**
 * 图片基础组件：expo-image 加载 + 骨架占位 + 渐变「希」字回落。
 * 自动把 `/api/files/...` 相对地址解析为完整 URL。
 */
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View, useAnimatedValue } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Image, type ImageContentFit } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { resolveAssetUrl } from '@/api/client';
import { colors, gradients } from '@/theme';

interface SmartImageProps {
  uri: string | null | undefined;
  style?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
  transition?: number;
  priority?: 'low' | 'normal' | 'high';
  recyclingKey?: string;
  fallbackLabel?: string;
  fallbackColors?: readonly [string, string];
  accessibilityLabel?: string;
  /** 图片加载完成后是否隐藏占位（默认 true）。 */
  showSkeleton?: boolean;
}

export function SmartImage({
  uri,
  style,
  contentFit = 'cover',
  transition = 220,
  priority = 'normal',
  recyclingKey,
  fallbackLabel = '希',
  fallbackColors = gradients.coverFallback,
  accessibilityLabel,
  showSkeleton = true,
}: SmartImageProps) {
  const resolved = resolveAssetUrl(uri);
  // 以 URI 记录加载状态：列表复用组件、uri 变化时无需额外 effect 即可自然重置。
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const failed = !resolved || failedUri === resolved;
  const loaded = loadedUri === resolved;
  const opacity = useAnimatedValue(0.35);

  useEffect(() => {
    if (failed || loaded || !showSkeleton) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.75, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [failed, loaded, opacity, showSkeleton]);

  return (
    <View style={[styles.container, style]}>
      {!failed ? (
        <Image
          source={{ uri: resolved }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={transition}
          priority={priority}
          recyclingKey={recyclingKey}
          cachePolicy="memory-disk"
          accessibilityLabel={accessibilityLabel}
          onLoad={() => setLoadedUri(resolved)}
          onError={() => setFailedUri(resolved)}
        />
      ) : null}

      {!failed && showSkeleton && !loaded ? (
        <Animated.View style={[StyleSheet.absoluteFill, styles.skeleton, { opacity }]} />
      ) : null}

      {failed ? (
        <LinearGradient
          colors={fallbackColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.fallback]}
        >
          <Text style={styles.fallbackGlyph} allowFontScaling={false}>
            {fallbackLabel}
          </Text>
        </LinearGradient>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.coverBg,
  },
  skeleton: {
    backgroundColor: colors.skeleton,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackGlyph: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
