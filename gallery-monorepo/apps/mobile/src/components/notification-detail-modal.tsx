import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  Crown,
  Image as ImageIcon,
  Info,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import type { NotificationDto, NotificationType } from '@sylvie/types';
import { formatDateTime } from '@sylvie/utils';

import { Chip } from '@/components/ui/badges';
import { SmartImage } from '@/components/ui/smart-image';
import { colors, notificationColors, radius } from '@/theme';

const ICONS: Record<NotificationType, LucideIcon> = {
  review: ShieldCheck,
  update: ImageIcon,
  benefit: Crown,
  system: Info,
};

interface NotificationDetailModalProps {
  notification: NotificationDto | null;
  onClose: () => void;
  onOpenAlbum: (albumId: number) => void;
}

/** 通知详情弹层：类型图标 + 标签 + 时间 + 标题 + 正文；关联图集可直达详情。 */
export function NotificationDetailModal({
  notification,
  onClose,
  onOpenAlbum,
}: NotificationDetailModalProps) {
  const palette = notification
    ? (notificationColors[notification.type] ?? notificationColors.system)
    : notificationColors.system;
  const IconComponent = notification ? (ICONS[notification.type] ?? Info) : Info;

  return (
    <Modal
      visible={Boolean(notification)}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => undefined}>
          {notification ? (
            <>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="关闭"
                style={styles.closeButton}
              >
                <X size={18} color={colors.text2} strokeWidth={2.2} />
              </Pressable>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.iconCircle}>
                  <IconComponent size={22} color={palette?.color ?? colors.info} strokeWidth={2} />
                </View>
                <View style={styles.metaRow}>
                  <Chip label={notification.typeLabel} tone="gray" />
                  <Text style={styles.time}>{formatDateTime(notification.createdAt)}</Text>
                </View>
                <Text style={styles.title}>{notification.title}</Text>
                <Text style={styles.content}>{notification.content}</Text>

                {notification.album ? (
                  <Pressable
                    onPress={() => {
                      const albumId = notification.album?.id;
                      onClose();
                      if (albumId) {
                        onOpenAlbum(albumId);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`查看图集 ${notification.album.title}`}
                    style={({ pressed }) => [styles.albumCard, pressed && { opacity: 0.85 }]}
                  >
                    <SmartImage
                      uri={notification.album.coverUrl}
                      style={styles.albumCover}
                      fallbackLabel="希"
                      recyclingKey={`notif-album-${notification.album.id}`}
                    />
                    <View style={styles.albumInfo}>
                      <Text style={styles.albumTitle} numberOfLines={2}>
                        {notification.album.title}
                      </Text>
                      <Text style={styles.albumMeta} numberOfLines={1}>
                        {notification.album.imageCount}P
                        {notification.album.videoCount > 0
                          ? ` · ${notification.album.videoCount}V`
                          : ''}{' '}
                        · {notification.album.authorName}
                      </Text>
                      <View style={styles.albumLinkRow}>
                        <Text style={styles.albumLink}>查看图集</Text>
                        <ChevronRight size={14} color={colors.brand2} strokeWidth={2.4} />
                      </View>
                    </View>
                  </Pressable>
                ) : null}
              </ScrollView>
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '82%',
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    padding: 22,
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 2,
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 36,
  },
  time: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  title: {
    color: colors.text1,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 26,
    marginTop: 12,
  },
  content: {
    color: colors.textSoft,
    fontSize: 13.5,
    lineHeight: 24,
    marginTop: 10,
  },
  albumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    padding: 10,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
  },
  albumCover: {
    width: 66,
    height: 86,
    borderRadius: 8,
  },
  albumInfo: {
    flex: 1,
    gap: 4,
  },
  albumTitle: {
    color: colors.text1,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  albumMeta: {
    color: colors.text3,
    fontSize: 11.5,
  },
  albumLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  albumLink: {
    color: colors.brand2,
    fontSize: 12,
    fontWeight: '700',
  },
});
