import { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';

import { ApiError } from '@/api/client';
import { ConfirmHost, ToastHost } from '@/components/ui/feedback';
import { useAuthStore } from '@/stores/auth';
import { useServerConfigStore } from '@/stores/server-config';
import { colors } from '@/theme';

// 启动时保持原生启动屏，待会话与服务器配置水合后再隐藏，避免闪白。
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
void SystemUI.setBackgroundColorAsync(colors.bg).catch(() => undefined);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 1;
      },
    },
    mutations: { retry: 0 },
  },
});

export default function RootLayout() {
  const hydrated = useAuthStore((state) => state.hydrated);
  const hydrate = useAuthStore((state) => state.hydrate);
  const serverHydrated = useServerConfigStore((state) => state.hydrated);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && serverHydrated) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hydrated, serverHydrated]);

  // 从支付宝收银台等外部应用返回时，刷新用户资料（会员状态 / 积分）。
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active');
      if (status === 'active' && useAuthStore.getState().token) {
        void queryClient.invalidateQueries({ queryKey: ['me'] });
        void queryClient.invalidateQueries({ queryKey: ['checkin'] });
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QueryClientProvider client={queryClient}>
          <View style={styles.root}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: 'slide_from_right',
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
              <Stack.Screen name="login" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="register" />
              <Stack.Screen name="album/[id]" />
              <Stack.Screen name="author/[id]" />
              <Stack.Screen name="authors/index" />
              <Stack.Screen name="profile/index" />
              <Stack.Screen name="profile/edit" />
              <Stack.Screen name="favorites" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="purchases" />
              <Stack.Screen name="settings" />
            </Stack>
            <ToastHost />
            <ConfirmHost />
          </View>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
