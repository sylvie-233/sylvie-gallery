import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';

import { LogoMark } from '@/components/ui/logo';
import { colors, radius } from '@/theme';

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** 卡片下方附加内容（如登录页的服务器地址入口）。 */
  belowCard?: ReactNode;
}

/** 登录 / 注册共用外壳：品牌块 + 表单卡片 + 返回按钮 + 键盘避让。 */
export function AuthScreen({ title, subtitle, children, footer, belowCard }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding" enabled={false}>
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,45,85,0.18)', 'rgba(11,11,14,0)']}
        style={styles.glow}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
        >
          <ChevronLeft size={24} color={colors.text1} strokeWidth={2} />
        </Pressable>

        <View style={styles.brand}>
          <LogoMark size={50} />
          <Text style={styles.brandName}>希尔薇图集</Text>
          <Text style={styles.brandSlogan}>高清写真 · 每日更新</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <View style={styles.body}>{children}</View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>

        {belowCard ? <View style={styles.belowCard}>{belowCard}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  backButton: {
    alignSelf: 'flex-start',
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  brand: {
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 24,
  },
  brandName: {
    color: colors.text1,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  brandSlogan: {
    color: colors.text3,
    fontSize: 12.5,
    letterSpacing: 0.4,
  },
  card: {
    borderRadius: radius.modal,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    padding: 20,
  },
  title: {
    color: colors.text1,
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.text3,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 5,
  },
  body: {
    marginTop: 18,
    gap: 14,
  },
  footer: {
    marginTop: 18,
  },
  belowCard: {
    marginTop: 18,
    alignItems: 'center',
  },
});
