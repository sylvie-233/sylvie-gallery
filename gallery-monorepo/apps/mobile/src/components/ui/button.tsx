import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';

import { colors, gradients, radius } from '@/theme';

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'brandOutline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

const HEIGHT: Record<ButtonSize, number> = { sm: 34, md: 40, lg: 46 };
const FONT_SIZE: Record<ButtonSize, number> = { sm: 12.5, md: 14, lg: 15 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
}: ButtonProps) {
  const blocked = disabled || loading;
  const height = HEIGHT[size];
  const textColor = variant === 'primary' ? colors.white : variant === 'brandOutline' ? colors.brand : variant === 'ghost' ? colors.text2 : colors.text1;

  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        icon
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          { fontSize: FONT_SIZE[size], color: textColor },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      onPress={blocked ? undefined : onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: blocked }}
      android_ripple={{ color: 'rgba(255,255,255,0.14)' }}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          borderRadius: size === 'sm' ? radius.buttonSmall : radius.button,
          opacity: blocked ? 0.55 : pressed ? 0.86 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        variant === 'outline' && styles.outline,
        variant === 'brandOutline' && styles.brandOutline,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {content}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: LucideIcon;
  onPress?: () => void;
  active?: boolean;
  filled?: boolean;
  size?: number;
  iconSize?: number;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** 方形图标按钮：详情页收藏 / 分享 / 顶部操作等。 */
export function IconButton({
  icon: IconComponent,
  onPress,
  active = false,
  filled = false,
  size = 40,
  iconSize = 18,
  disabled = false,
  accessibilityLabel,
  style,
}: IconButtonProps) {
  const color = active ? colors.brand2 : colors.text2;
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: 'rgba(255,255,255,0.12)', borderless: false }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: 10,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        active && styles.iconButtonActive,
        style,
      ]}
    >
      <IconComponent
        size={iconSize}
        color={color}
        strokeWidth={2}
        fill={filled ? color : 'none'}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontWeight: '700',
    includeFontPadding: false,
    textAlign: 'center',
  },
  outline: {
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  brandOutline: {
    borderColor: 'rgba(255,45,85,0.7)',
    backgroundColor: 'transparent',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  iconButtonActive: {
    borderColor: 'rgba(255,45,85,0.42)',
    backgroundColor: colors.brandDim,
  },
});
