import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Server } from 'lucide-react-native';

import { ApiError } from '@/api/client';
import { AuthScreen } from '@/components/auth-screen';
import { ServerConfigModal } from '@/components/server-config-modal';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { useServerConfigStore } from '@/stores/server-config';
import { toast } from '@/stores/toast';
import { colors } from '@/theme';
import { errorMessage } from '@/utils/format';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 登录页：邮箱 + 密码，底部提供服务器地址设置入口。 */
export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const apiBaseUrl = useServerConfigStore((state) => state.apiBaseUrl);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('邮箱格式不正确');
      return;
    }
    if (!password) {
      setError('请输入密码');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      toast('登录成功', 'success');
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : errorMessage(err, '登录失败，请稍后重试');
      setError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <>
      <AuthScreen
        belowCard={
          <Pressable
            onPress={() => setServerOpen(true)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.serverLink, pressed && { opacity: 0.75 }]}
          >
            <Server size={13} color={colors.text3} strokeWidth={2} />
            <Text style={styles.serverLinkText} numberOfLines={1}>
              服务器：{apiBaseUrl} · 点击修改
            </Text>
          </Pressable>
        }
        title="欢迎回来"
        subtitle="登录后可收藏、订阅作者、用解锁积分查看完整图集。"
        footer={
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>还没有账号？</Text>
            <Pressable
              onPress={() => router.replace('/register')}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.footerLink}>立即注册</Text>
            </Pressable>
          </View>
        }
      >
        <FormInput
          label="邮箱"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError(null);
          }}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <FormInput
          label="密码"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
          }}
          placeholder="请输入密码"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => {
            void handleSubmit();
          }}
          right={
            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? '隐藏密码' : '显示密码'}
            >
              {showPassword ? (
                <EyeOff size={17} color={colors.text3} strokeWidth={2} />
              ) : (
                <Eye size={17} color={colors.text3} strokeWidth={2} />
              )}
            </Pressable>
          }
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Button
          label={submitting ? '登录中…' : '登录'}
          size="lg"
          fullWidth
          loading={submitting}
          onPress={() => {
            void handleSubmit();
          }}
          style={{ marginTop: 2 }}
        />
      </AuthScreen>

      <ServerConfigModal visible={serverOpen} onClose={() => setServerOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  footerText: {
    color: colors.text3,
    fontSize: 13,
  },
  footerLink: {
    color: colors.brand2,
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    color: colors.brand2,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: -4,
  },
  serverLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  serverLinkText: {
    color: colors.text3,
    fontSize: 11.5,
    flexShrink: 1,
  },
});
