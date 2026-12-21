import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Copy, Share2 } from 'lucide-react-native';

import { toast } from '@/stores/toast';
import { colors, radius } from '@/theme';

interface ShareSheetProps {
  visible: boolean;
  title: string;
  url: string;
  onClose: () => void;
}

/** 分享操作面板：复制深链（默认，稳定可用）或调用系统分享（部分模拟器仅内置蓝牙分享）。 */
export function ShareSheet({ visible, title, url, onClose }: ShareSheetProps) {
  const insets = useSafeAreaInsets();

  const copyLink = async () => {
    try {
      await Clipboard.setStringAsync(url);
      onClose();
      toast('链接已复制到剪贴板', 'success');
    } catch {
      toast('复制失败，请稍后重试', 'error');
    }
  };

  const systemShare = async () => {
    onClose();
    try {
      await Share.share({ title, message: `${title} · 希尔薇图集\n${url}` });
    } catch {
      try {
        await Clipboard.setStringAsync(url);
        toast('链接已复制到剪贴板', 'success');
      } catch {
        toast('分享失败，请稍后重试', 'error');
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]}
          onPress={() => undefined}
        >
          <View style={styles.handle} />
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.url} numberOfLines={1}>
            {url}
          </Text>

          <Pressable
            onPress={() => {
              void copyLink();
            }}
            accessibilityRole="button"
            accessibilityLabel="复制链接"
            android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface2 }]}
          >
            <View style={styles.iconBox}>
              <Copy size={17} color={colors.brand2} strokeWidth={2} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>复制链接</Text>
              <Text style={styles.rowHint}>复制图集深链，发送给好友</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              void systemShare();
            }}
            accessibilityRole="button"
            accessibilityLabel="系统分享"
            android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface2 }]}
          >
            <View style={styles.iconBox}>
              <Share2 size={17} color={colors.text2} strokeWidth={2} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>系统分享</Text>
              <Text style={styles.rowHint}>调用 Android 系统分享面板</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="取消"
            style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.75 }]}
          >
            <Text style={styles.cancelText}>取消</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: 12,
  },
  title: {
    color: colors.text1,
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 21,
    paddingHorizontal: 4,
  },
  url: {
    color: colors.text3,
    fontSize: 11.5,
    marginTop: 4,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: radius.button,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.text1,
    fontSize: 14,
    fontWeight: '600',
  },
  rowHint: {
    color: colors.text3,
    fontSize: 11.5,
  },
  cancel: {
    marginTop: 8,
    height: 46,
    borderRadius: radius.button,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: colors.text2,
    fontSize: 14,
    fontWeight: '600',
  },
});
