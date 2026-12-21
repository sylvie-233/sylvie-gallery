# 希尔薇图集 · Android 客户端（Expo React Native）

与 `apps/web` 前台、`apps/api` 配对的原生 Android 应用：深色 + 玫红视觉语言、完整的图集浏览与会员/积分解锁流程，仅面向 Android（通过 Continuous Native Generation 生成原生工程，不手改 `android/`）。

## 应用截图（Release APK）

以下截图取自 Release APK（雷电模拟器 x86_64 / Android 14，干净演示数据），原始文件位于仓库 `docs/screenshots/android/`：

| 首页 | 图集 | 瀑布流 |
| --- | --- | --- |
| ![首页](../../../docs/screenshots/android/home.png) | ![图集](../../../docs/screenshots/android/albums.png) | ![瀑布流](../../../docs/screenshots/android/waterfall.png) |

| 标签云 | 图集预览（未解锁 · 水印） | 积分解锁 / 付费会员入口 |
| --- | --- | --- |
| ![标签云](../../../docs/screenshots/android/tags.png) | ![图集预览](../../../docs/screenshots/android/album-preview.png) | ![解锁入口](../../../docs/screenshots/android/album-lock.png) |

| 已解锁 · 视频与下载 | 全屏灯箱 | 会员中心 |
| --- | --- | --- |
| ![已解锁详情](../../../docs/screenshots/android/album-unlocked.png) | ![全屏灯箱](../../../docs/screenshots/android/lightbox.png) | ![会员中心](../../../docs/screenshots/android/membership.png) |

| 付费会员 | 个人中心 | 我的通知 |
| --- | --- | --- |
| ![付费会员](../../../docs/screenshots/android/membership-paid.png) | ![个人中心](../../../docs/screenshots/android/profile.png) | ![我的通知](../../../docs/screenshots/android/notifications.png) |

| 用户菜单 | 我的购买 | 登录（不展示演示信息） |
| --- | --- | --- |
| ![用户菜单](../../../docs/screenshots/android/user-menu.png) | ![我的购买](../../../docs/screenshots/android/purchases.png) | ![登录](../../../docs/screenshots/android/login.png) |

## 技术栈

| 领域 | 选型 |
|---|---|
| 框架 | Expo SDK 58（React Native 0.88 / React 19.3 / New Architecture） |
| 路由 | Expo Router 58（文件路由，`src/app/`；`expo-router/ui` 自定义顶部标签导航） |
| 语言 | TypeScript 6（strict、`noUncheckedIndexedAccess`、`verbatimModuleSyntax`） |
| 服务端状态 | TanStack Query 5（查询键携带 token / guest，与 Web 的 SWR key 口径一致） |
| 客户端状态 | Zustand 5（登录态、服务器地址、Toast、Confirm） |
| 列表 / 图片 / 视频 | `@shopify/flash-list` v2（含 masonry 瀑布流）、`expo-image`、`expo-video` |
| 动画 / 手势 | `react-native-reanimated` 4、`react-native-gesture-handler` 3（灯箱双击 / 捏合缩放） |
| 持久化 | `expo-secure-store`（JWT，`sylvie_token`）、`@react-native-async-storage/async-storage`（服务器地址） |
| 文件 / 媒体 | `expo-file-system`（流式下载 ZIP）、`expo-image-picker`（自定义头像）、本地 Expo Module `SylvieFileKit`（写入系统下载 / 相册） |
| 图标 | `lucide-react-native` + `react-native-svg`（与 Web 端 lucide 图标体系一致） |
| 构建 | Expo Prebuild（CNG）+ Gradle 9.4.1 / AGP 9 / Kotlin；Gradle 与 Maven 全链路国内镜像 |
| 测试 | Vitest 5（纯工具函数单测，`tests/` 镜像 `src/`） |

## 目录结构

