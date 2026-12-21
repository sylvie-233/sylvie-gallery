# 希尔薇图集 · 高清写真图集站

> 面向写真图集的浏览、积分解锁与会员订阅站点。
> 前台 Web 与独立管理后台分离部署、各自登录，仅共用同一个 MySQL 数据库；另提供配对的 Android 客户端（Expo React Native，`gallery-monorepo/apps/mobile`）。

![图集首页](docs/screenshots/home.png)

## 功能特性

- **图集浏览**：首页最近更新、标签 / 作者 / 关键词筛选、收藏与热度排序、瀑布流，以及前台公告弹层。
- **积分解锁**：每日签到获得解锁积分；注册会员消耗 `album.points` 永久解锁单套图集，解锁后重复下载不再扣分，`user.points` 不会为负。
- **会员体系**：付费会员全站畅看与下载，不消耗积分；支持支付宝沙箱 / 生产支付（异步通知经 RabbitMQ 幂等履约），本地默认 `ALIPAY_MOCK=true` 模拟支付，续费在剩余有效期上叠加 30 天。
- **水印预览**：未解锁时只返回前 3 张带水印预览，解锁后及付费会员一律返回原图；全局开关 `image.watermark_on` 只控制未解锁预览。
- **互动与下载**：收藏、作者订阅、评论审核；订阅的作者首次发布图集时自动收到「更新」通知；解锁后可在线查看全部图片，并打包 ZIP 下载原图与视频。
- **独立管理后台**：数据看板、图集编辑 / 发布 / 推荐 / 下架、标签与作者、评论审核、公告、支付流水与退款、用户管理、操作日志与 CSV 导出。
- **Android 客户端**：Expo SDK 58 + React Native 0.88 原生 Android 应用，覆盖首页、图集筛选与瀑布流、水印预览、积分解锁、会员支付、ZIP 打包下载到系统「下载」、图片保存到相册、评论回复、通知、个人中心与签到；Gradle / Maven 全链路国内镜像，支持 `manage.ps1 mobile` 一键构建与打包。
- **Agent / MCP 接入**：后台可生成只读 / 读写 Agent 令牌，WorkBuddy 等工具通过 `/api/mcp` 直接查询与操作图集、评论、订单等数据，令牌支持有效期与吊销。
- **缓存与限流**：Redis 7.4 承载站点数据缓存与接口限流（登录、验证码、评论、下载等），多实例共享计数；本地可切换为进程内存。
- **定时 / 延时任务**：BullMQ 负责付费会员到期扫描与降级、到期通知延时任务，服务重启不丢任务。
- **开发邮件**：Mailpit 捕获验证码与通知邮件，网页端直接查看，无需真实 SMTP 账号。
- **消息队列**：RabbitMQ 承载支付成功等异步事件，支付通知入队后幂等履约，MQ 不可用时自动同步兜底。
- **一键部署**：Docker Compose 编排 MySQL 8、Redis 7.4、RabbitMQ 4.4、RustFS、API、Web、Admin，首次启动自动建表并写入演示数据。

## 页面预览

| 图集详情 | 瀑布流 |
| --- | --- |
| ![图集详情](docs/screenshots/album-detail.png) | ![瀑布流](docs/screenshots/waterfall.png) |

| 管理后台 · 数据看板 | 管理后台 · 图集管理 |
| --- | --- |
| ![数据看板](docs/screenshots/admin-dashboard.png) | ![图集管理](docs/screenshots/admin-albums.png) |

### Agent 接入

WorkBuddy 通过后台生成的 Agent 令牌连接 MCP 端点 `/api/mcp`，可直接查询与操作项目数据：

![WorkBuddy 连接 MCP](docs/screenshots/workbuddy连接mcp.png)

### 移动端 Web 适配（H5）

| 首页 | 图集详情 |
| --- | --- |
| ![移动端首页](docs/screenshots/mobile-home.png) | ![移动端图集详情](docs/screenshots/mobile-album.png) |

### Android 客户端（Expo React Native）

| 首页 | 图集 | 瀑布流 |
| --- | --- | --- |
| ![Android 首页](docs/screenshots/android/home.png) | ![Android 图集](docs/screenshots/android/albums.png) | ![Android 瀑布流](docs/screenshots/android/waterfall.png) |

| 图集预览（未解锁） | 积分解锁 / 付费会员入口 | 已解锁 · 视频与下载 |
| --- | --- | --- |
| ![Android 图集预览](docs/screenshots/android/album-preview.png) | ![Android 解锁入口](docs/screenshots/android/album-lock.png) | ![Android 已解锁详情](docs/screenshots/android/album-unlocked.png) |

