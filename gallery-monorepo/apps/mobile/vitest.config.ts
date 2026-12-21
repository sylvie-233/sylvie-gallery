/**
 * 移动端纯逻辑单元测试配置：Node 环境，测试集中在 `tests/`，目录结构镜像 `src/`。
 * 只覆盖不依赖 React Native 运行时的工具函数；页面与原生能力通过模拟器验收。
 */
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