```
apps/mobile/
├─ app.config.ts                 # Expo 配置（图标、权限、插件；不手改 android/）
├─ plugins/
│  └─ withAndroidMirrors.js      # Config Plugin：改写 Gradle/Maven 仓库为国内镜像、wrapper 镜像与构建参数
├─ scripts/
│  ├─ gradle-china-mirrors.init.gradle   # 覆盖 includeBuild（RN / Expo Gradle 插件）的镜像 init 脚本
│  ├─ install-gradle-mirrors.mjs         # 安装 init 脚本到 $GRADLE_USER_HOME/init.d
│  └─ generate-assets.ps1                # 生成「希」字渐变方块图标 / 启动图 / 单色图标
├─ modules/
│  └─ sylvie-file-kit/           # 本地 Expo Module（Android 原生能力，自动 Autolinking）
│     ├─ expo-module.config.json
│     ├─ android/…/SylvieFileKit.kt      # MediaStore 保存到「下载」/ 相册（API 29+ 免权限）
│     └─ src/…                           # TypeScript 包装（requireNativeModule）
├─ src/
│  ├─ app/                       # Expo Router 路由
│  │  ├─ _layout.tsx             # 根布局：QueryClient、SafeArea、Toast/Confirm、AppState 刷新
│  │  ├─ (tabs)/_layout.tsx      # 顶部品牌行 + 二级标签条 + 搜索框（expo-router/ui Tabs）
│  │  ├─ (tabs)/index.tsx        # 首页
│  │  ├─ (tabs)/albums.tsx       # 图集列表（排序 / 标签 / 关键词 / 分页）
│  │  ├─ (tabs)/waterfall.tsx    # 瀑布流（无限滚动，上限 48）
│  │  ├─ (tabs)/tags.tsx         # 标签云
│  │  ├─ (tabs)/membership.tsx   # 会员中心与支付
│  │  ├─ (tabs)/announcements.tsx# 公告
│  │  ├─ album/[id].tsx          # 图集详情（媒体、锁定区、下载、评论、其他作品）
│  │  ├─ author/[id].tsx         # 作者主页
│  │  ├─ authors/index.tsx       # 作者列表
│  │  ├─ profile/index.tsx       # 个人中心（签到、最近收藏、订阅作者）
│  │  ├─ profile/edit.tsx        # 编辑资料（色卡 / 自定义头像 / 昵称）
│  │  ├─ favorites.tsx / notifications.tsx / purchases.tsx
│  │  ├─ login.tsx / register.tsx / settings.tsx / +not-found.tsx
│  ├─ api/                       # client（envelope、错误、资源 URL 解析）、endpoints、keys
│  ├─ components/                # 业务组件 + ui 基础组件 + 灯箱 / 评论 / 视频 / 弹层
│  ├─ hooks/                     # use-auth、queries、mutations、use-purchase-vip
│  ├─ stores/                    # auth / server-config / toast / confirm（Zustand）
│  ├─ theme/                     # 颜色、渐变、圆角、角色 / 通知配色
│  └─ utils/                     # 纯工具（分页、下载、文件名解析、URL 归一化、网格）
├─ tests/utils/                  # Vitest 单测
└─ assets/                       # 品牌图标与启动图
```

## 原生开发策略（不改原生代码）

- **CNG**：`android/` 由 `expo prebuild` 生成，已 gitignore；所有原生配置通过 `app.config.ts` 与 `plugins/` 声明，不手工修改生成产物。
- **Config Plugin**：`plugins/withAndroidMirrors.js` 在 prebuild 时注入镜像仓库、Gradle wrapper 镜像与构建参数；`expo-build-properties` 允许本地 HTTP 明文流量；`expo-image-picker` 关闭相机 / 录音权限。
- **本地 Expo Module**：`modules/sylvie-file-kit` 用 Expo Modules API 编写，Kotlin 侧通过 `MediaStore` 把缓存文件写入公共 Downloads 或 `Pictures/SylvieGallery`（Android 10+ 无需存储权限；Android 9 及以下回退到应用专属目录）。Expo Autolinking 自动发现 `modules/*`，无需手工改 `settings.gradle` / `MainApplication`。
  - `SylvieFileKit.saveToDownloads(fileUri, fileName, mimeType)`：保存 ZIP 到系统「下载」。
  - `SylvieFileKit.saveImageToGallery(fileUri, fileName, mimeType)`：保存图片到相册。

