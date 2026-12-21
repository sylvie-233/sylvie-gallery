# CLAUDE.md

本文件为 Claude Code 在此代码库中工作时提供指导。

## 仓库定位

本仓库包含「希尔薇图集」v1 的设计文档与实现代码：`docs/` 为规格与原型，`scripts/` 为本地基础服务编排，`gallery-monorepo/` 为 pnpm + Turbo 工作区（前台 Web、独立管理后台 Admin、API、配对 Android 客户端 Mobile）。管理后台与前台独立部署、独立登录，仅共用数据库；Android 客户端与前台 Web 共用同一套 API 与业务口径。

## 文档职责对照

| 文件 | 职责 |
|---|---|
| `docs/美女写真网站-v1功能清单.md` | 前台功能与交互规格，按页面组织。文首 YAML frontmatter 用于 markmap 思维导图视图。 |
| `docs/美女写真网站-v1原型设计.html` | 前台交互原型：单文件自包含 HTML（内联 CSS/JS、演示数据，状态存 `localStorage`），浏览器直接打开即可。 |
| `docs/美女写真网站-v1数据库设计.sql` | MySQL 8 数据库设计：25 张表，文首为设计约定，文末为种子数据。 |
| `docs/美女写真网站-v1管理后台功能清单.md` | 管理后台规格。后台为独立应用，仅面向桌面端（≥1280px），与前台只共用数据库。 |
| `docs/美女写真网站-v1管理后台原型.html` | 管理后台原型，同样是单文件；登录层与前台独立。 |
| `gallery-monorepo/apps/mobile/README.md` | Android 客户端（Expo React Native）说明：技术栈、目录结构、应用截图（`docs/screenshots/android/`）、原生模块 / Config Plugin、Gradle / Maven 国内镜像、本地运行与打包、`manage.ps1 mobile` 命令、功能清单与已知限制。 |

跨文件保持一致是主要维护工作：修改规则或字段时，需同步更新 SQL（表结构、注释、种子数据）、对应功能清单，以及行为可见的两个原型。

## 代码结构