| 全屏灯箱 | 会员中心 | 个人中心 |
| --- | --- | --- |
| ![Android 灯箱](docs/screenshots/android/lightbox.png) | ![Android 会员中心](docs/screenshots/android/membership-paid.png) | ![Android 个人中心](docs/screenshots/android/profile.png) |

| 我的通知 | 用户菜单 | 登录 / 注册 |
| --- | --- | --- |
| ![Android 我的通知](docs/screenshots/android/notifications.png) | ![Android 用户菜单](docs/screenshots/android/user-menu.png) | ![Android 登录](docs/screenshots/android/login.png) |

更多截图（标签云、会员权益总览、我的购买）与完整说明见 [Android 客户端说明](gallery-monorepo/apps/mobile/README.md)。

## 技术栈

- **前台**：Next.js 15（App Router）、React 19、Tailwind CSS v4、SWR
- **管理后台**：React 19、Vite、React Router、Tailwind CSS v4、SWR + Zustand（独立登录，仅面向桌面端）
- **后端**：Node.js、Hono、Zod、MySQL 8（mysql2 参数化查询）、Redis 7.4（缓存 / 限流 / BullMQ 任务）、RabbitMQ 4.4（异步事件）、RustFS（S3 兼容）
- **图片与下载**：Sharp 生成缩略图与水印，archiver 打包 ZIP
- **Android 客户端**：Expo SDK 58、React Native 0.88（New Architecture）、Expo Router、TanStack Query + Zustand、FlashList、expo-image / expo-video、Reanimated + Gesture Handler、expo-secure-store；本地 Expo Module（`SylvieFileKit`：保存 ZIP / 图片到系统目录）与 Config Plugin（Gradle / Maven 国内镜像、CMake 版本）
- **共享包**：`@sylvie/types`、`@sylvie/db`、`@sylvie/utils`、`@sylvie/ui`（Web / Admin 两套视觉组件）、`@sylvie/logger`、`@sylvie/storage`、`@sylvie/cache`、`@sylvie/job`、`@sylvie/notify`、`@sylvie/mq`、`@sylvie/payment`
- **工程**：pnpm workspace + Turborepo、ESLint、Docker Compose、Continuous Native Generation（CNG / Prebuild）

## 快速开始

```powershell
# 一键构建并启动 MySQL + Redis + RabbitMQ + Mailpit + RustFS + API + Web + Admin，等待健康检查
pwsh ./manage.ps1 up
```

访问地址：

- 前台：<http://localhost:8080>
- 管理后台：<http://localhost:8081>
- API：<http://localhost:3000>（健康检查 `/health`）
- RustFS 控制台：<http://localhost:9001>
- Redis：`localhost:6379`
- RabbitMQ：`localhost:5672`（AMQP）
- Mailpit 邮件箱：<http://localhost:8025>（SMTP `localhost:1025`）

演示账号密码均为 `123456`：

| 账号 | 角色 | 说明 |
| --- | --- | --- |
| `admin@sylvie.cc` | 管理员 | 后台也可输入简写 `admin` |
| `demo@sylvie.cc` | 注册会员 | 可用于签到与积分解锁流程 |
| `vip@sylvie.cc` | 付费会员 | 全站畅看与下载 |

开发验证码固定为 `123456`。

本地开发（仅用容器跑 MySQL + Redis + RabbitMQ + Mailpit + RustFS，三端热更新）：

```bash
docker compose -f scripts/docker-compose.yml up -d mysql redis rabbitmq mailpit rustfs

cd gallery-monorepo
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm dev:api     # http://localhost:3000
pnpm dev:web     # http://localhost:3001
pnpm dev:admin   # http://localhost:3002
```

也可以直接运行 `pwsh ./manage.ps1 dev` 启动同样的开发环境。

常用运维命令：

```powershell
pwsh ./manage.ps1 status                        # 容器状态与访问地址
pwsh ./manage.ps1 logs -Target api -Follow      # 跟踪 API 日志
pwsh ./manage.ps1 init                          # 重跑建表 SQL 与演示数据
pwsh ./manage.ps1 reset                         # 删除数据卷后重建（清空数据库与对象存储）
```

### Android 客户端

前置：JDK 17、Android SDK（Platform 37.x、Build-Tools 37.0.0、CMake 4.1.2，设置 `ANDROID_HOME`）、已连接的雷电模拟器或真机。完整说明见 [Android 客户端说明](gallery-monorepo/apps/mobile/README.md)。