## Gradle / Maven 国内镜像

三层保障，首次配置与打包不再直连 Google / Maven Central：

1. **项目级（Config Plugin）**：`plugins/withAndroidMirrors.js`
   - `settings.gradle` 的 `pluginManagement.repositories` 前置阿里云 Google / Public / Central / Gradle Plugin、腾讯云、华为云镜像；
   - 根 `build.gradle` 的 `buildscript` 与 `allprojects` 仓库替换为上述镜像（官方仓库仅作兜底）；
   - `gradle-wrapper.properties` 的 `distributionUrl` 改为 `https://mirrors.cloud.tencent.com/gradle/gradle-<版本>-bin.zip`；
   - `gradle.properties` 设置 `-Xmx4096m`、`org.gradle.caching=true`、`reactNativeArchitectures=arm64-v8a,x86_64`。
2. **复合构建（init 脚本）**：`settings.gradle` 中的 `includeBuild(react-native-gradle-plugin / expo-gradle-plugin)` 是独立构建，只认自己声明的仓库。`scripts/gradle-china-mirrors.init.gradle` 会对所有 settings / project 前置国内镜像（仅对路径包含 `sylvie-gallery` 的工程生效），覆盖这部分下载：
   ```bash
   node apps/mobile/scripts/install-gradle-mirrors.mjs
   # 写入 $GRADLE_USER_HOME/init.d/sylvie-china-mirrors.gradle（未设置时即 ~/.gradle/init.d/）
   ```
   也可临时传入：`./gradlew <task> --init-script gradle/china-mirrors.init.gradle`。
3. **环境变量**：需要临时关闭镜像时在 prebuild 前设置 `SYLVIE_GRADLE_MIRROR=off`。

> 首次 Gradle 配置需要编译 RN / Expo Gradle 插件并下载依赖；首次原生构建还会编译 C++（New Architecture），耗时较长属正常现象，后续增量构建会快很多。`reactNativeArchitectures` 默认只含 `arm64-v8a,x86_64`；仅给雷电模拟器调试时可加 `ORG_GRADLE_PROJECT_reactNativeArchitectures=x86_64` 进一步缩短编译时间。
>
> **Windows 长路径与 CMake 版本**：pnpm 的 `.pnpm/...` 路径较深，C++ 构建目录（`node_modules/.pnpm/.../android/.cxx/.../prefab/...`）很容易超过 260 字符。SDK 自带的 CMake 3.22.1 附带的 Ninja 1.10 不识别长路径，会反复重跑 CMake 并报 `ninja: error: manifest 'build.ninja' still dirty after 100 tries`。`withAndroidMirrors` 会在 prebuild 时自动检测 `ANDROID_HOME/cmake/` 下已安装的 CMake 4.x（自带 Ninja 1.12+，支持长路径）并写入 `externalNativeBuild.cmake.version`；若仅安装了 3.22.1，请通过 Android SDK Manager 安装 CMake 4.1.2（本机已安装于 `D:\MyApp\android\sdk\cmake\4.1.2`），并确保系统开启 `LongPathsEnabled=1`。在 MSVC `cl` 编译环境中执行构建亦可减少工具链探测问题。

## 快捷命令（manage.ps1）

仓库根目录的 `manage.ps1` 已集成移动端任务（PowerShell 7+，建议在仓库根目录执行）：

