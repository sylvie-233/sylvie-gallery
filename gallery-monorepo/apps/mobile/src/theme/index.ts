/**
 * 设计令牌：与 Web 端（apps/web/src/app/globals.css）保持同一套深色 + 玫红视觉语言。
 * 深色背景 #0b0b0e、面板 #141417、主色 #ff2d55、品牌渐变 #ff2d55 → #ff7a52。
 */
import { AVATAR_PRESETS } from '@sylvie/types';

export const colors = {
  bg: '#0b0b0e',
  surface1: '#141417',
  surface2: '#1a1a1f',
  surface3: '#222228',
  surfaceDeep: '#0c0c0f',
  detailCard: '#121215',
  mediaBg: '#101014',
  coverBg: '#1c1c22',
  border: '#26262d',
  borderStrong: '#34343d',
  text1: '#ececee',
  text2: '#9c9ca6',
  text3: '#6d6d78',
  textSoft: '#b9b9c2',
  textComment: '#dcdce1',
  brand: '#ff2d55',
  brand2: '#ff5b78',
  brandSoft: '#ffc7d0',
  brandDim: 'rgba(255,45,85,0.12)',
  brandBorder: 'rgba(255,45,85,0.42)',
  brandGlow: 'rgba(255,45,85,0.28)',
  gold: '#ffd777',
  goldDeep: '#e0a53a',
  goldDim: 'rgba(255,215,119,0.14)',
  adminBlue: '#8fa6ff',
  adminBlueDim: 'rgba(122,150,255,0.14)',
  amberText: '#e8c07a',
  amberDim: '#221d14',
  amberBorder: '#3a3122',
  success: '#34d399',
  successDim: 'rgba(52,211,153,0.12)',
  info: '#38bdf8',
  infoDim: 'rgba(56,189,248,0.12)',
  danger: '#ff6b81',
  modalBg: '#151519',
  toastBg: '#1b1b21',
  skeleton: '#1b1b23',
  overlay: 'rgba(6,6,8,0.74)',
  overlayStrong: 'rgba(6,6,8,0.94)',
  white: '#ffffff',
  black: '#000000',
} as const;

export const gradients = {
  brand: ['#ff2d55', '#ff4b6b'] as const,
  logo: ['#ff2d55', '#ff7a52'] as const,
  coverFallback: ['#4d2d34', '#2a1f25'] as const,
  paidCard: ['rgba(255,45,85,0.16)', 'rgba(20,20,23,0)'] as const,
};

export const radius = {
  sm: 7,
  buttonSmall: 8,
  button: 10,
  input: 10,
  cardSmall: 12,
  panel: 14,
  modal: 16,
  plan: 18,
  pill: 999,
} as const;

export const spacing = {
  pageX: 20,
  gridGap: 14,
  sectionGap: 32,
  headerHeight: 56,
  touchMin: 44,
} as const;

/** 从 `AVATAR_PRESETS` 的 CSS `linear-gradient(135deg,#a,#b)` 解析出两端色值。 */
export const AVATAR_GRADIENTS: readonly (readonly [string, string])[] = AVATAR_PRESETS.map(
  (preset) => {
    const matched = preset.match(/#[0-9a-fA-F]{6}/g) ?? [];
    const first = matched[0] ?? colors.brand;
    const second = matched[1] ?? first;
    return [first, second] as const;
  },
);

/** 角色徽章配色（按 effectiveRole 展示）。 */
export const roleBadgeColors: Record<string, { color: string; background: string }> = {
  vip: { color: colors.gold, background: colors.goldDim },
  admin: { color: colors.adminBlue, background: colors.adminBlueDim },
  member: { color: colors.text2, background: 'rgba(255,255,255,0.07)' },
};

/** 通知类型图标配色。 */
export const notificationColors: Record<string, { color: string; background: string }> = {
  review: { color: colors.goldDeep, background: 'rgba(224,165,58,0.14)' },
  update: { color: colors.brand, background: colors.brandDim },
  benefit: { color: colors.gold, background: 'rgba(255,215,119,0.15)' },
  system: { color: colors.adminBlue, background: colors.adminBlueDim },
};
