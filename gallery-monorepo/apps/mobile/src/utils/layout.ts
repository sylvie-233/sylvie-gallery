/** 响应式网格计算：手机 2 列，宽屏设备自动增列；作者卡在较宽手机 3 列、超窄屏 2 列。 */
import { useWindowDimensions } from 'react-native';

import { spacing } from '@/theme';

interface GridMetrics {
  screenWidth: number;
  columns: number;
  cardWidth: number;
}

export function useGridMetrics(options?: {
  columns?: number;
  horizontalPadding?: number;
  gap?: number;
  variant?: 'album' | 'author';
}): GridMetrics {
  const { width } = useWindowDimensions();
  const gap = options?.gap ?? spacing.gridGap;
  const horizontalPadding = options?.horizontalPadding ?? spacing.pageX;
  const variant = options?.variant ?? 'album';
  const columns =
    options?.columns ??
    (variant === 'author'
      ? width >= 420
        ? 3
        : 2
      : width >= 720
        ? 4
        : width >= 520
          ? 3
          : 2);
  const available = width - horizontalPadding * 2 - gap * (columns - 1);
  const cardWidth = Math.max(80, Math.floor(available / columns));
  return { screenWidth: width, columns, cardWidth };
}
