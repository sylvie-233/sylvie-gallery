/**
 * 头像组件：
 * - UserAvatar：用户自定义头像（avatarType=1 且有 avatarUrl）或 8 套预设渐变色卡 + 昵称首字；
 * - AuthorAvatar：后台上传的作者头像；否则用作者色卡 + 首字。
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { UserProfile } from '@sylvie/types';
import { avatarInitials } from '@sylvie/utils';

import { resolveAssetUrl } from '@/api/client';
import { AVATAR_GRADIENTS, colors, gradients } from '@/theme';

type UserAvatarSource = Pick<UserProfile, 'nickname' | 'avatarType' | 'avatarIndex' | 'avatarUrl'>;

interface UserAvatarProps {
  user: UserAvatarSource;
  size?: number;
  border?: boolean;
}

export function UserAvatar({ user, size = 36, border = true }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const useImage = user.avatarType === 1 && Boolean(user.avatarUrl) && !failed;
  const colorsPair =
    AVATAR_GRADIENTS[user.avatarIndex] ?? AVATAR_GRADIENTS[0] ?? gradients.logo;
  const borderRadius = Math.round(size / 2);

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius,
          borderWidth: border ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.14)',
        },
      ]}
    >
      {useImage ? (
        <Image
          source={{ uri: resolveAssetUrl(user.avatarUrl) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={180}
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient
          colors={colorsPair}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.glyph, { fontSize: Math.max(11, Math.round(size * 0.42)) }]}
          >
            {avatarInitials(user.nickname)}
          </Text>
        </LinearGradient>
      )}
    </View>
  );
}

interface AuthorAvatarSource {
  name: string;
  initial: string;
  color: string;
  avatarUrl: string | null;
}

interface AuthorAvatarProps {
  author: AuthorAvatarSource;
  size?: number;
  square?: boolean;
  border?: boolean;
}

export function AuthorAvatar({
  author,
  size = 24,
  square = false,
  border = true,
}: AuthorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const usableImage =
    Boolean(author.avatarUrl) &&
    /^(https?:|\/api\/)/.test(author.avatarUrl ?? '') &&
    !failed;
  const baseColor = /^#[0-9a-fA-F]{3,8}$/.test(author.color) ? author.color : colors.brand;
  const gradientColors: readonly [string, string] = [baseColor, `${baseColor}99`];
  const borderRadius = square ? Math.round(size * 0.2) : Math.round(size / 2);
  const glyph = avatarInitials(author.initial || author.name);

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius,
          borderWidth: border ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.12)',
        },
      ]}
    >
      {usableImage ? (
        <Image
          source={{ uri: resolveAssetUrl(author.avatarUrl) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={180}
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.glyph, { fontSize: Math.max(10, Math.round(size * 0.42)) }]}
          >
            {glyph}
          </Text>
        </LinearGradient>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    backgroundColor: colors.surface3,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    color: colors.white,
    fontWeight: '800',
    includeFontPadding: false,
    textAlign: 'center',
  },
});