```powershell
pwsh ./manage.ps1 mobile setup            # 安装依赖 + Gradle 国内镜像 init 脚本
pwsh ./manage.ps1 mobile status           # 工具链、设备、镜像注入与 APK 状态
pwsh ./manage.ps1 mobile prebuild         # 生成 / 刷新 android/ 原生工程（图标、镜像、CMake）
pwsh ./manage.ps1 mobile run              # 构建 Debug、安装到设备并启动 Metro
pwsh ./manage.ps1 mobile release          # 打包 Release APK（arm64-v8a + x86_64）
pwsh ./manage.ps1 mobile install          # 安装已有 APK（默认 release，可 -Variant debug）
pwsh ./manage.ps1 mobile check            # 类型检查 / ESLint / 单测 / expo-doctor
```

应用默认 API 地址为 `http://172.16.1.2:3100`（雷电模拟器访问宿主机网关，需与后端端口一致）。若后端使用默认 `API_PORT=3000`（`manage.ps1 up`），请在应用登录页底部「服务器」或「设置」中改为 `http://172.16.1.2:3000`，或在构建 / 启动时附加 `-ApiBaseUrl http://172.16.1.2:3000`。应用内不展示演示账号与验证码提示，联调请使用上文账号与固定验证码。

本次构建的 Release APK 另存于 `gallery-monorepo/apps/mobile/dist/android/sylvie-gallery-1.0.0-release.apk`（`dist/` 已 gitignore）。

## 目录结构

```text
sylvie-gallery/
├── gallery-monorepo/
│   ├── apps/
│   │   ├── api/          # Hono API：JWT/Agent 令牌、MySQL、Redis、RabbitMQ、RustFS、Sharp、ZIP、MCP
│   │   ├── web/          # Next.js 前台
│   │   ├── admin/        # React + Vite 管理后台
│   │   └── mobile/       # Expo React Native Android 客户端（CNG + 本地原生模块 + 国内镜像插件）
│   └── packages/         # types、db、utils、ui、logger、storage、cache、job、notify、mq、payment、eslint-config、tsconfig
├── docs/                 # 功能清单、数据库设计、原型与截图（docs/screenshots/android 为 Android 客户端截图）
├── scripts/              # Docker Compose、初始化 SQL、演示数据生成
├── manage.ps1            # 运维入口：容器编排 + mobile 客户端构建 / 打包 / 安装 / 检查
└── README.md
```

## 文档

- [前台功能清单](docs/美女写真网站-v1功能清单.md)：按页面组织的功能与交互规格
- [管理后台功能清单](docs/美女写真网站-v1管理后台功能清单.md)：后台页面与操作说明
- [数据库设计](docs/美女写真网站-v1数据库设计.sql)：25 张表、设计约定与种子数据
- [前台交互原型](docs/美女写真网站-v1原型设计.html)：单文件 HTML，浏览器直接打开
- [管理后台原型](docs/美女写真网站-v1管理后台原型.html)：单文件 HTML，登录层与前台独立
- [支付宝沙箱集成流程文档](docs/支付宝沙箱集成流程文档.md)：沙箱配置、支付链路、本地联调与排错
- [API 支付接入说明](gallery-monorepo/apps/api/PAYMENT.md)：支付模式、异步通知、幂等履约与退款
- [MCP 接入说明](gallery-monorepo/apps/api/MCP.md)：Agent 令牌、客户端配置与工具清单
- [API 可观测性集成方案参考](docs/api模块可观测性集成方案参考文档.md)：OpenTelemetry + Alloy + Prometheus + Loki + Tempo + Grafana 参考方案
- [Android 客户端说明](gallery-monorepo/apps/mobile/README.md)：Expo 技术栈、目录结构、本地原生模块与 Config Plugin、Gradle / Maven 国内镜像、运行打包、`manage.ps1 mobile` 命令与排障
- [scripts/docker-compose.yml](scripts/docker-compose.yml)：八容器编排（MySQL / Redis / RabbitMQ / Mailpit / RustFS / API / Web / Admin）

## 赞助支持

如果这个项目对你有帮助，欢迎通过爱发电支持作者。可使用支付宝或微信扫码赞助：

<p align="center">
  <a href="https://ifdian.net/a/sylvie233">
    <img src="docs/afdian-Sylvie.jpg" alt="爱发电赞助二维码（支付宝 / 微信扫码）" width="240">
  </a>
</p>

爱发电主页：<https://ifdian.net/a/sylvie233>

## License

[MIT](LICENSE)
