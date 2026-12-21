import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ListRenderItemInfo, ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle2, Download, X, XCircle } from 'lucide-react-native';
import type { AlbumImageDto } from '@sylvie/types';

import { resolveAssetUrl } from '@/api/client';
import { SmartImage } from '@/components/ui/smart-image';
import { saveRemoteImageToGallery } from '@/utils/download';
import { errorMessage } from '@/utils/format';
import { colors } from '@/theme';

interface LightboxProps {
  visible: boolean;
  images: AlbumImageDto[];
  initialIndex: number;
  onClose: () => void;
  albumId?: number;
}

interface ZoomableImageProps {
  uri: string;
  width: number;
  height: number;
  onZoomChange: (zoomed: boolean) => void;
}

/**
 * 单张可缩放图片：双指捏合 / 双击切换 2x / 放大后单指拖动。
 * 使用共享值的 get()/set() 以兼容 React Compiler 与 Reanimated 4。
 */
function ZoomableImage({ uri, width, height, onZoomChange }: ZoomableImageProps) {
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const setZoomState = useCallback(
    (next: boolean) => {
      setZoomed(next);
      onZoomChange(next);
    },
    [onZoomChange],
  );

  const pinch = useMemo(
    () =>
      Gesture.Pinch()
        .onUpdate((event) => {
          const next = Math.max(1, Math.min(4, savedScale.get() * event.scale));
          scale.set(next);
        })
        .onEnd(() => {
          if (scale.get() <= 1.02) {
            scale.set(withTiming(1));
            savedScale.set(1);
            translateX.set(withTiming(0));
            translateY.set(withTiming(0));
            savedTranslateX.set(0);
            savedTranslateY.set(0);
            runOnJS(setZoomState)(false);
          } else {
            savedScale.set(scale.get());
            runOnJS(setZoomState)(true);
          }
        }),
    [savedScale, savedTranslateX, savedTranslateY, scale, setZoomState, translateX, translateY],
  );

  const doubleTap = useMemo(
    () =>
      Gesture.Tap()
        .numberOfTaps(2)
        .onEnd((_event, success) => {
          if (!success) {
            return;
          }
          if (scale.get() > 1.02) {
            scale.set(withTiming(1));
            savedScale.set(1);
            translateX.set(withTiming(0));
            translateY.set(withTiming(0));
            savedTranslateX.set(0);
            savedTranslateY.set(0);
            runOnJS(setZoomState)(false);
          } else {
            scale.set(withTiming(2));
            savedScale.set(2);
            runOnJS(setZoomState)(true);
          }
        }),
    [savedScale, savedTranslateX, savedTranslateY, scale, setZoomState, translateX, translateY],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(zoomed)
        .onUpdate((event) => {
          translateX.set(savedTranslateX.get() + event.translationX);
          translateY.set(savedTranslateY.get() + event.translationY);
        })
        .onEnd(() => {
          savedTranslateX.set(translateX.get());
          savedTranslateY.set(translateY.get());
        }),
    [savedTranslateX, savedTranslateY, translateX, translateY, zoomed],
  );

  const gesture = useMemo(
    () => Gesture.Simultaneous(pinch, pan, doubleTap),
    [doubleTap, pan, pinch],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.page, { width, height }]}>
        <Animated.View style={animatedStyle}>
          <Image
            source={{ uri }}
            style={{ width, height }}
            contentFit="contain"
            transition={120}
            cachePolicy="memory-disk"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/**
 * 全屏灯箱：左右滑动翻页、双击 / 捏合缩放、底部缩略图条、保存当前图片到相册。
 * 每次打开重新挂载内部内容，以 initialIndex 作为初始页。
 */
export function Lightbox({ visible, images, initialIndex, onClose, albumId }: LightboxProps) {
  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      hardwareAccelerated
      onRequestClose={onClose}
    >
      {visible && images.length > 0 ? (
        <LightboxContent
          images={images}
          initialIndex={initialIndex}
          onClose={onClose}
          albumId={albumId}
        />
      ) : null}
    </Modal>
  );
}

interface LightboxContentProps {
  images: AlbumImageDto[];
  initialIndex: number;
  onClose: () => void;
  albumId?: number;
}

