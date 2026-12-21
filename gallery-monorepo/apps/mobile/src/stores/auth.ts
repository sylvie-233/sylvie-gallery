/**
 * 登录态存储：JWT 保存在 expo-secure-store（与 Web 的 `sylvie_token` 语义一致），
 * 用户资料同时缓存到 AsyncStorage，冷启动时先展示缓存资料再由 /api/auth/me 校验刷新，
 * 避免刷新瞬间闪现游客态；401 时由 useAuth 清理。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserProfile } from '@sylvie/types';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const TOKEN_KEY = 'sylvie_token';
const PROFILE_KEY = 'sylvie:profile';

interface AuthState {
  token: string | null;
  profile: UserProfile | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (token: string, profile: UserProfile) => Promise<void>;
  setProfile: (profile: UserProfile | null) => void;
  clear: () => Promise<void>;
}

let hydratePromise: Promise<void> | null = null;

function parseCachedProfile(raw: string | null): UserProfile | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as UserProfile;
    return parsed && typeof parsed.id === 'number' && typeof parsed.email === 'string'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  token: null,
  profile: null,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) {
      return Promise.resolve();
    }
    if (!hydratePromise) {
      hydratePromise = (async () => {
        try {
          const [token, cachedProfile] = await Promise.all([
            SecureStore.getItemAsync(TOKEN_KEY).catch(() => null),
            AsyncStorage.getItem(PROFILE_KEY).catch(() => null),
          ]);
          set({
            token: token ?? null,
            profile: token ? parseCachedProfile(cachedProfile) : null,
            hydrated: true,
          });
        } catch {
          set({ token: null, profile: null, hydrated: true });
        }
      })();
    }
    return hydratePromise;
  },

  setSession: async (token, profile) => {
    set({ token, profile, hydrated: true });
    await Promise.allSettled([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile)),
    ]);
  },

  setProfile: (profile) => {
    set({ profile });
    if (profile) {
      void AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile)).catch(() => undefined);
    } else {
      void AsyncStorage.removeItem(PROFILE_KEY).catch(() => undefined);
    }
  },

  clear: async () => {
    set({ token: null, profile: null, hydrated: true });
    await Promise.allSettled([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      AsyncStorage.removeItem(PROFILE_KEY),
    ]);
  },
}));