| 路径 | 职责 |
|---|---|
| `scripts/docker-compose.yml` | MySQL 8 + Redis 7.4 + RabbitMQ 4.4 + Mailpit + RustFS + API + Web + Admin 编排；Mailpit 捕获开发环境邮件，首次启动执行建表与演示数据。`observability` profile 额外提供 Alloy + Prometheus + Loki + Tempo + Grafana。 |
| `scripts/observability/` | 可观测性栈配置：Alloy 采集、Prometheus / Loki / Tempo 存储配置、Grafana 数据源与看板 provisioning。 |
| `manage.ps1` | 根目录运维脚本：up/down/restart/reset/build/logs/cli/status/init/pull/dev/obs；`-Target obs` 管理可观测性栈，down / reset 会一并清理 obs 容器与数据卷。`-Action mobile -MobileTask <task>`（可简写 `manage.ps1 mobile <task>`）管理 Android 客户端：status / setup / prebuild / start / run / debug / release / install / check / clean / devices / logcat，参数 `-Variant`、`-Arch`、`-Port`、`-Device`、`-ApiBaseUrl`、`-Force`。 |
| `scripts/init/02-demo-data.sql` | 演示数据（37 套图集 / 1140 条媒体 / 公告 / 评论 / 收藏 / 订单），由 `scripts/generate-demo-data.mjs` 生成。 |
| `gallery-monorepo/apps/web` | Next.js 15 App Router 前台，Tailwind CSS v4 + SWR；通过 rewrites 代理 `/api`。 |
| `gallery-monorepo/apps/admin` | React + Vite + React Router 管理后台，Tailwind CSS v4 + SWR；全局客户端状态（登录会话、Toast、Confirm）用 Zustand；开发端口 3002。 |
| `gallery-monorepo/apps/mobile` | Expo SDK 58 + React Native 0.88 Android 客户端（CNG，不提交 `android/`）：Expo Router 58（`src/app/`，`expo-router/ui` 自定义顶部标签导航）、TanStack Query + Zustand、FlashList / expo-image / expo-video、Reanimated + Gesture Handler；本地 Expo Module `modules/sylvie-file-kit` 负责保存 ZIP / 图片到系统目录；`plugins/withAndroidMirrors.js` + `scripts/gradle-china-mirrors.init.gradle` 提供 Gradle / Maven 国内镜像与现代 CMake。构建 / 打包 / 安装 / 检查由 `manage.ps1 mobile <task>` 统一入口；截图存于 `docs/screenshots/android/`，详见 `apps/mobile/README.md`。 |
| `gallery-monorepo/apps/api` | Hono API：JWT、Agent 令牌、MySQL 参数化查询、RustFS 对象存储、Sharp 图片处理、ZIP 下载、MCP。分层：`routes/` 用 `@hono/zod-openapi` 的 `createRoute` 声明接口 → `controllers/` 处理请求 → `services/` 编排业务 → `sql/` 构建参数化 SQL。`/api/docs` 为 Scalar 文档页，`/api/openapi.json` 由路由声明自动生成；`/api/mcp` 为 MCP Streamable HTTP 端点（见 `apps/api/MCP.md`）；可观测性接入与查看方式见 `apps/api/OBSERVABILITY.md`。 |
| `gallery-monorepo/packages/types` | API 响应、DTO、枚举常量；Web 与 API 共用。 |
| `gallery-monorepo/packages/db` | Drizzle schema（25 张表，`src/schema/`）、mysql2 连接池、事务与参数化查询封装。 |
| `gallery-monorepo/packages/ui` | 共享 UI：`@sylvie/ui`（分页计算、浮层滚动锁 / 键盘导航等无样式工具）、`@sylvie/ui/web`（前台视觉组件）、`@sylvie/ui/admin`（后台视觉组件）。样式不同但用途相同的组件分命名空间维护。 |
| `gallery-monorepo/packages/logger` | 基于 pino 的共享日志层：统一接口、敏感字段脱敏、开发彩色输出、`child` / `scope` 子日志，`mixin` 支持注入 `trace_id` / `span_id`。 |
| `gallery-monorepo/packages/observability` | 共享可观测性层：OpenTelemetry SDK（trace / metrics）、Hono 中间件、`withSpan` / MCP 工具埋点、trace 上下文与 pino 日志字段；关闭时零开销、可插拔。 |
| `gallery-monorepo/packages/cache` | 共享缓存层：内存 / Redis 双后端、`remember` 防击穿、固定窗口限流计数、前缀失效。 |
| `gallery-monorepo/packages/job` | 基于 BullMQ 的共享任务调度层：cron / 固定间隔定时任务、可替换的延时任务、Worker 管理。 |
| `gallery-monorepo/packages/notify` | 共享通知层：邮件（nodemailer / Mailpit）与短信通道，短信实现由调用方注入。 |
| `gallery-monorepo/packages/mq` | 基于 amqplib 的消息队列层：持久化队列、confirm 发布、自动重连与订阅恢复。 |
| `gallery-monorepo/packages/payment` | 支付层：`Payment` 门面 + 可插拔服务商，内置支付宝（网页支付、主动查询、异步通知验签、退款），沙箱 / 生产仅切换网关与密钥。 |
| `gallery-monorepo/packages/storage` | S3 / RustFS 与本地文件共享对象存储层：`driver` 切换后端（默认 S3），建桶、健康检查、上传/读取/探测/删除，配置与 URL 规则由调用方注入。 |
| `gallery-monorepo/packages/utils` | 日期、计数、价格、文本格式化等纯函数。 |

## 本地开发

前置：Node.js ≥ 20、pnpm ≥ 9、Docker。

