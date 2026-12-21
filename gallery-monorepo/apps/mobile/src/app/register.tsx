import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';

import { authApi } from '@/api/endpoints';
import { AuthScreen } from '@/components/auth-screen';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { toast } from '@/stores/toast';
import { colors } from '@/theme';
import { errorMessage } from '@/utils/format';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 注册页：昵称 + 邮箱 + 密码 + 邮箱验证码（60s 倒计时，换邮箱需重新获取）。 */
export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sentEmail, setSentEmail] = useState('');
  const [codeExpireAt, setCodeExpireAt] = useState(0);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }
    const timer = setTimeout(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSendCode = async () => {
    if (sending || countdown > 0) {
      return;
    }
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('邮箱格式不正确');
      return;
    }
    setError(null);
    setSending(true);
    try {
      const result = await authApi.sendCode(trimmedEmail);
      setSentEmail(trimmedEmail.toLowerCase());
      setCodeExpireAt(Date.now() + result.expiresIn * 1000);
      setCountdown(60);
      toast('验证码已发送，请查收邮箱', 'success');
    } catch (err) {
      const message = errorMessage(err, '验证码发送失败，请稍后重试');
      setError(message);
      toast(message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }
    const trimmedEmail = email.trim();
    const trimmedNickname = nickname.trim();
    const trimmedCode = code.trim();

    // 校验顺序与规格一致：邮箱格式 → 密码长度 → 昵称 → 验证码是否获取/过期 → 验证码格式。
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('邮箱格式不正确');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }
    if (password.length > 64) {
      setError('密码最多 64 位');
      return;
    }
    if (!trimmedNickname) {
      setError('昵称不能为空');
      return;
    }
    if (Array.from(trimmedNickname).length > 16) {
      setError('昵称最多 16 个字符');
      return;
    }
    if (!sentEmail) {
      setError('请先获取邮箱验证码');
      return;
    }
    if (sentEmail !== trimmedEmail.toLowerCase()) {
      setError('邮箱已变更，请重新获取验证码');
      return;
    }
    if (codeExpireAt > 0 && Date.now() > codeExpireAt) {
      setError('验证码已过期，请重新获取');
      return;
    }
    if (trimmedCode.length < 4 || trimmedCode.length > 8) {
      setError('验证码格式不正确');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await register({
        nickname: trimmedNickname,
        email: trimmedEmail,
        password,
        code: trimmedCode,
      });
      toast('注册成功，已自动登录', 'success');
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    } catch (err) {
      const message = errorMessage(err, '注册失败，请稍后重试');
      setError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen
      title="创建账号"
      subtitle="邮箱注册即可获得注册会员权益，每日签到领取解锁积分。"
      footer={
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>已有账号？</Text>
          <Pressable
            onPress={() => router.replace('/login')}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.footerLink}>去登录</Text>
          </Pressable>
        </View>
      }
    >
      <FormInput
        label="昵称"
        value={nickname}
        onChangeText={(value) => {
          setNickname(value);
          setError(null);
        }}
        placeholder="1–16 个字符"
        maxLength={16}
        returnKeyType="next"
      />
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
        placeholder="至少 6 位"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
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
      <FormInput
        label="邮箱验证码"
        value={code}
        onChangeText={(value) => {
          setCode(value);
          setError(null);
        }}
        placeholder="6 位验证码"
        keyboardType="number-pad"
        maxLength={8}
        returnKeyType="done"
        onSubmitEditing={() => {
          void handleSubmit();
        }}
        right={
          <Button
            label={countdown > 0 ? `重新获取(${countdown}s)` : sending ? '发送中…' : '获取验证码'}
            variant="outline"
            size="sm"
            disabled={countdown > 0 || sending}
            onPress={() => {
              void handleSendCode();
            }}
            style={styles.codeButton}
            textStyle={styles.codeButtonText}
          />
        }
        hint="验证码将发送至邮箱，10 分钟内有效，仅可使用一次。"
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Button
        label={submitting ? '注册中…' : '注册并登录'}
        size="lg"
        fullWidth
        loading={submitting}
        onPress={() => {
          void handleSubmit();
        }}
        style={{ marginTop: 2 }}
      />
    </AuthScreen>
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
  codeButton: {
    height: 30,
    paddingHorizontal: 10,
    marginRight: -4,
  },
  codeButtonText: {
    fontSize: 12,
  },
  errorText: {
    color: colors.brand2,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: -4,
  },
});
