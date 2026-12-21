import { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import {
  BookOpen,
  ChevronRight,
  Copy,
  FileDown,
  Info,
  LogOut,
  Server,
  Smartphone,
} from 'lucide-react-native';

import { UserAvatar } from '@/components/ui/avatar';
import { RoleBadge } from '@/components/ui/badges';
import { Button } from '@/components/ui/button';
import { StackHeader } from '@/components/ui/screen';
import { ServerConfigModal } from '@/components/server-config-modal';
import { useAuth } from '@/hooks/use-auth';
import { confirm } from '@/stores/confirm';
import { useServerConfigStore } from '@/stores/server-config';
import { toast } from '@/stores/toast';
import { colors, radius, spacing } from '@/theme';

/** 设置：服务器地址、账号、关于信息与本地原生模块说明。 */
export default function SettingsScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const apiBaseUrl = useServerConfigStore((state) => state.apiBaseUrl);
  const [serverOpen, setServerOpen] = useState(false);

  const copyBaseUrl = async () => {
    await Clipboard.setStringAsync(apiBaseUrl);
    toast('API 地址已复制', 'success');
  };

  const openDocs = async () => {
    try {
      await Linking.openURL(`${apiBaseUrl}/api/docs`);
    } catch {
      toast('无法打开接口文档', 'error');
    }
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: '退出登录？',
      text: '退出后本地解锁记录会保留，下次登录仍可继续查看。',
      okText: '退出登录',
    });
    if (!ok) {
      return;
    }
    await logout();
    toast('已退出登录', 'success');
    router.navigate('/');
  };

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={styles.root}>
      <StackHeader title="设置" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>服务器</Text>
        <View style={styles.panel}>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <Server size={17} color={colors.brand2} strokeWidth={2} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowLabel}>API 地址</Text>
              <Text style={styles.rowValue} selectable>
                {apiBaseUrl}
              </Text>
              <Text style={styles.rowHint}>
                雷电模拟器默认 172.16.1.2:3100；真机请改为电脑局域网 IP，或 adb reverse 后使用 127.0.0.1。
              </Text>
            </View>
          </View>
          <View style={styles.buttonRow}>
            <Button
              label="修改地址"
              variant="outline"
              size="sm"
              onPress={() => setServerOpen(true)}
              style={{ flex: 1 }}
            />
            <Button
              label="复制地址"
              variant="outline"
              size="sm"
              onPress={() => {
                void copyBaseUrl();
              }}
              icon={<Copy size={13} color={colors.text1} />}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>账号</Text>
        <View style={styles.panel}>
          {user ? (
            <>
              <Pressable
                onPress={() => router.push('/profile')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
              >
                <UserAvatar user={user} size={42} />
                <View style={styles.rowBody}>
                  <View style={styles.nameRow}>
                    <Text style={styles.accountName} numberOfLines={1}>
                      {user.nickname}
                    </Text>
                    <RoleBadge role={user.effectiveRole} compact />
                  </View>
                  <Text style={styles.rowValue} numberOfLines={1}>
                    {user.email}
                  </Text>
                  <Text style={styles.rowHint}>
                    {user.isVip
                      ? `付费会员 · 有效期至 ${user.vipExpireAt?.slice(0, 10) ?? '—'}`
                      : `注册会员 · 解锁积分 ${user.points} 分`}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.text3} strokeWidth={2} />
              </Pressable>
              <View style={styles.divider} />
              <Pressable
                onPress={() => {
                  void handleLogout();
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.75 }]}
              >
                <LogOut size={16} color={colors.danger} strokeWidth={2} />
                <Text style={[styles.menuLabel, { color: colors.danger }]}>退出登录</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.guestRow}>
              <Text style={styles.rowHint}>当前未登录，登录后可同步收藏、订阅与购买记录。</Text>
              <Button
                label="登录 / 注册"
                size="sm"
                onPress={() => router.push('/login')}
                style={{ marginTop: 10 }}
              />
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>关于</Text>
        <View style={styles.panel}>
          <InfoRow
            icon={<Smartphone size={16} color={colors.text2} strokeWidth={2} />}
            label="应用"
            value={`希尔薇图集 · Android ${version}`}
          />
          <View style={styles.divider} />
          <Pressable
            onPress={() => {
              void openDocs();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.75 }]}
          >
            <BookOpen size={16} color={colors.text2} strokeWidth={2} />
            <Text style={styles.menuLabel}>接口文档（Scalar）</Text>
            <Text style={styles.menuValue} numberOfLines={1}>
              /api/docs
            </Text>
            <ChevronRight size={15} color={colors.text3} strokeWidth={2} />
          </Pressable>
          <View style={styles.divider} />
          <InfoRow
            icon={<FileDown size={16} color={colors.text2} strokeWidth={2} />}
            label="原生模块"
            value="SylvieFileKit · 保存到下载 / 相册"
          />
          <View style={styles.divider} />
          <InfoRow
            icon={<Info size={16} color={colors.text2} strokeWidth={2} />}
            label="版权"
            value="© 2020-2026 希尔薇图集. All rights reserved."
          />
        </View>


        <Text style={styles.footnote}>希尔薇图集 · 所有图集均由管理员统一发布</Text>
      </ScrollView>

      <ServerConfigModal visible={serverOpen} onClose={() => setServerOpen(false)} />
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  multiline = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue} numberOfLines={multiline ? undefined : 2}>
          {value}
        </Text>
      </View>
    </View>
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
  sectionTitle: {
    color: colors.text3,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 18,
    paddingHorizontal: 2,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  rowIcon: {
    width: 24,
    alignItems: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowLabel: {
    color: colors.text2,
    fontSize: 12.5,
    fontWeight: '600',
  },
  rowValue: {
    color: colors.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  rowHint: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 17,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountName: {
    color: colors.text1,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  menuLabel: {
    color: colors.text1,
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1,
  },
  menuValue: {
    color: colors.text3,
    fontSize: 12,
    maxWidth: 160,
  },
  guestRow: {
    paddingVertical: 6,
  },
  footnote: {
    marginTop: 24,
    color: colors.text3,
    fontSize: 11.5,
    textAlign: 'center',
  },
});