```bash
# 容器化一键启动（含三端）：前台 8080、后台 8081、API 3000、Mailpit 8025
pwsh ./manage.ps1 up

# 或本地热更新：仅容器跑 MySQL / Redis / RabbitMQ / Mailpit / RustFS，再启动三个 pnpm 服务
docker compose -f scripts/docker-compose.yml up -d mysql redis rabbitmq mailpit rustfs
cd gallery-monorepo
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm dev:api        # http://localhost:3000
pnpm dev:web        # http://localhost:3001
pnpm dev:admin      # http://localhost:3002
```

演示账号密码均为 `123456`：`admin@sylvie.cc`（管理员，后台也可输入简写 `admin`）、`demo@sylvie.cc`（注册会员）、`vip@sylvie.cc`（付费会员）。开发验证码固定为 `123456`。

Android 客户端（`apps/mobile`）需 JDK 17、Android SDK 37.x（Platform 37.x / Build-Tools 37.0.0 / CMake 4.1.2）、已连接设备 / 雷电模拟器：推荐用根脚本 `pwsh ./manage.ps1 mobile setup`（pnpm install + 安装 Gradle 国内镜像 init 脚本）→ `pwsh ./manage.ps1 mobile prebuild` → `pwsh ./manage.ps1 mobile run`（构建 Debug、安装、adb reverse 并启动 Metro）；打包用 `pwsh ./manage.ps1 mobile release`（产物另存 `apps/mobile/dist/android/`），检查用 `pwsh ./manage.ps1 mobile check`，状态用 `pwsh ./manage.ps1 mobile status`。等价手工命令：`node apps/mobile/scripts/install-gradle-mirrors.mjs` → `pnpm --filter @sylvie/mobile prebuild` → `pnpm --filter @sylvie/mobile android`（或启动 Metro 后 `adb reverse tcp:8081 tcp:8081`）。应用默认请求 `http://172.16.1.2:3100`（雷电模拟器网关访问宿主机；若 sylvie API 使用 compose 默认 3000 端口，请在应用「服务器设置」改为 `http://172.16.1.2:3000` 或构建前设置 `EXPO_PUBLIC_API_BASE_URL`）。本机若 3000 / 3306 / 6379 / 9000 / 9001 被其他项目占用，可用 `MYSQL_PORT=3307 REDIS_PORT=6380 RABBITMQ_PORT=5673 MAILPIT_UI_PORT=8026 MAILPIT_SMTP_PORT=1026 S3_PORT=9002 S3_CONSOLE_PORT=9003 API_PORT=3100 docker compose -f scripts/docker-compose.yml up -d mysql redis rabbitmq mailpit rustfs api` 启动配对后端。完整说明见 `apps/mobile/README.md`。

API 启动后可访问 `http://localhost:3000/api/docs` 查看接口文档，OpenAPI JSON 位于 `/api/openapi.json`。接口定义以 `createRoute` 声明为准，新增/调整接口时同步更新路由声明、validators 与响应模型。

API 单元测试使用 Vitest，测试集中在 `apps/api/tests/`，目录结构镜像 `src/`（如 `tests/middleware/auth.test.ts`），源码目录不混入测试文件；测试不连接 MySQL / Redis / S3 / MQ（数据库与缓存用 `vi.mock` 替身）：

```bash
cd gallery-monorepo
pnpm --filter @sylvie/api test            # 单次运行
pnpm --filter @sylvie/api test:watch      # 监听
pnpm --filter @sylvie/api test:coverage   # 覆盖率
pnpm test                                 # 根目录经 turbo 运行全部测试
```

开发环境邮件统一投递到 Mailpit：网页端 `http://localhost:8025`，SMTP `localhost:1025`。注册 / 找回密码的验证码会真实发信，可在 Mailpit 中查看。

