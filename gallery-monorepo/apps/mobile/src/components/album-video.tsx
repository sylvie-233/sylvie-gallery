import { StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { AlbumImageDto } from '@sylvie/types';
import { formatDuration } from '@sylvie/utils';

import { colors, radius } from '@/theme';

interface AlbumVideoCardProps {
  video: AlbumImageDto;
}

/** 图集视频卡：仅解锁 / 付费会员可见时由后端返回；使用原生控件与全屏播放。 */
export function AlbumVideoCard({ video }: AlbumVideoCardProps) {
  const player = useVideoPlayer(video.url, (instance) => {
    instance.loop = false;
  });

  return (
    <View style={styles.card}>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
        surfaceType="textureView"
        accessibilityLabel="图集视频"
      />
      <View style={styles.badge} pointerEvents="none">
        <Text style={styles.badgeText}>视频</Text>
      </View>
      {video.duration ? (
        <View style={styles.duration} pointerEvents="none">
          <Text style={styles.durationText}>{formatDuration(video.duration)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.black,
    overflow: 'hidden',
    marginBottom: 14,
  },
  video: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.black,
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,45,85,0.9)',
  },
  badgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  duration: {
    position: 'absolute',
    bottom: 44,
    right: 10,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  durationText: {
    color: colors.text1,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
