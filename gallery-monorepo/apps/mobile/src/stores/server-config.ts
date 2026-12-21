/**
 * 服务器配置：API 地址可在应用内修改并持久化到 AsyncStorage。
 *
 * 默认值优先读取构建时环境变量 `EXPO_PUBLIC_API_BASE_URL`；未配置时使用
 * 雷电模拟器访问宿主机（NAT 网关 172.16.1.2）的本地开发地址。
 * 真机 / 其它模拟器可在登录页或「设置」中改成局域网 IP，或配合 `adb reverse` 使用 127.0.0.1。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_API_BASE_URL, normalizeBaseUrl } from '@/utils/url';

export { DEFAULT_API_BASE_URL, normalizeBaseUrl };

interface ServerConfigState {
  apiBaseUrl: string;
  hydrated: boolean;
  setApiBaseUrl: (url: string) => void;
  resetApiBaseUrl: () => void;
  markHydrated: () => void;
}

export const useServerConfigStore = create<ServerConfigState>()(
  persist(
    (set) => ({
      apiBaseUrl: DEFAULT_API_BASE_URL,
      hydrated: false,
      setApiBaseUrl: (url) => set({ apiBaseUrl: normalizeBaseUrl(url) }),
      resetApiBaseUrl: () => set({ apiBaseUrl: DEFAULT_API_BASE_URL }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'sylvie:server-config',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ apiBaseUrl: state.apiBaseUrl }),
      onRehydrateStorage: () => (state) => {
        state?.markHydrated();
      },
    },
  ),
);