可观测性栈默认不启动，按需开启：`pwsh ./manage.ps1 obs` 或 `docker compose -f scripts/docker-compose.yml --profile observability up -d`，Grafana 位于 `http://localhost:3030`（`admin / 123456`）。随后在 `scripts/.env` 或 `apps/api/.env` 设置 `OBSERVABILITY_ENABLED=true` 并重启 API；容器内端点用 `http://alloy:4318`，本机 `pnpm dev` 用 `http://127.0.0.1:4318`。数据流为 API → Alloy → Prometheus / Tempo，pino 日志 → Alloy → Loki，Grafana 通过 `trace_id` 联动。

## 跨文档业务规则

- **角色**：`guest`（游客，不落库）/ `member`（注册会员）/ `vip`（付费会员）/ `admin`（管理员）。仅 `admin` 可发布图集，注册会员与付费会员均无上传 / 发布权限。
- **图集访问**：游客与注册会员未解锁时只能看前 3 张。注册会员消耗 `album.points` 永久解锁单套图集，解锁后可查看全部并重复下载。付费会员全站查看与下载，不消耗积分。
- **积分**：界面统一称「解锁积分」。通过每日签到获得（`sys_config.checkin.points`，默认 2 分），仅在解锁图集时消耗，下载不扣分；`user.points` 不得为负。
- **水印**：仅未解锁时的前 3 张预览使用 `album_image.watermark_url`；解锁后及付费会员一律返回原图 `url`。全局开关 `sys_config.image.watermark_on` 只控制未解锁预览。
- **发布**：`album.status` 为 `draft` / `published` / `offline`；`published_at` 是最新排序依据；`is_recommended` 进入瀑布流推荐池。图集首次发布（新建即发布或草稿首次转已发布）时，向订阅该作者的用户批量写入 `type='update'` 通知并携带 `album_id`；下架后重新上架不重复通知，通知失败不影响发布。
- **支付**：v1 仅支持支付宝；后台赠送会员走 `pay_type='admin'` 的 0 元订单；续费在剩余 `user.vip_expire_at` 上叠加 30 天。本地开发默认 `ALIPAY_MOCK=true` 模拟支付。
- **软删除**：优先使用 `is_deleted` / `status`，不做物理删除。冗余计数（`album.view_count` / `fav_count` / `download_count` / `comment_count`、`author.album_count`、`tag.use_count`）必须与底层数据变更在同一操作中维护。

## 数据库约定

MySQL 8 / InnoDB / `utf8mb4_unicode_ci`；主键统一 `BIGINT UNSIGNED AUTO_INCREMENT`；时间统一 `DATETIME`（应用层存北京时间）；优先软删除；列表页依赖的计数做冗余。修改前先阅读 SQL 文件头部约定。演示数据仅用于本地开发，修改种子结构时重新运行 `node scripts/generate-demo-data.mjs`。

## 实现约定

