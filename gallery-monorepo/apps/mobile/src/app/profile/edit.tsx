import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImageUp } from 'lucide-react-native';
import { MAX_AVATAR_BYTES } from '@sylvie/types';

import { AuthGate } from '@/components/auth-gate';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/input';
import { StackHeader } from '@/components/ui/screen';
import { useUpdateProfile, useUploadAvatar } from '@/hooks/mutations';
import { useAuth } from '@/hooks/use-auth';
import { toast } from '@/stores/toast';
import { AVATAR_GRADIENTS, colors, radius, spacing } from '@/theme';
import { imageMimeType } from '@/utils/format';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

/** 编辑资料：8 套预设渐变色卡 + 自定义头像上传（jpg/png/webp ≤2MB）+ 昵称修改。 */
export default function EditProfileScreen() {
  return (
    <View style={styles.root}>
      <StackHeader title="编辑资料" />
      <AuthGate>
        <EditProfileContent />
      </AuthGate>
    </View>
  );
}

function EditProfileContent() {
  const router = useRouter();
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();

  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(
    user && user.avatarType === 0 ? user.avatarIndex : null,
  );
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const previewUser =
    selectedPreset !== null
      ? {
          nickname: nickname.trim() || user.nickname,
          avatarType: 0 as const,
          avatarIndex: selectedPreset,
          avatarUrl: null,
        }
      : user;

  const handlePickAvatar = async () => {
    if (uploadAvatar.isPending) {
      return;
    }
    let asset: ImagePicker.ImagePickerAsset | undefined;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        exif: false,
      });
      if (result.canceled) {
        return;
      }
      asset = result.assets[0];
    } catch {
      toast('无法打开相册，请检查系统权限', 'error');
      return;
    }
    if (!asset) {
      return;
    }
    const mime = (asset.mimeType ?? (asset.fileName ? imageMimeType(asset.fileName) : 'image/jpeg')).toLowerCase();
    if (!ALLOWED_MIME.includes(mime)) {
      toast('仅支持 jpg / png / webp 格式', 'error');
      return;
    }
    if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
      toast('头像大小不能超过 2MB', 'error');
      return;
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const name = asset.fileName ?? `avatar.${ext}`;
    try {
      await uploadAvatar.mutateAsync({ uri: asset.uri, name, type: mime });
      setSelectedPreset(null);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const handleSave = async () => {
    if (updateProfile.isPending) {
      return;
    }
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError('昵称不能为空');
      return;
    }
    if (Array.from(trimmed).length > 16) {
      setError('昵称最多 16 个字符');
      return;
    }
    setError(null);

    const payload: { nickname: string; avatarType?: 0 | 1; avatarIndex?: number } = {
      nickname: trimmed,
    };
    if (selectedPreset !== null) {
      payload.avatarType = 0;
      payload.avatarIndex = selectedPreset;
    }

    const avatarUnchanged =
      selectedPreset === null ||
      (user.avatarType === 0 && user.avatarIndex === selectedPreset);
    if (trimmed === user.nickname && avatarUnchanged) {
      toast('资料未修改', 'info');
      router.back();
      return;
    }

    try {
      await updateProfile.mutateAsync(payload);
      router.back();
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.previewCard}>
        <UserAvatar user={previewUser} size={88} />
        <Text style={styles.previewName} numberOfLines={1}>
          {nickname.trim() || user.nickname}
        </Text>
        <Text style={styles.previewHint}>
          {selectedPreset !== null ? '使用预设色卡头像' : '使用自定义头像'}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>预设色卡</Text>
      <View style={styles.panel}>
        <View style={styles.presetGrid}>
          {AVATAR_GRADIENTS.map((pair, index) => {
            const active = selectedPreset === index;
            return (
              <Pressable
                key={index}
                onPress={() => setSelectedPreset(index)}
                accessibilityRole="button"
                accessibilityLabel={`预设头像 ${index + 1}`}
                accessibilityState={{ selected: active }}
                style={[styles.presetItem, active && styles.presetItemActive]}
              >
                <LinearGradient
                  colors={[pair[0], pair[1]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.presetGradient}
                >
                  {active ? (
                    <View style={styles.checkCircle}>
                      <Check size={13} color={colors.white} strokeWidth={3} />
                    </View>
                  ) : null}
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>

        <Button
          label={uploadAvatar.isPending ? '上传中…' : '上传自定义头像'}
          variant="outline"
          size="md"
          fullWidth
          loading={uploadAvatar.isPending}
          icon={<ImageUp size={15} color={colors.text1} />}
          onPress={() => {
            void handlePickAvatar();
          }}
          style={{ marginTop: 16 }}
        />
        <Text style={styles.uploadHint}>
          支持 jpg / png / webp，大小不超过 2MB；上传成功后可随时切回预设色卡。
        </Text>
      </View>

      <Text style={styles.sectionTitle}>基本信息</Text>
      <View style={styles.panel}>
        <View style={styles.form}>
          <FormInput
            label="昵称"
            value={nickname}
            onChangeText={(value) => {
              setNickname(value);
              setError(null);
            }}
            placeholder="1–16 个字符"
            maxLength={16}
            error={error}
            hint="1–16 个字符，保存后同步更新头像与评论显示。"
          />
          <FormInput
            label="邮箱"
            value={user.email}
            editable={false}
            hint="登录账号，暂不支持修改。"
          />
        </View>
      </View>

      <Button
        label={updateProfile.isPending ? '保存中…' : '保存资料'}
        size="lg"
        fullWidth
        loading={updateProfile.isPending}
        onPress={() => {
          void handleSave();
        }}
        style={{ marginTop: 22 }}
      />
      <Button
        label="取消"
        variant="ghost"
        size="md"
        fullWidth
        onPress={() => router.back()}
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 18,
    paddingBottom: 40,
  },
  previewCard: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  previewName: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
    maxWidth: '80%',
  },
  previewHint: {
    color: colors.text3,
    fontSize: 11.5,
  },
  sectionTitle: {
    color: colors.text3,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 16,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  presetItem: {
    width: 60,
    height: 60,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
  },
  presetItemActive: {
    borderColor: colors.white,
  },
  presetGradient: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  uploadHint: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
  },
  form: {
    gap: 14,
  },
});