```powershell
pwsh ./manage.ps1 mobile status            # 工具链 / SDK / CMake / 设备 / 镜像注入 / APK 产物
pwsh ./manage.ps1 mobile setup             # pnpm install + 安装 Gradle 镜像 init 脚本
pwsh ./manage.ps1 mobile prebuild          # expo prebuild --clean --no-install，并校验镜像与 CMake 注入
pwsh ./manage.ps1 mobile run               # 按设备 ABI 构建 Debug → 安装 → adb reverse → Metro → 打开 App
pwsh ./manage.ps1 mobile start             # 仅启动 Metro（--dev-client --localhost；自动 adb reverse）
pwsh ./manage.ps1 mobile debug             # 仅构建 Debug APK（默认按设备 ABI，无设备 x86_64；多设备用 -Device 或 -Arch 指定）
pwsh ./manage.ps1 mobile release           # 打包 Release APK（arm64-v8a + x86_64）并复制到 dist/android/
pwsh ./manage.ps1 mobile install           # 安装已有 APK（默认 release，可 -Variant debug）
pwsh ./manage.ps1 mobile check             # tsc / ESLint / Vitest / expo-doctor
pwsh ./manage.ps1 mobile clean             # 停止 Gradle 并清理 android/、.expo/、dist/ 与本地模块构建产物
pwsh ./manage.ps1 mobile devices           # adb 设备列表（型号 / Android / ABI）
pwsh ./manage.ps1 mobile logcat -Follow    # 查看 App 日志（-Tail 指定行数）
```

常用参数：

| 参数 | 说明 |
|---|---|
| `-MobileTask <task>` / 第二个位置参数 | 任务名；`pwsh ./manage.ps1 mobile release` 等价于 `-Action mobile -MobileTask release` |
| `-Device <serial>` | 多设备时指定目标，例如 `-Device emulator-5554` |
| `-Port <port>` | `start` / `run` 的 Metro 端口，默认 `8081`（被占用时可改为 `8090` 等） |
| `-Arch <abi[,abi]>` | Debug / Release 目标 ABI（`arm64-v8a`、`x86_64`、`armeabi-v7a`、`x86`，英文逗号分隔） |
| `-ApiBaseUrl <url>` | 构建 / 启动 Metro 时注入 `EXPO_PUBLIC_API_BASE_URL`（如 `http://172.16.1.2:3000`） |
| `-Force` | `debug` / `release` 禁用 Gradle 构建缓存；`start` / `run` 清除 Metro 缓存（`--clear`） |
| `-Variant debug\|release` | `install` 安装的 APK 类型，默认 `release` |

> 应用代码默认 API 地址为 `http://172.16.1.2:3100`。若通过 `manage.ps1 up` 使用默认 `API_PORT=3000`，请传 `-ApiBaseUrl http://172.16.1.2:3000` 或在应用内「服务器设置」修改。

## 本地开发

前置：Node.js ≥ 20、pnpm ≥ 9、Docker、JDK 17、Android SDK（Platform 37.x 与 Build-Tools 37.0.0）、CMake 4.x（Windows 长路径所需，见下文镜像与构建说明）、已连接的 Android 模拟器 / 真机（本项目在雷电模拟器 x86_64 / Android 14 上验收）。确保 `ANDROID_HOME` 指向 SDK 目录。

### 1. 启动 API 与中间件

仓库默认端口（API `3000`、MySQL `3306`、Redis `6379`、RabbitMQ `5672`、Mailpit `8025/1025`、RustFS `9000/9001`）：

```bash
# 仓库根目录
docker compose -f scripts/docker-compose.yml up -d mysql redis rabbitmq mailpit rustfs api
```

若本机这些端口被其他项目占用，可为 sylvie 栈改用备用宿主机端口（本仓库开发环境的实际用法，API 暴露在 **3100**）：

