import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { Images } from 'lucide-react-native';
import type { AuthorDto } from '@sylvie/types';

import { SmartImage } from '@/components/ui/smart-image';
import { colors, radius } from '@/theme';

interface AuthorCardProps {
  author: AuthorDto;
  width: number;
  style?: StyleProp<ViewStyle>;
}

/** 作者方形图卡：1:1 封面 + 右上角图集数徽章 + 居中作者名。 */
export function AuthorCard({ author, width, style }: AuthorCardProps) {
  const router = useRouter();
  const baseColor = /^#[0-9a-fA-F]{3,8}$/.test(author.color) ? author.color : colors.brand;
  const fallbackColors: readonly [string, string] = [baseColor, `${baseColor}99`];

  return (
    <Pressable
      onPress={() => router.push(`/author/${author.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${author.name}，收录 ${author.albumCount} 套图集`}
      style={({ pressed }) => [styles.card, { width }, pressed && { opacity: 0.88 }, style]}
    >
      <View style={styles.cover}>
        <SmartImage
          uri={author.coverUrl}
          style={StyleSheet.absoluteFill}
          fallbackLabel={author.initial || author.name.slice(0, 1)}
          fallbackColors={fallbackColors}
          recyclingKey={`author-${author.id}`}
          accessibilityLabel={author.name}
        />
        <View style={styles.countBadge}>
          <Images size={10} color={colors.text1} strokeWidth={2} />
          <Text style={styles.countText}>{author.albumCount}</Text>
        </View>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {author.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  cover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.cardSmall,
    overflow: 'hidden',
    backgroundColor: colors.coverBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  countBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  countText: {
    color: colors.text1,
    fontSize: 10.5,
    fontWeight: '700',
    includeFontPadding: false,
  },
  name: {
    color: colors.text1,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
