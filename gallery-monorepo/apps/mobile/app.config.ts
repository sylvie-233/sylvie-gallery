import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * 希尔薇图集 · Android 客户端（Expo CNG）。
 *
 * 原生能力通过 config plugin 与本地 Expo Module 注入，`android/` 目录由
 * `expo prebuild` 生成、不提交、不手改。Gradle / Maven 国内镜像由
 * `plugins/withAndroidMirrors` 在 prebuild 阶段写入生成的工程。
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: '希尔薇图集',
  slug: 'sylvie-gallery',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'sylvie',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0b0b0e',
  android: {
    package: 'com.sylvie.gallery',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: '#0b0b0e',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    softwareKeyboardLayoutMode: 'resize',
    permissions: ['INTERNET'],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 168,
        resizeMode: 'contain',
        backgroundColor: '#0b0b0e',
        dark: {
          image: './assets/splash-icon.png',
          backgroundColor: '#0b0b0e',
        },
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: '允许希尔薇图集访问相册，以便选择自定义头像。',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // 本地联调 API 使用 http://<host>:3100，需允许明文流量；生产请改用 HTTPS。
          usesCleartextTraffic: true,
        },
      },
    ],
    './plugins/withAndroidMirrors',
  ],
  experiments: {
    typedRoutes: true,
  },
});
