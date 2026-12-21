import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import type { AnnouncementDto } from '@sylvie/types';
import { formatDate } from '@sylvie/utils';

import { Chip } from '@/components/ui/badges';
import { colors, radius } from '@/theme';

interface AnnouncementModalProps {
  announcement: AnnouncementDto | null;
  onClose: () => void;
}

/** 公告详情弹层：置顶 / 类型 / 日期 + 标题 + 按空行分段的正文。 */
export function AnnouncementModal({ announcement, onClose }: AnnouncementModalProps) {
  const paragraphs = (announcement?.content ?? announcement?.summary ?? '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <Modal
      visible={Boolean(announcement)}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => undefined}>
          {announcement ? (
            <>
              <View style={styles.topRow}>
                <View style={styles.tags}>
                  {announcement.isTop ? <Chip label="置顶" tone="brand" /> : null}
                  <Chip label={announcement.typeLabel} tone="gray" />
                  <Text style={styles.date}>{formatDate(announcement.publishedAt)}</Text>
                </View>
                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="关闭"
                  style={styles.closeButton}
                >
                  <X size={18} color={colors.text2} strokeWidth={2.2} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={styles.body}>
                <Text style={styles.title}>{announcement.title}</Text>
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, index) => (
                    <Text key={index} style={styles.paragraph}>
                      {paragraph}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.emptyText}>暂无正文</Text>
                )}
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
    maxWidth: 600,
    maxHeight: '82%',
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 22,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tags: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    flex: 1,
  },
  date: {
    color: colors.text3,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
  },
  body: {
    marginTop: 14,
  },
  title: {
    color: colors.text1,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
    marginBottom: 12,
  },
  paragraph: {
    color: colors.textSoft,
    fontSize: 13.5,
    lineHeight: 25,
    marginBottom: 12,
  },
  emptyText: {
    color: colors.text3,
    fontSize: 13,
    marginTop: 8,
  },
});
