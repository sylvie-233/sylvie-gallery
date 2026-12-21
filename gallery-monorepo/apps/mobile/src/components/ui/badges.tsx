import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { ROLE_LABELS, type EffectiveRole, type Role } from '@sylvie/types';

import { colors, radius, roleBadgeColors } from '@/theme';

interface PillProps {
  label: string;
  video?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** 封面右上角数量胶囊：`37P` / `1V`。 */
export function Pill({ label, video = false, style }: PillProps) {
  return (
    <View style={[styles.pill, video && styles.pillVideo, style]}>
      <Text style={[styles.pillText, video && styles.pillVideoText]}>{label}</Text>
    </View>
  );
}

type ChipTone = 'brand' | 'gray' | 'amber' | 'outline' | 'pinkSoft';

interface ChipProps {
  label: string;
  tone?: ChipTone;
  icon?: ReactNode;
  onPress?: () => void;
  onRemove?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/** 标签 / 筛选 / 元信息胶囊。 */
export function Chip({
  label,
  tone = 'gray',
  icon,
  onPress,
  onRemove,
  style,
  textStyle,
  accessibilityLabel,
}: ChipProps) {
  const content = (
    <View style={styles.chipInner}>
      {icon}
      <Text
        numberOfLines={1}
        style={[styles.chipText, toneText[tone], textStyle]}
      >
        {label}
      </Text>
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="移除筛选"
          style={styles.removeButton}
        >
          <Text style={[styles.removeText, toneText[tone]]}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const containerStyle = [styles.chip, toneBg[tone], style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={({ pressed }) => [containerStyle, pressed && { opacity: 0.78 }]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={containerStyle}>{content}</View>;
}

const toneBg: Record<ChipTone, object> = {
  brand: { backgroundColor: colors.brandDim, borderColor: 'rgba(255,45,85,0.32)' },
  gray: { backgroundColor: '#1d1d22', borderColor: '#26262c' },
  amber: { backgroundColor: colors.amberDim, borderColor: colors.amberBorder },
  outline: { backgroundColor: 'transparent', borderColor: colors.borderStrong },
  pinkSoft: { backgroundColor: 'rgba(255,45,85,0.14)', borderColor: 'rgba(255,45,85,0.36)' },
};

const toneText: Record<ChipTone, { color: string }> = {
  brand: { color: colors.brand2 },
  gray: { color: colors.text2 },
  amber: { color: colors.amberText },
  outline: { color: colors.text2 },
  pinkSoft: { color: colors.brandSoft },
};

interface RoleBadgeProps {
  role: EffectiveRole | Role;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

/** 角色徽章：注册会员 / 付费会员 / 管理员。 */
export function RoleBadge({ role, style, compact = false }: RoleBadgeProps) {
  const palette = roleBadgeColors[role] ?? roleBadgeColors.member;
  return (
    <View
      style={[
        styles.roleBadge,
        { backgroundColor: palette?.background, borderColor: `${palette?.color}33` },
        compact && styles.roleBadgeCompact,
        style,
      ]}
    >
      <Text
        style={[
          styles.roleText,
          { color: palette?.color },
          compact && { fontSize: 10, paddingHorizontal: 6, paddingVertical: 2 },
        ]}
      >
        {ROLE_LABELS[role as Role] ?? '注册会员'}
      </Text>
    </View>
  );
}

interface DotBadgeProps {
  count: number;
  max?: number;
}

/** 未读红点 / 数字徽标。 */
export function DotBadge({ count, max = 99 }: DotBadgeProps) {
  if (count <= 0) {
    return null;
  }
  return (
    <View style={styles.dotBadge}>
      <Text style={styles.dotText}>{count > max ? `${max}+` : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  pillVideo: {
    backgroundColor: 'rgba(20,12,14,0.76)',
    borderColor: 'rgba(255,45,85,0.35)',
  },
  pillText: {
    color: colors.text1,
    fontSize: 10.5,
    fontWeight: '700',
    includeFontPadding: false,
  },
  pillVideoText: {
    color: colors.brandSoft,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
    includeFontPadding: false,
  },
  removeButton: {
    marginLeft: 2,
    paddingHorizontal: 2,
  },
  removeText: {
    fontSize: 14,
    lineHeight: 15,
    fontWeight: '700',
  },
  roleBadge: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  roleBadgeCompact: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    includeFontPadding: false,
  },
  dotBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
    includeFontPadding: false,
  },
});
