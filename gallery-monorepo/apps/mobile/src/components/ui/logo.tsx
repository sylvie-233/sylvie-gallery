import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors, gradients } from '@/theme';

interface LogoMarkProps {
  size?: number;
}

/** 品牌 Logo：圆角渐变方块（玫红 → 橙红）+ 白色「希」字 + 红色柔光。 */
export function LogoMark({ size = 32 }: LogoMarkProps) {
  const borderRadius = Math.round(size * 0.28);
  return (
    <View
      style={[
        styles.shadow,
        {
          width: size,
          height: size,
          borderRadius,
          shadowRadius: size * 0.35,
          shadowOffset: { width: 0, height: size * 0.12 },
          elevation: 6,
        },
      ]}
    >
      <LinearGradient
        colors={gradients.logo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, { borderRadius }]}
      >
        <Text
          allowFontScaling={false}
          style={[styles.glyph, { fontSize: Math.max(12, Math.round(size * 0.52)) }]}
        >
          希
        </Text>
      </LinearGradient>
    </View>
  );
}

interface LogoProps {
  size?: number;
  withText?: boolean;
  textSize?: number;
}

/** Logo + 站名（移动端标题收起时只保留 Logo）。 */
export function Logo({ size = 32, withText = true, textSize = 17.5 }: LogoProps) {
  return (
    <View style={styles.row}>
      <LogoMark size={size} />
      {withText ? (
        <Text style={[styles.wordmark, { fontSize: textSize }]} numberOfLines={1}>
          希尔薇图集
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: colors.brand,
    shadowOpacity: 0.45,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    color: colors.white,
    fontWeight: '800',
    lineHeight: undefined,
    includeFontPadding: false,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    color: colors.text1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
