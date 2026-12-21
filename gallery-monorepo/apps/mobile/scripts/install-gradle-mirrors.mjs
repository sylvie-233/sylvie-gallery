#!/usr/bin/env node
/**
 * 把 Gradle 国内镜像初始化脚本安装到 ~/.gradle/init.d/。
 * Expo 的 includeBuild（RN / Expo Gradle 插件）拥有独立的 settings 与仓库声明，
 * 通过全局 init 脚本可以统一让它们走国内镜像，显著加快首次配置与构建。
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'gradle-china-mirrors.init.gradle');
const gradleHome = process.env.GRADLE_USER_HOME || join(homedir(), '.gradle');
const initDir = join(gradleHome, 'init.d');
const target = join(initDir, 'sylvie-china-mirrors.gradle');

if (!existsSync(source)) {
  console.error(`找不到镜像脚本：${source}`);
  process.exit(1);
}

mkdirSync(initDir, { recursive: true });
copyFileSync(source, target);
console.log(`已安装 Gradle 国内镜像脚本：${target}`);
