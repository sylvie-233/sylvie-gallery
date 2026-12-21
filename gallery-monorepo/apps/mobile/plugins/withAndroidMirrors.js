/**
 * Config plugin：把 Gradle / Maven 仓库切换为国内镜像，并做基础构建优化。
 *
 * 生成的 android/ 目录由 `expo prebuild` 产出，不提交、不手改；本插件在 prebuild
 * 阶段改写以下内容：
 *   1. settings.gradle：pluginManagement.repositories 前置国内镜像；
 *   2. build.gradle：buildscript / allprojects 的 repositories 替换为国内镜像（保留官方仓库兜底）；
 *   3. gradle-wrapper.properties：Gradle 发行包下载地址改为腾讯云镜像；
 *   4. gradle.properties：加快本地构建（缓存、并行、内存、精简 ABI）；
 *   5. 写出 gradle/china-mirrors.init.gradle，供 includeBuild 使用（见 scripts/install-gradle-mirrors.mjs）；
 *   6. Windows 长路径：为 app 与 Android library 指定 SDK 中已安装的 CMake 4.x（Ninja 1.12+）。
 */
const fs = require('node:fs');
const path = require('node:path');
const {
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withProjectBuildGradle,
  withSettingsGradle,
} = require('expo/config-plugins');

const MIRRORS = [
  'https://maven.aliyun.com/repository/google',
  'https://maven.aliyun.com/repository/public',
  'https://maven.aliyun.com/repository/central',
  'https://maven.aliyun.com/repository/gradle-plugin',
  'https://mirrors.cloud.tencent.com/nexus/repository/maven-public/',
  'https://repo.huaweicloud.com/repository/maven/',
];
const JITPACK = 'https://www.jitpack.io';

/** 生成 Groovy 的 maven { url = uri("...") } 片段。 */
function mavenBlock(url, indent = '    ') {
  return `${indent}maven { url = uri("${url}") }`;
}

function allMirrorBlocks(indent = '    ') {
  return [...MIRRORS, JITPACK].map((url) => mavenBlock(url, indent)).join('\n');
}

const SETTINGS_MARKER = '// >>> sylvie-china-mirrors (settings) >>>';
const BUILD_MARKER = '// >>> sylvie-china-mirrors (build) >>>';
const CMAKE_MARKER = '// >>> sylvie-cmake-version >>>';
const APP_CMAKE_MARKER = '// >>> sylvie-cmake-app >>>';

/**
 * Windows 下 pnpm 的 `.pnpm/...` 路径很深，`.cxx/.../prefab/...` 容易超过 260 字符；
 * SDK 自带的 CMake 3.22.1 所附 Ninja 1.10 不识别长路径，会反复判定 build.ninja 脏并循环
 * 重跑 CMake（ninja: error: manifest 'build.ninja' still dirty after 100 tries）。
 * 优先选用本机 SDK 中已安装的 CMake ≥ 4（自带 Ninja 1.12+，支持长路径）。
 */
function detectModernCmakeVersion() {
  if (process.platform !== 'win32') {
    return null;
  }
  const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdkRoot) {
    return null;
  }
  const compare = (a, b) => {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i += 1) {
      const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
      if (diff !== 0) {
        return diff;
      }
    }
    return 0;
  };
  try {
    const versions = fs
      .readdirSync(path.join(sdkRoot, 'cmake'))
      .filter((name) => /^\d+\.\d+\.\d+$/.test(name))
      .filter((name) => Number(name.split('.')[0]) >= 4)
      .sort(compare);
    return versions.at(-1) ?? null;
  } catch {
    return null;
  }
}

/** 改写 settings.gradle：pluginManagement 顶部插入国内镜像。 */
function patchSettingsGradle(contents) {
  if (contents.includes(SETTINGS_MARKER)) {
    return contents;
  }
  const repoBlock = [
    SETTINGS_MARKER,
    '  repositories {',
    allMirrorBlocks('    '),
    '    gradlePluginPortal()',
    '    google()',
    '    mavenCentral()',
    '  }',
    `  // <<< sylvie-china-mirrors <<<`,
  ].join('\n');

  if (contents.includes('pluginManagement {')) {
    return contents.replace(
      'pluginManagement {',
      `pluginManagement {\n${repoBlock}`,
    );
  }
  // 兜底：没有 pluginManagement 时补一个放在最前面。
  return `${SETTINGS_MARKER}\npluginManagement {\n  repositories {\n${allMirrorBlocks('    ')}\n    gradlePluginPortal()\n  }\n}\n\n${contents}`;
}