function LightboxContent({ images, initialIndex, onClose, albumId }: LightboxContentProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<AlbumImageDto>>(null);
  const thumbRef = useRef<ScrollViewInstance>(null);
  const safeInitial = Math.min(Math.max(initialIndex, 0), Math.max(0, images.length - 1));
  const [index, setIndex] = useState(safeInitial);
  const [zoomed, setZoomed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current);
      }
    },
    [],
  );

  const showNotice = useCallback((text: string, ok: boolean) => {
    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current);
    }
    setNotice({ text, ok });
    noticeTimer.current = setTimeout(() => setNotice(null), 2200);
  }, []);

  const handleMomentumEnd = useCallback(
    (offsetX: number) => {
      const next = Math.round(offsetX / width);
      const clamped = Math.min(Math.max(next, 0), Math.max(0, images.length - 1));
      setIndex(clamped);
      setZoomed(false);
      thumbRef.current?.scrollTo({ x: Math.max(0, clamped * 50 - width / 2 + 25), animated: true });
    },
    [images.length, width],
  );

  const jumpTo = useCallback(
    (target: number) => {
      setIndex(target);
      setZoomed(false);
      listRef.current?.scrollToOffset({ offset: target * width, animated: true });
    },
    [width],
  );

  const handleSave = useCallback(async () => {
    const image = images[index];
    if (!image || saving) {
      return;
    }
    setSaving(true);
    try {
      await saveRemoteImageToGallery(
        image.url,
        `sylvie_${albumId ?? 'album'}_${String(index + 1).padStart(2, '0')}_${image.id}.jpg`,
      );
      showNotice('已保存到相册', true);
    } catch (error) {
      showNotice(errorMessage(error, '保存图片失败'), false);
    } finally {
      setSaving(false);
    }
  }, [albumId, images, index, saving, showNotice]);

  const renderItem = useCallback(
    ({ item, index: itemIndex }: ListRenderItemInfo<AlbumImageDto>) => (
      <ZoomableImage
        key={`${item.id}-${itemIndex === index ? 'active' : 'idle'}`}
        uri={resolveAssetUrl(item.url)}
        width={width}
        height={height}
        onZoomChange={(next) => {
          if (itemIndex === index) {
            setZoomed(next);
          }
        }}
      />
    ),
    [index, width, height],
  );

  const current = images[index];

  return (
    <View style={styles.root}>
      <FlatList
        ref={listRef}
        data={images}
        horizontal
        pagingEnabled
        scrollEnabled={!zoomed}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        getItemLayout={(_data, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
        initialScrollIndex={safeInitial}
        onMomentumScrollEnd={(event) => handleMomentumEnd(event.nativeEvent.contentOffset.x)}
        windowSize={3}
        maxToRenderPerBatch={2}
        initialNumToRender={1}
      />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {index + 1} / {images.length}
          </Text>
          {current?.mediaType === 'video' ? (
            <Text style={styles.counterTag}>视频</Text>
          ) : null}
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => {
              void handleSave();
            }}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="保存到相册"
            style={({ pressed }) => [styles.roundButton, pressed && { opacity: 0.75 }]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Download size={19} color={colors.text1} strokeWidth={2} />
            )}
          </Pressable>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="关闭"
            style={({ pressed }) => [styles.roundButton, pressed && { opacity: 0.75 }]}
          >
            <X size={20} color={colors.text1} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>

      {notice ? (
        <View style={[styles.noticeWrap, { top: insets.top + 66 }]} pointerEvents="none">
          <View style={styles.notice}>
            {notice.ok ? (
              <CheckCircle2 size={15} color={colors.success} strokeWidth={2.2} />
            ) : (
              <XCircle size={15} color={colors.brand2} strokeWidth={2.2} />
            )}
            <Text style={styles.noticeText}>{notice.text}</Text>
          </View>
        </View>
      ) : null}

      <View style={[styles.thumbWrap, { paddingBottom: insets.bottom + 10 }]}>
        <ScrollView
          ref={thumbRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbRow}
        >
          {images.map((image, itemIndex) => {
            const active = itemIndex === index;
            return (
              <Pressable
                key={image.id}
                onPress={() => jumpTo(itemIndex)}
                accessibilityRole="button"
                accessibilityLabel={`第 ${itemIndex + 1} 张`}
                style={[styles.thumb, active && styles.thumbActive]}
              >
                <SmartImage
                  uri={image.thumbUrl ?? image.url}
                  style={styles.thumbImage}
                  fallbackLabel="希"
                  showSkeleton={false}
                  recyclingKey={`lightbox-thumb-${image.id}`}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.overlayStrong,
  },
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.overlayStrong,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(6,6,8,0.55)',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counterText: {
    color: colors.text1,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  counterTag: {
    color: colors.brandSoft,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(255,45,85,0.25)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
  topActions: {
    flexDirection: 'row',
    gap: 10,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  noticeWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 12,
    elevation: 16,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.toastBg,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: '86%',
  },
  noticeText: {
    color: colors.text1,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
  thumbWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
    backgroundColor: 'rgba(6,6,8,0.72)',
  },
  thumbRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  thumb: {
    width: 44,
    height: 58,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    opacity: 0.6,
  },
  thumbActive: {
    borderColor: colors.brand,
    opacity: 1,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
});