- API 统一返回 `{ code, message, data }`，成功时 `code=200`；分页统一 `{ list, total, page, pageSize, totalPages }`。
- 共享类型以 `packages/types` 为准，修改接口时同步更新 Web 调用与 DTO。
- 前台登录态存 `localStorage`（`sylvie_token`），请求通过 `Authorization: Bearer` 传递；不要假设存在 Cookie 会话。
- 移动端（`apps/mobile`）登录态存 `expo-secure-store`（同为 `sylvie_token`），服务器地址存 AsyncStorage 可在应用内修改；相对资源地址（`/api/files/...`）统一经 `resolveAssetUrl` 拼接 API 源地址。查询键由 `src/api/keys.ts` 生成并包含 token / guest；写操作后按需更新缓存或失效（详情 GET 会累加浏览量，收藏 / 订阅等优先改缓存；解锁后需重新拉取详情；瀑布流每页 `pageSize` 固定 12）。
- 移动端遵守 Continuous Native Generation：`android/` 由 `expo prebuild` 生成、不提交、不手改；原生配置通过 `app.config.ts` 与 `plugins/`（如 `withAndroidMirrors` 注入国内 Gradle / Maven 镜像与 wrapper 镜像），原生能力通过 `modules/` 下的本地 Expo Module（`sylvie-file-kit`：保存 ZIP 到下载、图片到相册）实现。Gradle 镜像见 `scripts/gradle-china-mirrors.init.gradle`（覆盖 RN / Expo 的 includeBuild 复合构建），新增原生依赖后需重新 prebuild 并确认镜像配置生效。
- 移动端与 Web 共用 `@sylvie/types` / `@sylvie/utils`；纯工具函数单测放 `apps/mobile/tests/`（Vitest，目录镜像 `src/`），不依赖 React Native 运行时。
- 后台独立登录态存 `sylvie_admin_token`（勾选「记住我」用 localStorage，否则 sessionStorage），由 Zustand `useAuthStore` 统一管理读写；所有后台接口位于 `/api/admin/*`，由 `authenticate + requireAdmin` 保护。后台服务端数据（列表、详情、看板）统一用 SWR，写操作后通过 `revalidateAll()` / `mutate()` 刷新。
- 后台所有写操作必须调用 `logAdminOp` 写入 `admin_op_log`；标签收录数、作者图集数、评论数等冗余字段需在同一事务或操作后重算。
- API 数据库访问使用参数化 SQL，语句统一放在 `apps/api/src/sql/*.sql.ts` 并以 `{ sql, params }` 返回；列表计数与冗余字段需事务内同步。Drizzle schema 仅作为表结构的类型化映射（`db.db` 查询构建器），服务层仍以参数化 SQL 为主。
- OpenAPI 文档由 `createRoute` 的路由声明自动生成（`@hono/zod-openapi`），不要再手写 spec 文件。新增接口时在 `routes/` 声明请求与响应模型（`validators/` 放请求 schema，`openapi/models/` 放响应模型），handler 放 `controllers/`。
- 日志统一使用 `@sylvie/logger`：API 侧从 `apps/api/src/utils/logger.ts` 取实例，按模块用 `moduleLogger('模块名')` 派生；不要直接使用 `console.*`（`config/env.ts` 在日志初始化前的校验失败除外）。
- 可观测性统一使用 `@sylvie/observability`：实例在 `apps/api/src/observability/index.ts`，配置由 env 注入（包内不读环境变量）。`main.ts` 必须在加载 mysql2 / node:http / ioredis 等模块**之前**顶层 `await startObservability()`，否则自动埋点失效；Hono 中间件注册在最外层，日志通过 `mixin` 写入 `trace_id` / `span_id`，MCP 工具通过 `instrumentMcpServer` 统一包装。HTTP 中间件复用 `instrumentation-http` 的入站 span，不要将 `ignoreIncomingRequestHook` 全局设为忽略（会触发 tracing suppression）。新增业务指标用 `observability.counter` / `histogram`，禁止高基数属性。
- 对象存储统一使用 `@sylvie/storage`：API 侧实例在 `apps/api/src/services/storage.service.ts`，配置从 env 注入；本包支持 S3 / RustFS 与本地文件双后端（`driver=local` 用于本地开发 / 测试，默认 `s3`，API 使用 S3）。不要再直接使用 `@aws-sdk/client-s3`。图片压缩/水印等业务处理仍留在 API。
- 可复用组件放 `@sylvie/ui`：无样式逻辑放根入口，前台视觉组件放 `@sylvie/ui/web`，后台放 `@sylvie/ui/admin`；依赖应用状态（auth、SWR、路由、后台日期工具）的组件留在应用内。两个应用都需在 CSS 中用 `@source` 声明对应子目录，Tailwind 才会生成组件类名。
- Agent / MCP 接入使用独立 `agent_token`，不要复用登录 JWT：令牌分 `read` / `write` scope、可设有效期并支持吊销，明文只在创建时返回一次。MCP 端点 `/api/mcp` 由 `authenticateMcp + requireAdmin` 保护，写工具需同时满足 `MCP_ALLOW_WRITE=true` 与令牌 `scope=write`。
- 缓存与限流统一使用 `@sylvie/cache`：API 实例在 `apps/api/src/cache/index.ts`，缓存键用 `cacheKey('域', ...)` 分段；只缓存访客可复用数据（登录用户带收藏 / 订阅状态，除 `site:bootstrap` 外不缓存），管理端写操作后调用 `invalidateCache('域', ...)`。限流规则集中在 `apps/api/src/middleware/rate-limit.ts`，登录、验证码、注册、评论、解锁、下载等敏感接口必须限流；缓存不可用时按放行降级。
- 定时 / 延时任务统一使用 `@sylvie/job`，API 侧入口在 `apps/api/src/jobs/index.ts`（`JOB_ENABLED=true` 时启动 Worker）：会员到期由「每 10 分钟扫描降级 + 支付时登记的延时到期通知」共同处理；新增任务需在 `ApiJobs` 中声明数据、注册 handler，并保证幂等。BullMQ 自定义 jobId 不能包含冒号。
- 邮件与短信统一使用 `@sylvie/notify`，API 侧实例在 `apps/api/src/services/notify.service.ts`：`SMTP_HOST` 为空时自动跳过邮件通道，发送失败只记录日志、不阻断业务；开发环境由 Mailpit 捕获，生产环境替换为真实 SMTP。接入短信时实现 `SmsSender` 并注入 `sms.send`，不要在业务代码里直接依赖服务商 SDK。
- 支付统一使用 `@sylvie/payment`，API 侧封装在 `apps/api/src/services/payment.service.ts`：开发阶段配置支付宝沙箱（`ALIPAY_MOCK=false` + 沙箱网关与密钥），本地默认仍是 `ALIPAY_MOCK=true` 模拟支付。真实支付流程为「创建订单 → 跳转收银台 → 异步通知验签 → MQ 异步履约（不可用时同步兜底）→ 幂等标记已支付并开通会员」。异步通知必须验签并校验金额，履约统一走 `fulfillVipOrder`。后台退款在真实支付模式下先调用 `alipay.trade.refund`（幂等号 = 订单号），成功后才本地标记退款并收回权益；支付宝退款失败时本地状态不变。API 侧通过 `createPayment({ provider: 'alipay', alipay })` 装配门面；新增服务商（如微信支付）实现 `PaymentProvider` 并在 `createPayment` 注册，业务侧继续使用统一门面。
- 消息队列统一使用 `@sylvie/mq`，API 侧入口 `apps/api/src/mq/index.ts`：支付成功事件发布到 `${MQ_QUEUE_PREFIX}.payment.paid`，消费端幂等履约并登记会员到期通知；`MQ_ENABLED=false` 或 MQ 不可用时自动退化为同步履约。新增事件按同样模式声明事件类型、队列与消费者。
- 测试约定：纯函数、validators、`sql/*.sql.ts` 构建器与中间件必须补测试，统一放在 `apps/api/tests/` 下与 `src/` 对应的子目录；数据库 / 缓存 / 外部服务用 `vi.mock`，不要在单测中连接真实依赖。新增中间件时同时覆盖「放行 / 拒绝 / 依赖故障降级」三类路径。跨模块集成测试（真实 HTTP + 数据库）暂不纳入单测，需要时在 `tests/` 下单独建目录并配置独立 tsconfig。
- 原型仅作视觉与交互参考，实际页面以 Web/Admin/Mobile 实现为准；各端视觉语言一致：深色背景、玫红 `#ff2d55`、渐变「希」字 Logo。

## Git 工作流

直接在 `main` 分支提交，不新建功能分支。提交信息使用中文；文档变更以 `docs:` 开头，代码变更使用 `feat:` / `fix:` / `chore:` 前缀。大型任务按阶段模块提交，不要等全部完成后再一次性提交。
