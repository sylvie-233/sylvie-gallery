import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LogIn } from 'lucide-react-native';

import { EmptyState, ErrorPanel, Skeleton } from '@/components/ui/feedback';
import { useAuth } from '@/hooks/use-auth';
import { colors, radius, spacing } from '@/theme';

interface AuthGateProps {
  children: ReactNode;
  title?: string;
  text?: string;
}

/**
 * 登录守卫：未初始化 / 校验中展示骨架；校验失败给重试；未登录展示引导空态；
 * 已登录渲染子内容。
 */
export function AuthGate({
  children,
  title = '登录后继续',
  text = '登录后可查看个人资料、通知、收藏与购买记录。',
}: AuthGateProps) {
  const router = useRouter();
  const { user, hydrated, loading, authError, retryMe, logout } = useAuth();

  if (!hydrated || loading) {
    return (
      <View style={styles.container}>
        <Skeleton height={128} radius={14} />
        <Skeleton height={280} radius={14} style={{ marginTop: 16 }} />
      </View>
    );
  }

  if (!user && authError) {
    return (
      <View style={styles.container}>
        <ErrorPanel
          title="登录状态校验失败"
          message={authError.message}
          onRetry={retryMe}
        />
        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <EmptyState
            icon={LogIn}
            title="也可以重新登录"
            actionLabel="重新登录"
            onAction={() => {
              void logout();
              router.push('/login');
            }}
          />
        </View>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.panel}>
          <EmptyState
            icon={LogIn}
            title={title}
            text={text}
            actionLabel="登录 / 注册"
            onAction={() => router.push('/login')}
          />
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.pageX,
    paddingTop: 20,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
  },
});