```bash
MYSQL_PORT=3307 REDIS_PORT=6380 RABBITMQ_PORT=5673 \
MAILPIT_UI_PORT=8026 MAILPIT_SMTP_PORT=1026 \
S3_PORT=9002 S3_CONSOLE_PORT=9003 API_PORT=3100 \
OBSERVABILITY_ENABLED=false \
docker compose -f scripts/docker-compose.yml up -d mysql redis rabbitmq mailpit rustfs api
```

健康检查：`curl http://localhost:3100/health`（或默认 `3000`）。首次启动自动建表并写入演示数据；演示账号密码均为 `123456`：

| 账号 | 角色 |
|---|---|
| `demo@sylvie.cc` | 注册会员 |
| `vip@sylvie.cc` | 付费会员 |
| `admin@sylvie.cc` | 管理员 |

开发环境邮箱验证码固定 `123456`（注册接口直接接受；Mailpit 网页端也可查看发信）。

### 2. 安装依赖并生成原生工程

```bash
cd gallery-monorepo
pnpm install
node apps/mobile/scripts/install-gradle-mirrors.mjs
pnpm --filter @sylvie/mobile prebuild
```

也可直接用 `pwsh ./manage.ps1 mobile setup`（安装依赖 + 镜像 init 脚本）与 `pwsh ./manage.ps1 mobile prebuild`（prebuild 并校验镜像 / CMake 注入）。

### 3. 连接模拟器 / 真机

```bash
adb devices                       # 确认设备在线，例如 emulator-5554
adb shell "curl -s http://172.16.1.2:3100/health"   # 雷电模拟器访问宿主机网关（应为 200）
```

模拟器访问宿主机的地址：

- **雷电模拟器**：NAT 网关 `172.16.1.2`（应用默认 API 地址为 `http://172.16.1.2:3100`）；
- **Android Studio 标准模拟器**：`10.0.2.2`；
- **USB 真机 / 任意模拟器**：`adb reverse tcp:3100 tcp:3100` 后使用 `http://127.0.0.1:3100`；
- **同一 Wi-Fi 真机**：电脑局域网 IP（如 `http://192.168.1.20:3100`）。

可在应用内「登录页底部服务器地址」或「设置 → 修改地址」随时切换，带「测试连接」；也可在构建前设置 `EXPO_PUBLIC_API_BASE_URL`。

### 4. 运行（开发热更新）

```powershell
# 推荐：自动按设备 ABI 构建 Debug、安装、adb reverse 并启动 Metro 打开 App
pwsh ./manage.ps1 mobile run
# 也可指定设备 / 端口 / API 地址
pwsh ./manage.ps1 mobile run -Device emulator-5554 -Port 8090 -ApiBaseUrl http://172.16.1.2:3100
```

或直接使用 pnpm / Expo CLI：

```bash
# 编译 Debug 包、安装到设备并启动 Metro（二选一）
pnpm --filter @sylvie/mobile android
# 或：pnpm --filter @sylvie/mobile exec expo run:android --device emulator-5554

# 仅启动 Metro（已安装 Debug 包时）
pnpm --filter @sylvie/mobile start -- --dev-client
adb reverse tcp:8081 tcp:8081
```

应用已配置 `usesCleartextTraffic=true` 以访问本地 HTTP API；应用内不展示演示账号或验证码提示，联调请使用上文演示账号与固定验证码。

### 5. 质量检查

```bash
pnpm --filter @sylvie/mobile typecheck
pnpm --filter @sylvie/mobile lint
pnpm --filter @sylvie/mobile test
pnpm --filter @sylvie/mobile run doctor
# 或一次执行全部：pwsh ./manage.ps1 mobile check
```

## 打包 APK

推荐使用 `manage.ps1`（注入国内镜像；Debug 默认按已连接设备 ABI，Release 默认 `arm64-v8a + x86_64` 并复制到 `dist/android/`）：