/** 按大括号配对定位 `repositories { ... }` 块（内部可能嵌套 `maven { ... }`）。 */
function findRepositoriesBlocks(contents) {
  const blocks = [];
  const pattern = /repositories\s*\{/g;
  let match;
  while ((match = pattern.exec(contents)) !== null) {
    const start = match.index;
    const openIndex = contents.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (let i = openIndex; i < contents.length; i += 1) {
      const ch = contents[i];
      if (ch === '{') {
        depth += 1;
      } else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end !== -1) {
      blocks.push({ start, end, text: contents.slice(start, end) });
    }
  }
  return blocks;
}

/** 改写根 build.gradle：把 repositories 块替换为国内镜像优先，并指定支持长路径的 CMake。 */
function patchProjectBuildGradle(contents) {
  let result = contents;
  if (!result.includes(BUILD_MARKER)) {
    const blocks = findRepositoriesBlocks(result);
    // 从后往前替换，避免位置偏移。
    for (let i = blocks.length - 1; i >= 0; i -= 1) {
      const block = blocks[i];
      if (!/google\(\)|mavenCentral\(\)/.test(block.text)) {
        continue;
      }
      const replacement = [
        'repositories {',
        BUILD_MARKER,
        allMirrorBlocks('    '),
        '    // 官方仓库保留为兜底，镜像命中时不会请求',
        '    google()',
        '    mavenCentral()',
        '  }',
      ].join('\n');
      result = `${result.slice(0, block.start)}${replacement}${result.slice(block.end)}`;
    }
  }

  const cmakeVersion = detectModernCmakeVersion();
  if (cmakeVersion && !result.includes(CMAKE_MARKER)) {
    const cmakeBlock = [
      CMAKE_MARKER,
      '// Windows 长路径：使用 SDK 中已安装的 CMake 4.x（Ninja 1.12+）避免 build.ninja 反复重跑。',
      'allprojects {',
      "  plugins.withId('com.android.library') {",
      '    android {',
      '      externalNativeBuild {',
      '        cmake {',
      `          version = '${cmakeVersion}'`,
      '        }',
      '      }',
      '    }',
      '  }',
      '}',
      '// <<< sylvie-cmake-version >>>',
    ].join('\n');
    result = `${result}\n${cmakeBlock}\n`;
  }
  return result;
}

/** 为 app 模块的 android {} 注入 CMake 版本（根 build.gradle 无法在 app 上设置，AGP 会报 too late）。 */
function patchAppBuildGradle(contents, cmakeVersion) {
  if (!cmakeVersion || contents.includes(APP_CMAKE_MARKER)) {
    return contents;
  }
  const match = /(^|\n)android\s*\{\n/.exec(contents);
  if (!match) {
    return contents;
  }
  const injection = [
    `${match[1]}android {`,
    `    ${APP_CMAKE_MARKER}`,
    '    externalNativeBuild {',
    '        cmake {',
    `            version = '${cmakeVersion}'`,
    '        }',
    '    }',
    '    // <<< sylvie-cmake-app <<<',
    '',
  ].join('\n');
  return contents.slice(0, match.index) + injection + contents.slice(match.index + match[0].length);
}

/** 改写 gradle-wrapper.properties：Gradle 发行包走腾讯云镜像。 */
function patchWrapperProperties(contents) {
  return contents.replace(/^distributionUrl=.*$/m, (line) => {
    const match = /gradle-([\d.]+)-bin\.zip/.exec(line);
    if (!match) {
      return line;
    }
    return `distributionUrl=https\\://mirrors.cloud.tencent.com/gradle/gradle-${match[1]}-bin.zip`;
  });
}

/** 规范化 gradle.properties 的内存与 ABI 设置。 */
function upsertProperty(items, key, value) {
  const existing = items.find((item) => item.type === 'property' && item.key === key);
  if (existing) {
    existing.value = value;
  } else {
    items.push({ type: 'property', key, value });
  }
}

module.exports = function withAndroidMirrors(config) {
  if (process.env.SYLVIE_GRADLE_MIRROR === 'off') {
    return config;
  }

  // 1) settings.gradle
  config = withSettingsGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy') {
      cfg.modResults.contents = patchSettingsGradle(cfg.modResults.contents);
    } else {
      throw new Error('withAndroidMirrors 仅支持 Groovy 版 settings.gradle');
    }
    return cfg;
  });

  // 2) root build.gradle
  const cmakeVersion = detectModernCmakeVersion();
  config = withProjectBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchProjectBuildGradle(cfg.modResults.contents);
    return cfg;
  });

  // 2.1) app/build.gradle：app 模块的 CMake 版本（根脚本对 application 插件设置会触发 too late）
  config = withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchAppBuildGradle(cfg.modResults.contents, cmakeVersion);
    return cfg;
  });

  // 3) gradle.properties
  config = withGradleProperties(config, (cfg) => {
    upsertProperty(cfg.modResults, 'org.gradle.jvmargs', '-Xmx4096m -XX:MaxMetaspaceSize=1024m');
    upsertProperty(cfg.modResults, 'org.gradle.caching', 'true');
    upsertProperty(cfg.modResults, 'org.gradle.parallel', 'true');
    // 仅打包主流真机 arm64 与模拟器 x86_64；本地调试可用
    // ORG_GRADLE_PROJECT_reactNativeArchitectures=x86_64 进一步提速。
    upsertProperty(cfg.modResults, 'reactNativeArchitectures', 'arm64-v8a,x86_64');
    return cfg;
  });

  // 4) wrapper 镜像 + 初始化脚本副本
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const androidRoot = cfg.modRequest.platformProjectRoot;
      const wrapperProps = path.join(
        androidRoot,
        'gradle',
        'wrapper',
        'gradle-wrapper.properties',
      );
      if (fs.existsSync(wrapperProps)) {
        const content = fs.readFileSync(wrapperProps, 'utf8');
        fs.writeFileSync(wrapperProps, patchWrapperProperties(content), 'utf8');
      }

      const initSrc = path.join(
        cfg.modRequest.projectRoot,
        'scripts',
        'gradle-china-mirrors.init.gradle',
      );
      const initDest = path.join(androidRoot, 'gradle', 'china-mirrors.init.gradle');
      if (fs.existsSync(initSrc)) {
        fs.mkdirSync(path.dirname(initDest), { recursive: true });
        fs.copyFileSync(initSrc, initDest);
      }
      return cfg;
    },
  ]);

  return config;
};
