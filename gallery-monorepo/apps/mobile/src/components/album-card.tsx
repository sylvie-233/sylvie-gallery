import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import type { AlbumCardDto } from '@sylvie/types';
import { formatCount } from '@sylvie/utils';

import { AuthorAvatar } from '@/components/ui/avatar';
import { Pill } from '@/components/ui/badges';
import { SmartImage } from '@/components/ui/smart-image';
import { useToggleFavorite } from '@/hooks/mutations';
import { useAuth } from '@/hooks/use-auth';
import { colors, radius } from '@/theme';

/** 瀑布流卡片比例循环（与 Web 端 masonry 一致）。 */
const MASONRY_RATIOS = [3 / 4, 4 / 5, 2 / 3, 5 / 7, 3 / 4, 4 / 5];

interface AlbumCardProps {
  album: AlbumCardDto;
  width: number;
  masonry?: boolean;
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * 图集卡片：3:4 封面（瀑布流按比例）、P/V 徽章、两行标题、作者与收藏星标。
 * 收藏为切换语义，未登录时跳转登录页。
 */
export function AlbumCard({ album, width, masonry = false, index = 0, style }: AlbumCardProps) {
  const router = useRouter();
  const { requireAuth } = useAuth();
  const favorite = useToggleFavorite();

  const favorited = album.favorited;
  const favCount = album.favCount;
  const pending = favorite.isPending && favorite.variables === album.id;

  const handleFavorite = async () => {
    if (pending) {
      return;
    }
    if (!requireAuth()) {
      return;
    }
    try {
      await favorite.mutateAsync(album.id);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const aspectRatio = masonry ? (MASONRY_RATIOS[index % MASONRY_RATIOS.length] ?? 3 / 4) : 3 / 4;

  return (
    <Pressable
      onPress={() => router.push(`/album/${album.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${album.title}，${album.author.name}`}
      android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
      style={({ pressed }) => [
        styles.card,
        { width },
        pressed && { opacity: 0.92 },
        style,
      ]}
    >
      <View style={[styles.cover, { aspectRatio }]}>
        <SmartImage
          uri={album.coverUrl}
          style={StyleSheet.absoluteFill}
          fallbackLabel="希"
          recyclingKey={`album-${album.id}`}
          accessibilityLabel={album.title}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(0,0,0,0.55)']}
          style={styles.scrim}
        />
        <View style={styles.badges}>
          <Pill label={`${album.imageCount}P`} />
          {album.videoCount > 0 ? <Pill label={`${album.videoCount}V`} video /> : null}
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {album.title}
        </Text>
        <View style={styles.metaRow}>
          <AuthorAvatar
            author={{
              name: album.author.name,
              initial: album.author.initial,
              color: album.author.color,
              avatarUrl: album.author.avatarUrl,
            }}
            size={21}
          />
          <Text style={styles.authorName} numberOfLines={1}>
            {album.author.name}
          </Text>
          <Pressable
            onPress={handleFavorite}
            hitSlop={8}
            disabled={pending}
            accessibilityRole="button"
            accessibilityLabel={favorited ? '取消收藏' : '收藏'}
            accessibilityState={{ selected: favorited, disabled: pending }}
            style={({ pressed }) => [styles.favButton, pressed && { opacity: 0.7 }]}
          >
            <Star
              size={14}
              color={favorited ? colors.brand2 : colors.text3}
              fill={favorited ? colors.brand2 : 'none'}
              strokeWidth={1.9}
            />
            <Text style={[styles.favCount, favorited && { color: colors.brand2 }]}>
              {formatCount(favCount)}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    backgroundColor: colors.coverBg,
    overflow: 'hidden',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 58,
  },
  badges: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 4,
  },
  body: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: {
    color: '#e6e6e9',
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
    minHeight: 38,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    minHeight: 22,
  },
  authorName: {
    color: colors.text2,
    fontSize: 12,
    flex: 1,
    flexShrink: 1,
  },
  favButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 4,
    paddingVertical: 2,
    flexShrink: 0,
  },
  favCount: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