```powershell
pwsh ./manage.ps1 mobile debug              # Debug APK（默认按已连接设备 ABI，无设备回退 x86_64；多设备需 -Device 或 -Arch）
pwsh ./manage.ps1 mobile debug -Arch arm64-v8a,x86_64
pwsh ./manage.ps1 mobile release            # Release APK（arm64-v8a + x86_64）
pwsh ./manage.ps1 mobile release -Arch x86_64 -Force
pwsh ./manage.ps1 mobile install -Variant release
```

或直接调用 Gradle：

```bash
cd apps/mobile/android

# Debug（仅 x86_64 模拟器，最快）
ORG_GRADLE_PROJECT_reactNativeArchitectures=x86_64 sh gradlew :app:assembleDebug

# Release（arm64-v8a + x86_64，含 JS bundle 与资源；默认用 debug 签名，仅本地验收）
sh gradlew :app:assembleRelease
```

产物：

- `android/app/build/outputs/apk/debug/app-debug.apk`
- `android/app/build/outputs/apk/release/app-release.apk`（arm64-v8a + x86_64 通用包）
- 本次交付的 Release APK 另存于 `apps/mobile/dist/android/sylvie-gallery-1.0.0-release.apk`（`dist/` 已 gitignore）

安装：`adb install -r <apk 路径>`。正式发布前请替换签名密钥、关闭明文流量（改用 HTTPS）并配置正式 API 地址。

## 功能清单

- **首页**：最近更新（最新 24 套）、个人写真（作者卡，默认 3 列）、公告（点击查看全文）、站点统计与友情链接；下拉刷新。
- **图集**：最新 / 热门 / 收藏排序、标签与关键词筛选（条件写入路由参数，可单独移除 / 清除全部）、2 列网格、每页 24 套分页。
- **瀑布流**：`/api/feed` 个人推荐，2 列不等高 masonry；首批 24 张、每次追加 12 张、上限 48 张。
- **标签**：5 档字号标签云，点击进入图集筛选。
- **会员**：注册会员 / 付费会员双卡；开通与续费（确认弹窗 → 创建订单 → 模拟支付 → 刷新权益）；真实支付宝模式打开收银台，回到应用自动刷新资料。
- **公告**：搜索（260ms 防抖）、置顶优先、每页 8 条分页、详情弹层。
- **图集详情**：信息卡（标题、浏览量、描述、作者 / 订阅 / 标签 chips、四格数据）、未解锁前 3 张水印预览 + 锁定双卡、积分解锁（二次确认、积分不足提示）、已解锁全量媒体（视频置顶 + 图片列表）、ZIP 打包下载到系统「下载」（流式、进度、RFC 5987 中文文件名）、收藏、分享面板（复制深链 / 系统分享）、两级评论（先审后发、回复、删除、本人可见审核中）、作者其他作品、继续浏览、底部固定操作条。
- **灯箱**：左右滑动翻页、双击 / 捏合缩放、缩略图条、保存当前图片到相册（灯箱内即时提示保存结果）。
- **作者**：作者列表（本地搜索）、作者主页（头像、订阅、简介折叠、相关图集每页 12 套分页）。
- **用户**：邮箱登录 / 注册（60s 验证码倒计时、邮箱变更重新获取校验；不展示演示账号 / 验证码提示）、头像菜单、个人中心（签到领积分、统计、最近收藏、已订阅作者分页）、编辑资料（8 套预设渐变色卡 + 自定义头像上传 ≤2MB）、我的收藏、我的通知（全部 / 未读、单条与全部已读、关联图集跳转）、我的购买（概览、会员订单续费、解锁记录分页）、设置（服务器地址、复制、接口文档、退出登录）。
- **全局**：Toast、确认弹窗、骨架屏、空态 / 错误重试、下拉刷新、硬件返回键关闭弹层 / 灯箱、Token 失效自动清理登录态。

## 与 Web 端的关键口径

