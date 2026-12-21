import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Globe, Server, X, XCircle } from 'lucide-react-native';

import { checkServerHealth, type HealthResult } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/badges';
import { FormInput } from '@/components/ui/input';
import { useAuthStore } from '@/stores/auth';
import {
  DEFAULT_API_BASE_URL,
  normalizeBaseUrl,
  useServerConfigStore,
} from '@/stores/server-config';
import { toast } from '@/stores/toast';
import { colors, radius } from '@/theme';

interface ServerConfigModalProps {
  visible: boolean;
  onClose: () => void;
}

const PRESETS = [
  { label: '雷电模拟器', url: 'http://172.16.1.2:3100' },
  { label: '标准模拟器', url: 'http://10.0.2.2:3100' },
  { label: 'adb reverse', url: 'http://127.0.0.1:3100' },
];

/** 服务器地址设置（登录页与「设置」共用）：测试连接 + 保存 + 恢复默认。 */
export function ServerConfigModal({ visible, onClose }: ServerConfigModalProps) {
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
        {visible ? <ServerConfigSheet onClose={onClose} /> : null}
      </Pressable>
    </Modal>
  );
}

function ServerConfigSheet({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const currentUrl = useServerConfigStore((state) => state.apiBaseUrl);
  const setApiBaseUrl = useServerConfigStore((state) => state.setApiBaseUrl);
  const clearAuth = useAuthStore((state) => state.clear);

  // 弹层每次打开都会重新挂载，初始化即使用当前保存的地址。
  const [input, setInput] = useState(currentUrl);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<HealthResult | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await checkServerHealth(normalizeBaseUrl(input)));
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    const normalized = normalizeBaseUrl(input);
    const changed = normalized !== currentUrl;
    setApiBaseUrl(normalized);
    if (changed) {
      void clearAuth();
      queryClient.clear();
      toast('服务器地址已保存，请重新登录', 'success');
    } else {
      toast('服务器地址未变化', 'info');
    }
    onClose();
  };

  return (
    <Pressable
      style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}
      onPress={() => undefined}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Server size={18} color={colors.brand2} strokeWidth={2} />
          <Text style={styles.title}>服务器设置</Text>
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

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.description}>
          填写 API 服务地址（协议 + 主机 + 端口，无需带 /api）。保存后登录态会重置。
        </Text>

        <FormInput
          label="API 地址"
          value={input}
          onChangeText={(value) => {
            setInput(value);
            setResult(null);
          }}
          placeholder="http://172.16.1.2:3100"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          containerStyle={{ marginTop: 12 }}
          hint={`默认：${DEFAULT_API_BASE_URL}`}
        />

        <View style={styles.presets}>
          {PRESETS.map((preset) => (
            <Chip
              key={preset.url}
              label={preset.label}
              tone={input === preset.url ? 'brand' : 'gray'}
              onPress={() => {
                setInput(preset.url);
                setResult(null);
              }}
            />
          ))}
        </View>

        <View style={styles.testRow}>
          <Button
            label="测试连接"
            variant="outline"
            size="sm"
            onPress={() => {
              void handleTest();
            }}
            loading={testing}
            icon={<Globe size={14} color={colors.text1} />}
          />
          {result ? (
            <View style={styles.resultRow}>
              {result.ok ? (
                <CheckCircle2 size={15} color={colors.success} strokeWidth={2} />
              ) : (
                <XCircle size={15} color={colors.brand2} strokeWidth={2} />
              )}
              <Text
                style={[
                  styles.resultText,
                  { color: result.ok ? colors.success : colors.brand2 },
                ]}
              >
                {result.ok
                  ? `连接成功 · ${result.latencyMs}ms${result.detail ? ` · ${result.detail}` : ''}`
                  : result.message}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.notes}>
          <Text style={styles.note}>· 雷电模拟器访问宿主机默认使用 172.16.1.2（NAT 网关）。</Text>
          <Text style={styles.note}>
            · 真机请填写电脑局域网 IP（与手机同一 Wi-Fi），或 USB 连接后执行 adb reverse tcp:3100
            tcp:3100 并使用 127.0.0.1。
          </Text>
          <Text style={styles.note}>· 本地联调为 HTTP，已通过 config plugin 允许明文流量。</Text>
        </View>

        <View style={styles.actions}>
          <Button
            label="恢复默认"
            variant="outline"
            size="md"
            onPress={() => {
              setInput(DEFAULT_API_BASE_URL);
              setResult(null);
            }}
            style={{ flex: 1 }}
          />
          <Button label="保存" size="md" onPress={handleSave} style={{ flex: 1 }} />
        </View>
        {testing ? <ActivityIndicator style={{ display: 'none' }} /> : null}
      </ScrollView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface2,
  },
  description: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 4,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  testRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  resultText: {
    fontSize: 12,
    flexShrink: 1,
    lineHeight: 17,
  },
  notes: {
    marginTop: 14,
    gap: 5,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 12,
  },
  note: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
});