- API 统一 `{ code, message, data }`；注册与发表评论返回 HTTP 201（body `code=200`），客户端按 2xx + `code < 400` 判定成功。
- 收藏与订阅为**切换**语义（无幂等参数），卡片在操作后由缓存更新 / 失效刷新。
- 图集详情 GET 会累加浏览量：客户端对详情设置短缓存、收藏 / 订阅 / 评论展示直接更新缓存；解锁后重新拉取以拿到全量媒体。
- 未解锁预览只取前 3 张**图片**（不含视频），水印开关由后端处理（`detail.watermark` 控制角标）；解锁 / 付费会员 / 管理员返回全部媒体且视频置顶。
- 瀑布流每页 `pageSize` 固定为 12（后端 offset 依赖固定页大小），首批通过拉取两页凑满 24 张。
- 游客与注册会员未解锁均只可预览前 3 张；视频仅解锁后返回。
- 后端直接连接时所有设备共享 `unknown` IP 限流桶（登录 10 次 / 5 分钟、全局 300 次 / 分钟等）；联调频繁登录遇到 429 属预期，可重启 API / 清 Redis 或通过 `X-Forwarded-For`（仅开发）绕开。

## 已知限制

- **仅 Android**：未配置 iOS 工程（`app.config.ts` 不含 iOS 配置、模块仅含 `android/`）。
- **管理后台**：图集发布、审核、退款等运营功能仅在独立桌面端 `apps/admin`；移动端管理员仅能访问前台能力与提示入口。
- **真实支付宝**：默认 `ALIPAY_MOCK=true` 使用模拟支付；关闭 mock 后移动端通过系统浏览器打开支付宝收银台，支付完成返回应用时刷新用户资料。未集成支付宝 SDK 原生收银台。
- **演示媒体**：种子数据使用 `picsum.photos` / MDN 示例视频等外链资源，首次加载速度受外网影响；上传至 RustFS 的资源通过 `/api/files/*` 相对地址返回，客户端自动解析为 API 源地址。
- **评论与通知**：评论先审后发，本人 pending 评论立即可见并标注「审核中」；评论无分页（随详情全量返回）。

## 常见问题

| 现象 | 处理 |
|---|---|
| 应用提示无法连接服务器 | 检查 API 是否启动、模拟器是否能访问宿主机（雷电 `172.16.1.2`）；在登录页底部或「设置」改用正确地址并「测试连接」 |
| 登录接口 429 | 直连场景共享 IP 限流，等待窗口重置或重启 API / 清 Redis；避免脚本高频登录 |
| 图片加载慢 / 失败 | 外链 picsum 受网络影响；下拉刷新重试，失败会显示渐变「希」字占位 |
| 首次 Gradle 构建极慢 | 确认已执行 `node apps/mobile/scripts/install-gradle-mirrors.mjs`；调试时限制 `x86_64` ABI；首次 C++ 编译耗时属正常 |
| 构建报 `ninja: error: manifest 'build.ninja' still dirty after 100 tries` | Windows 长路径问题：安装 CMake 4.1.2（SDK Manager），并确认 `plugins/withAndroidMirrors.js` 已在 `android/build.gradle` 与 `android/app/build.gradle` 注入 `version = '4.1.2'`；必要时重新 prebuild |
| Metro 8081 端口被占用 | 改用 `pnpm --filter @sylvie/mobile start -- --dev-client --port 8090`，执行 `adb reverse tcp:8090 tcp:8090`，并让 Dev Client 连接 `http://localhost:8090` |
| ZIP / 图片保存位置 | ZIP 在系统「下载」（`/sdcard/Download`），图片在相册 `Pictures/SylvieGallery`（`adb shell ls /sdcard/Pictures/SylvieGallery`） |
| 构建报 SDK 缺失 | 确认 `ANDROID_HOME` 指向已安装 Platform 37.x / Build-Tools 37.0.0 的 SDK；本机为 `D:\MyApp\android\sdk` |
| 修改原生配置后未生效 | 重新执行 `pnpm --filter @sylvie/mobile prebuild` 并重新编译；不要直接编辑 `android/` |
