<#
.SYNOPSIS
    希尔薇图集本地环境运维脚本（MySQL + Redis + RabbitMQ + Mailpit + RustFS + API + Web + Admin，
    可选的可观测性栈 Alloy + Prometheus + Loki + Tempo + Grafana；以及配对的 Android 客户端 mobile）。

.DESCRIPTION
    封装 scripts/docker-compose.yml 的常用操作：启动、停止、重启、重置、构建、日志、
    状态、进入 MySQL 客户端、重新执行初始化 SQL、拉取镜像。

    另外提供 dev 模式：仅用容器运行 MySQL、Redis、RabbitMQ、Mailpit 与 RustFS，再用 pnpm 在本机启动
    API（3000）、Web（3001）与 Admin（3002），便于热更新开发。

    Action 为 mobile 时管理 Android 客户端（apps/mobile，Expo React Native）：环境检查、依赖与
    Gradle 国内镜像安装、prebuild、Debug / Release APK 打包、安装到雷电模拟器 / 真机、启动 Metro、
    日志与代码检查等，详见 -MobileTask 与 apps/mobile/README.md。

.PARAMETER Action
    要执行的操作，默认 status：
      up        启动目标服务并等待健康检查（API / Web / Admin 会先重新构建镜像）
      down      停止并移除全部容器（保留数据卷）
      restart   重启目标服务并等待健康检查
      reset     删除数据卷后重新启动目标服务（会清空数据库与对象存储，需确认）
      build     重新构建 API / Web / Admin 镜像
      logs      查看目标服务日志
      cli       进入 MySQL 命令行
      status    查看容器状态与访问地址
      init      删除业务库并重新执行建表 SQL 与演示数据（需确认）
      pull      拉取 MySQL / Redis / RabbitMQ / Mailpit / RustFS 镜像，并以最新基础镜像重建应用
      dev       启动 MySQL / Redis / RabbitMQ / Mailpit / RustFS 容器后，在本机运行 pnpm dev（三端热更新）
      obs       启动可观测性栈（Alloy + Prometheus + Loki + Tempo + Grafana），不包含业务容器
      mobile    管理 Android 客户端（配合 -MobileTask 使用；忽略 -Target）

    obs 目标可用于 up / restart / logs / pull / status / reset；down 始终带上 observability profile，
    确保通过 obs 动作启动的容器与数据卷不会被遗留。

.PARAMETER MobileTask
    Action 为 mobile 时执行的任务，默认 status（也可作为第二个位置参数：manage.ps1 mobile release）：
      status    查看移动端工具链、设备、镜像注入与 APK 产物状态
      setup     安装 monorepo 依赖（pnpm install）与 Gradle 国内镜像 init 脚本
      prebuild  重新生成 android/ 原生工程（expo prebuild --clean，应用图标、国内镜像与 CMake 配置）
      start     启动 Metro 开发服务（--dev-client --localhost，自动 adb reverse）
      run       构建 Debug APK（按目标设备 ABI）、安装到设备、adb reverse 并启动 Metro 打开 App
      debug     仅构建 Debug APK（默认按已连接设备 ABI，无设备时 x86_64）
      release   构建 Release APK（默认 arm64-v8a + x86_64，并复制到 dist/android/）
      install   安装已有 APK 到设备（默认 release，可 -Variant debug）
      check     依次执行 TypeScript 类型检查、ESLint、Vitest 单元测试与 expo-doctor
      clean     停止 Gradle 守护进程并清理 android/、.expo/、dist/ 与本地模块构建产物
      devices   列出 adb 设备（型号 / Android 版本 / ABI）与网络提示
      logcat    查看 App 日志（配合 -Follow 持续跟踪、-Tail 指定行数）

.PARAMETER Target
    操作目标，默认 all（仅容器相关操作使用，dev / mobile 忽略）：
      mysql  仅 MySQL
      redis  仅 Redis 缓存与限流
      rabbitmq 仅 RabbitMQ 消息队列
      mailpit 仅 Mailpit 开发邮件捕获
      rustfs 仅 RustFS 对象存储
      obs    仅可观测性栈（Alloy / Prometheus / Loki / Tempo / Grafana）
      api    仅 API（自动启动依赖的 MySQL / Redis / RustFS）
      web    仅 Web（自动启动依赖的 API / MySQL / Redis / RustFS）
      admin  仅 Admin（自动启动依赖的 API / MySQL / Redis / RustFS）
      all    MySQL + Redis + RabbitMQ + Mailpit + RustFS + API + Web + Admin（不含 obs）

.PARAMETER Force
    reset / init 跳过二次确认；build 时禁用 Docker 构建缓存；
    mobile debug / release 向 Gradle 传 --no-build-cache；mobile start / run 清除 Metro 缓存（--clear）。

.PARAMETER Follow
    logs / mobile logcat 操作是否持续跟踪输出。

.PARAMETER Tail
    logs / mobile logcat 显示的最后行数，默认 200。

.PARAMETER TimeoutSeconds
    up / restart / reset 等待健康检查的超时秒数，默认 120。

.PARAMETER NoWait
    up / restart / reset 启动后不等待健康检查。

.PARAMETER Variant
    mobile install 安装的 APK 类型：release（默认）或 debug。

.PARAMETER Arch
    mobile debug / release / run 的目标 ABI，多个用英文逗号分隔（如 arm64-v8a,x86_64）。
    留空时：debug 按已连接设备 ABI（无设备回退 x86_64，多设备时需配合 -Device 或显式 -Arch）；
    release 使用 gradle.properties 默认（arm64-v8a,x86_64）。

.PARAMETER Port
    mobile start / run 的 Metro 端口，默认 8081（端口被占用时可改为 8090 等）。

.PARAMETER Device
    目标 adb 设备序列号（如 emulator-5554）。存在多个在线设备时必填。

.PARAMETER ApiBaseUrl
    构建 / 启动 Metro 时注入 EXPO_PUBLIC_API_BASE_URL（如 http://172.16.1.2:3000）。
    留空时沿用当前环境变量或应用内默认（http://172.16.1.2:3100，可在应用「服务器设置」修改）。

.EXAMPLE
    pwsh ./manage.ps1 up

.EXAMPLE
    pwsh ./manage.ps1 up -Target mysql

.EXAMPLE
    pwsh ./manage.ps1 up -Target admin

.EXAMPLE
    pwsh ./manage.ps1 build -Target admin

.EXAMPLE
    pwsh ./manage.ps1 logs -Target api -Follow -Tail 500

.EXAMPLE
    pwsh ./manage.ps1 reset -Force

.EXAMPLE
    pwsh ./manage.ps1 init

.EXAMPLE
    pwsh ./manage.ps1 status

.EXAMPLE
    pwsh ./manage.ps1 dev

.EXAMPLE
    pwsh ./manage.ps1 obs

.EXAMPLE
    pwsh ./manage.ps1 restart -Target obs

.EXAMPLE
    pwsh ./manage.ps1 logs -Target obs -Follow

.EXAMPLE
    pwsh ./manage.ps1 mobile status

.EXAMPLE
    pwsh ./manage.ps1 mobile setup

.EXAMPLE
    pwsh ./manage.ps1 mobile prebuild

.EXAMPLE
    pwsh ./manage.ps1 mobile run

.EXAMPLE
    pwsh ./manage.ps1 mobile debug -Arch arm64-v8a

.EXAMPLE
    pwsh ./manage.ps1 mobile release

.EXAMPLE
    pwsh ./manage.ps1 mobile install -Variant debug -Device emulator-5554

.EXAMPLE
    pwsh ./manage.ps1 mobile start -Port 8090

.EXAMPLE
    pwsh ./manage.ps1 mobile logcat -Follow

.EXAMPLE
    pwsh ./manage.ps1 mobile check
#>
#Requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet('up', 'down', 'restart', 'reset', 'build', 'logs', 'cli', 'status', 'init', 'pull', 'dev', 'obs', 'mobile')]
    [string]$Action = 'status',

    [Parameter(Position = 1)]
    [ValidateSet('status', 'setup', 'prebuild', 'start', 'run', 'debug', 'release', 'install', 'check', 'clean', 'devices', 'logcat')]
    [string]$MobileTask = 'status',

    [ValidateSet('mysql', 'redis', 'rabbitmq', 'mailpit', 'rustfs', 'obs', 'api', 'web', 'admin', 'all')]
    [string]$Target = 'all',

    [switch]$Force,
    [switch]$Follow,

    [ValidateRange(1, 10000)]
    [int]$Tail = 200,

    [ValidateRange(5, 600)]
    [int]$TimeoutSeconds = 120,

    [switch]$NoWait,

    # ---------- 移动端（-Action mobile）参数 ----------
    [ValidateSet('debug', 'release')]
    [string]$Variant = 'release',

    # 目标 ABI，多个用英文逗号分隔（如 arm64-v8a,x86_64）；留空时自动选择
    [string]$Arch = '',

    [ValidateRange(1024, 65535)]
    [int]$Port = 8081,

    # adb 设备序列号（多设备时必填，如 emulator-5554）
    [string]$Device = '',

    # 构建 / 启动 Metro 时注入 EXPO_PUBLIC_API_BASE_URL
    [string]$ApiBaseUrl = ''
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# 统一 UTF-8 输出，避免中文在重定向/管道中乱码
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptRoot = $PSScriptRoot
$ComposeFile = Join-Path $ScriptRoot 'scripts/docker-compose.yml'
$MonorepoRoot = Join-Path $ScriptRoot 'gallery-monorepo'
$DatabaseName = 'sylvie_gallery'
$MobileDir = Join-Path $MonorepoRoot 'apps/mobile'
$MobileAndroidDir = Join-Path $MobileDir 'android'
$AllowedMobileAbis = @('arm64-v8a', 'x86_64', 'armeabi-v7a', 'x86')

$ContainerNames = @{
    mysql      = 'sylvie-mysql'
    redis      = 'sylvie-redis'
    rabbitmq   = 'sylvie-rabbitmq'
    mailpit    = 'sylvie-mailpit'
    rustfs     = 'sylvie-rustfs'
    api        = 'sylvie-api'
    web        = 'sylvie-web'
    admin      = 'sylvie-admin'
    alloy      = 'sylvie-alloy'
    prometheus = 'sylvie-prometheus'
    loki       = 'sylvie-loki'
    tempo      = 'sylvie-tempo'
    grafana    = 'sylvie-grafana'
}

$AppServices = @('api', 'web', 'admin')

# 可观测性栈使用 compose profile 隔离，默认不启动；由 obs 动作或 -Target obs 管理
$ObsServices = @('alloy', 'prometheus', 'loki', 'tempo', 'grafana')
$BusinessServices = @('mysql', 'redis', 'rabbitmq', 'mailpit', 'rustfs', 'api', 'web', 'admin')

function Assert-Prerequisites {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw '未找到 docker 命令，请先安装并启动 Docker Desktop。'
    }

    if (-not (Test-Path -LiteralPath $ComposeFile)) {
        throw "未找到 compose 文件：$ComposeFile"
    }

    & docker compose version *> $null
    if ($LASTEXITCODE -ne 0) {
        throw '当前 docker 不支持 compose v2，请升级 Docker Desktop。'
    }
}

function Assert-NodePrerequisites {
    if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
        throw '未找到 pnpm 命令，请先安装 Node.js，并执行 corepack enable（或 npm install -g pnpm）。'
    }

    if (-not (Test-Path -LiteralPath (Join-Path $MonorepoRoot 'package.json'))) {
        throw "未找到 monorepo 目录：$MonorepoRoot"
    }
}

function Invoke-Compose {
    param(
        [Parameter(Mandatory)]
        [string[]]$ComposeArgs
    )

    & docker compose --file $ComposeFile @ComposeArgs
    if ($LASTEXITCODE -ne 0) {
        throw "docker compose $($ComposeArgs -join ' ') 执行失败（退出码 $LASTEXITCODE）。"
    }
}

function Get-TargetServices {
    switch ($Target) {
        'mysql' { return @('mysql') }
        'redis' { return @('redis') }
        'rabbitmq' { return @('rabbitmq') }
        'mailpit' { return @('mailpit') }
        'rustfs' { return @('rustfs') }
        'obs' { return $ObsServices }
        'api' { return @('api') }
        'web' { return @('web') }
        'admin' { return @('admin') }
        default { return $BusinessServices }
    }
}

# 当前 Target 是否指向可观测性栈（用于判断是否需要 --profile observability）
function Test-ObsTarget {
    $services = Get-TargetServices
    return [bool]($services | Where-Object { $ObsServices -contains $_ })
}

# 仅当目标包含 obs 时返回 compose 的 profile 全局参数
function Get-ObsProfileArgs {
    if (Test-ObsTarget) {
        return @('--profile', 'observability')
    }
    return @()
}

# 等待就绪时连同 compose 自动启动的上游服务一起检查
function Get-WaitServices {
    $services = Get-TargetServices
    $result = @()

    if (Test-ObsTarget) {
        $result += $ObsServices
    }
    if ($services -contains 'mysql' -or $services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'mysql'
    }
    if ($services -contains 'redis' -or $services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'redis'
    }
    if ($services -contains 'rabbitmq' -or $services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'rabbitmq'
    }
    if ($services -contains 'mailpit' -or $services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'mailpit'
    }
    if ($services -contains 'rustfs' -or $services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'rustfs'
    }
    if ($services -contains 'api' -or $services -contains 'web' -or $services -contains 'admin') {
        $result += 'api'
    }
    if ($services -contains 'web') {
        $result += 'web'
    }
    if ($services -contains 'admin') {
        $result += 'admin'
    }

    return $result
}

function Get-ContainerHealth {
    param(
        [Parameter(Mandatory)]
        [string]$ContainerName
    )

    $result = & docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' $ContainerName 2>$null
    if ($LASTEXITCODE -ne 0) {
        return $null
    }

    return ($result | Select-Object -First 1)
}

function Get-DisplayName {
    param([string]$Service)
    switch ($Service) {
        'mysql' { 'MySQL' }
        'redis' { 'Redis' }
        'rabbitmq' { 'RabbitMQ' }
        'mailpit' { 'Mailpit' }
        'rustfs' { 'RustFS' }
        'api' { 'API' }
        'web' { 'Web' }
        'admin' { 'Admin' }
        'alloy' { 'Alloy' }
        'prometheus' { 'Prometheus' }
        'loki' { 'Loki' }
        'tempo' { 'Tempo' }
        'grafana' { 'Grafana' }
        default { $Service }
    }
}

function Wait-ContainerHealthy {
    param(
        [Parameter(Mandatory)]
        [string]$ContainerName,

        [Parameter(Mandatory)]
        [string]$DisplayName
    )

    if ($NoWait) {
        Write-Host '已跳过健康检查等待。' -ForegroundColor DarkGray
        return
    }

    Write-Host "等待 $DisplayName 就绪（最长 ${TimeoutSeconds}s）..." -ForegroundColor Cyan
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)

    while ((Get-Date) -lt $deadline) {
        $status = Get-ContainerHealth -ContainerName $ContainerName

        switch ($status) {
            'healthy' {
                Write-Host "$DisplayName 已就绪。" -ForegroundColor Green
                return
            }
            'running' {
                # 未配置 healthcheck 的服务，容器运行即视为就绪
                Write-Host "$DisplayName 已启动。" -ForegroundColor Green
                return
            }
            'unhealthy' {
                throw "$DisplayName 健康检查失败，请执行：pwsh ./manage.ps1 logs -Target $Target -Follow"
            }
            default {
                Start-Sleep -Seconds 2
            }
        }
    }

    throw "等待 $DisplayName 就绪超时（${TimeoutSeconds}s），请执行：pwsh ./manage.ps1 logs -Target $Target -Follow"
}

function Wait-TargetHealthy {
    foreach ($service in (Get-WaitServices)) {
        Wait-ContainerHealthy -ContainerName $ContainerNames[$service] -DisplayName (Get-DisplayName $service)
    }
}

function Confirm-Destructive {
    param(
        [Parameter(Mandatory)]
        [string]$Message
    )

    if ($Force) {
        return
    }

    $answer = Read-Host "$Message 输入 YES 继续"
    if ($answer -ne 'YES') {
        Write-Host '已取消。' -ForegroundColor Yellow
        exit 0
    }
}

function Assert-TargetIncludes {
    param(
        [Parameter(Mandatory)]
        [string]$Service,
        [Parameter(Mandatory)]
        [string]$ActionName
    )

    $services = Get-TargetServices
    if ($services -notcontains $Service) {
        throw "$ActionName 需要目标包含 $Service，请使用 -Target $Service 或 -Target all。"
    }
}

function Get-EnvValue {
    param(
        [Parameter(Mandatory)]
        [string]$Name,
        [Parameter(Mandatory)]
        [string]$Default
    )

    $envPath = Join-Path $ScriptRoot 'scripts/.env'
    if (Test-Path -LiteralPath $envPath) {
        $line = Get-Content -LiteralPath $envPath |
            Where-Object { $_ -match "^\s*$([regex]::Escape($Name))\s*=" } |
            Select-Object -Last 1
        if ($line) {
            return ($line -split '=', 2)[1].Trim()
        }
    }

    return $Default
}

# 可观测性栈访问地址；obs 动作与 status / restart 等复用
function Write-ObsAccessUrls {
    $grafanaPort = Get-EnvValue -Name 'GRAFANA_PORT' -Default '3030'
    $prometheusPort = Get-EnvValue -Name 'PROMETHEUS_PORT' -Default '9090'
    $lokiPort = Get-EnvValue -Name 'LOKI_PORT' -Default '3100'
    $tempoPort = Get-EnvValue -Name 'TEMPO_PORT' -Default '3200'
    $alloyUiPort = Get-EnvValue -Name 'ALLOY_UI_PORT' -Default '12345'

    Write-Host ''
    Write-Host '可观测性栈访问地址（以 scripts/.env 为准）：' -ForegroundColor Cyan
    Write-Host "  Grafana     http://localhost:$grafanaPort（admin / 123456）"
    Write-Host "  Prometheus  http://localhost:$prometheusPort"
    Write-Host "  Loki        http://localhost:$lokiPort"
    Write-Host "  Tempo       http://localhost:$tempoPort"
    Write-Host "  Alloy UI    http://localhost:$alloyUiPort"
}

# 打印可观测性栈容器状态；返回是否有容器已启动
function Write-ObsStatus {
    Write-Host ''
    Write-Host '可观测性栈：' -ForegroundColor Cyan

    $running = $false
    foreach ($service in $ObsServices) {
        $container = $ContainerNames[$service]
        $health = Get-ContainerHealth -ContainerName $container

        if ($null -eq $health) {
            Write-Host "  $service（$container）未启动，执行 pwsh ./manage.ps1 obs 启动。" -ForegroundColor DarkGray
            continue
        }

        $running = $true
        $color = if ($health -eq 'healthy' -or $health -eq 'running') {
            'Green'
        }
        elseif ($health -eq 'unhealthy') {
            'Red'
        }
        else {
            'Yellow'
        }
        Write-Host "  $service（$container）状态：$health" -ForegroundColor $color
    }

    return $running
}

function Write-AccessUrls {
    param(
        [switch]$IncludeObs
    )

    $apiPort = Get-EnvValue -Name 'API_PORT' -Default '3000'
    $webPort = Get-EnvValue -Name 'WEB_PORT' -Default '8080'
    $adminPort = Get-EnvValue -Name 'ADMIN_PORT' -Default '8081'
    $rustfsConsolePort = Get-EnvValue -Name 'S3_CONSOLE_PORT' -Default '9001'

    if ($Target -ne 'obs') {
        Write-Host ''
        Write-Host '访问地址（以 scripts/.env 为准）：' -ForegroundColor Cyan
    }
    if ($Target -in @('web', 'all')) {
        Write-Host "  前台 Web      http://localhost:$webPort"
    }
    if ($Target -in @('admin', 'all')) {
        Write-Host "  管理后台      http://localhost:$adminPort"
    }
    if ($Target -in @('api', 'web', 'admin', 'all')) {
        Write-Host "  API 健康检查  http://localhost:$apiPort/health"
    }
    if ($Target -in @('rustfs', 'all')) {
        Write-Host "  RustFS 控制台 http://localhost:$rustfsConsolePort"
    }
    if ($Target -in @('mysql', 'all')) {
        $mysqlPort = Get-EnvValue -Name 'MYSQL_PORT' -Default '3306'
        Write-Host "  MySQL         localhost:$mysqlPort（库 $DatabaseName）"
    }
    if ($Target -in @('redis', 'all')) {
        $redisPort = Get-EnvValue -Name 'REDIS_PORT' -Default '6379'
        Write-Host "  Redis         localhost:$redisPort"
    }
    if ($Target -in @('rabbitmq', 'all')) {
        $rabbitPort = Get-EnvValue -Name 'RABBITMQ_PORT' -Default '5672'
        Write-Host "  RabbitMQ      localhost:$rabbitPort（AMQP）"
    }
    if ($Target -in @('mailpit', 'all')) {
        $mailpitUiPort = Get-EnvValue -Name 'MAILPIT_UI_PORT' -Default '8025'
        $mailpitSmtpPort = Get-EnvValue -Name 'MAILPIT_SMTP_PORT' -Default '1025'
        Write-Host "  Mailpit       http://localhost:$mailpitUiPort（SMTP $mailpitSmtpPort）"
    }
    if ($Target -ne 'obs') {
        Write-Host '  后台演示账号  admin / 123456'
    }

    if ($IncludeObs) {
        Write-ObsAccessUrls
    }
}

function Invoke-MySqlInit {
    Write-Host '重新初始化数据库（删除业务库后重跑建表 SQL 与演示数据）...' -ForegroundColor Cyan

    Invoke-Compose -ComposeArgs @(
        'exec', '-T', 'mysql', 'sh', '-c',
        "MYSQL_PWD=`"`$MYSQL_ROOT_PASSWORD`" mysql -uroot -e `"DROP DATABASE IF EXISTS $DatabaseName`""
    )
    Invoke-Compose -ComposeArgs @(
        'exec', '-T', 'mysql', 'sh', '-c',
        'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot < /docker-entrypoint-initdb.d/01-schema.sql'
    )
    Invoke-Compose -ComposeArgs @(
        'exec', '-T', 'mysql', 'sh', '-c',
        'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot < /docker-entrypoint-initdb.d/02-demo-data.sql'
    )

    # 业务库重建后重启 API，丢弃指向旧库的数据库连接池
    if ((Get-TargetServices) -contains 'api' -and $null -ne (Get-ContainerHealth -ContainerName $ContainerNames['api'])) {
        Write-Host '重启 API 以重建数据库连接池...' -ForegroundColor Cyan
        Invoke-Compose -ComposeArgs @('restart', 'api')
        Wait-ContainerHealthy -ContainerName $ContainerNames['api'] -DisplayName 'API'
    }

    Write-Host '初始化完成。' -ForegroundColor Green
}

function Invoke-DevMode {
    Assert-Prerequisites
    Assert-NodePrerequisites

    Write-Host '停止容器化应用服务，释放 3000 / 3001 / 3002 端口...' -ForegroundColor DarkGray
    & docker compose --file $ComposeFile stop api web admin *> $null

    Invoke-Compose -ComposeArgs @('up', '-d', 'mysql', 'redis', 'rabbitmq', 'mailpit', 'rustfs')
    Write-Host '等待 MySQL / Redis / Mailpit / RustFS 就绪...' -ForegroundColor Cyan
    foreach ($service in @('mysql', 'redis', 'rabbitmq', 'mailpit', 'rustfs')) {
        Wait-ContainerHealthy -ContainerName $ContainerNames[$service] -DisplayName (Get-DisplayName $service)
    }

    Write-Host ''
    Write-Host '启动本地开发服务（Ctrl+C 结束）：' -ForegroundColor Cyan
    Write-Host '  API    http://localhost:3000'
    Write-Host '  前台   http://localhost:3001'
    Write-Host '  后台   http://localhost:3002（admin / 123456）'
    Write-Host ''

    Push-Location $MonorepoRoot
    try {
        & pnpm dev
        if ($LASTEXITCODE -ne 0) {
            throw "pnpm dev 执行失败（退出码 $LASTEXITCODE）。"
        }
    }
    finally {
        Pop-Location
    }
}

# ============================================================================
# Android 客户端（Expo React Native）相关命令
#   通过 `pwsh ./manage.ps1 mobile <MobileTask>` 调用；原生工程与构建流程见
#   apps/mobile/README.md。构建与安装依赖 JDK 17、ANDROID_HOME 与 adb。
# ============================================================================

function Assert-MobilePrerequisites {
    if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
        throw '未找到 pnpm 命令，请先安装 Node.js，并执行 corepack enable（或 npm install -g pnpm）。'
    }

    if (-not (Test-Path -LiteralPath (Join-Path $MobileDir 'package.json'))) {
        throw "未找到移动端工程目录：$MobileDir"
    }
}

function Get-AndroidSdkRoot {
    if ($env:ANDROID_HOME) {
        return $env:ANDROID_HOME
    }
    if ($env:ANDROID_SDK_ROOT) {
        return $env:ANDROID_SDK_ROOT
    }
    return $null
}

function Assert-MobileBuildPrerequisites {
    Assert-MobilePrerequisites

    if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
        throw '未找到 java 命令，请安装 JDK 17 并配置 JAVA_HOME / PATH。'
    }

    $sdkRoot = Get-AndroidSdkRoot
    if (-not $sdkRoot -or -not (Test-Path -LiteralPath $sdkRoot)) {
        throw '未找到 Android SDK。请设置环境变量 ANDROID_HOME（例如 D:\MyApp\android\sdk），并安装 Platform 37.x、Build-Tools 37.0.0 与 CMake 4.1.2。'
    }

    if ($IsWindows -and -not (Get-ModernCmakeVersion)) {
        Write-Host '提示：未在 Android SDK 中检测到 CMake 4.x；Windows 下 pnpm 深层路径可能触发 ninja 构建循环，建议通过 SDK Manager 安装 CMake 4.1.2。' -ForegroundColor Yellow
    }
}

function Get-AdbPath {
    $command = Get-Command adb -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }

    $sdkRoot = Get-AndroidSdkRoot
    if ($sdkRoot) {
        $adbName = if ($IsWindows) { 'adb.exe' } else { 'adb' }
        $candidate = Join-Path (Join-Path $sdkRoot 'platform-tools') $adbName
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }

    throw '未找到 adb 命令。请安装 Android SDK Platform-Tools，并将 platform-tools 加入 PATH 或设置 ANDROID_HOME。'
}

function Get-AdbDevices {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath
    )

    $lines = @(& $AdbPath devices 2>$null)
    if ($LASTEXITCODE -ne 0) {
        throw 'adb devices 执行失败，请确认 Android Platform-Tools 正常。'
    }

    $devices = @()
    foreach ($line in $lines) {
        if ($line -match '^(\S+)\s+(device|offline|unauthorized|recovery|sideload|bootloader)\s*$') {
            $devices += [pscustomobject]@{
                Serial = $Matches[1]
                State  = $Matches[2]
            }
        }
    }
    return $devices
}

function Get-AdbDeviceProp {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath,
        [Parameter(Mandatory)]
        [string]$Serial,
        [Parameter(Mandatory)]
        [string]$Name
    )

    $value = & $AdbPath -s $Serial shell getprop $Name 2>$null | Select-Object -First 1
    if ($null -eq $value) {
        return ''
    }
    return ([string]$value).Trim()
}

function Get-AdbDeviceAbi {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath,
        [Parameter(Mandatory)]
        [string]$Serial
    )

    $abi = Get-AdbDeviceProp -AdbPath $AdbPath -Serial $Serial -Name 'ro.product.cpu.abi'
    if ($AllowedMobileAbis -contains $abi) {
        return $abi
    }
    return $null
}

# 解析目标设备：-Device 指定优先；否则要求恰好一个在线设备
function Resolve-AdbDevice {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath
    )

    $devices = @(Get-AdbDevices -AdbPath $AdbPath)
    $online = @($devices | Where-Object { $_.State -eq 'device' })

    if ($Device) {
        $matched = $online | Where-Object { $_.Serial -ieq $Device.Trim() } | Select-Object -First 1
        if (-not $matched) {
            $detail = if ($devices.Count -eq 0) {
                '当前没有任何已连接的设备'
            }
            else {
                "当前设备：$((($devices | ForEach-Object { "$($_.Serial)（$($_.State)）" }) -join '、'))"
            }
            throw "未找到在线设备 `"$Device`"（$detail）。请先启动模拟器 / 连接真机并确认 USB 调试已授权。"
        }
        # 返回 adb 报告的真实大小写序列号（adb -s 区分大小写）
        return [string]$matched.Serial
    }

    if ($online.Count -eq 0) {
        $detail = if ($devices.Count -gt 0) {
            "检测到设备但状态不可用：$((($devices | ForEach-Object { "$($_.Serial)（$($_.State)）" }) -join '、'))"
        }
        else {
            'adb devices 为空'
        }
        throw "未检测到在线 Android 设备（$detail）。请先启动雷电模拟器 / 连接真机并确认 USB 调试已授权。"
    }

    if ($online.Count -gt 1) {
        throw "检测到多个在线设备：$((($online | ForEach-Object { $_.Serial }) -join '、'))。请使用 -Device <serial> 指定目标设备。"
    }

    return $online[0].Serial
}

function Invoke-Adb {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath,
        [string]$Serial = '',
        [Parameter(Mandatory)]
        [string[]]$AdbArgs
    )

    $allArgs = @()
    if ($Serial) {
        $allArgs += @('-s', $Serial)
    }
    $allArgs += $AdbArgs

    & $AdbPath @allArgs
    if ($LASTEXITCODE -ne 0) {
        throw "adb $($AdbArgs -join ' ') 执行失败（退出码 $LASTEXITCODE）。"
    }
}

function Get-AndroidCmakeVersions {
    $sdkRoot = Get-AndroidSdkRoot
    if (-not $sdkRoot) {
        return @()
    }

    $cmakeDir = Join-Path $sdkRoot 'cmake'
    if (-not (Test-Path -LiteralPath $cmakeDir)) {
        return @()
    }

    return @(
        Get-ChildItem -LiteralPath $cmakeDir -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } |
            Sort-Object { [version]$_.Name } |
            ForEach-Object { $_.Name }
    )
}

function Get-ModernCmakeVersion {
    $versions = @(Get-AndroidCmakeVersions | Where-Object { [int](($_ -split '\.')[0]) -ge 4 })
    if ($versions.Count -eq 0) {
        return $null
    }
    return $versions[-1]
}

function Get-GradleInitScriptPath {
    $gradleHome = if ($env:GRADLE_USER_HOME) {
        $env:GRADLE_USER_HOME
    }
    else {
        Join-Path $HOME '.gradle'
    }
    return (Join-Path (Join-Path $gradleHome 'init.d') 'sylvie-china-mirrors.gradle')
}

function Get-MobileVersion {
    $packagePath = Join-Path $MobileDir 'package.json'
    if (Test-Path -LiteralPath $packagePath) {
        try {
            $package = Get-Content -Raw -LiteralPath $packagePath | ConvertFrom-Json
            if ($package.version) {
                return [string]$package.version
            }
        }
        catch {
            # 读取失败时回退默认版本号
        }
    }
    return '1.0.0'
}

function Get-MobileApkPath {
    param(
        [Parameter(Mandatory)]
        [ValidateSet('debug', 'release')]
        [string]$ApkVariant
    )

    $relative = if ($ApkVariant -eq 'release') {
        'app/build/outputs/apk/release/app-release.apk'
    }
    else {
        'app/build/outputs/apk/debug/app-debug.apk'
    }
    return (Join-Path $MobileAndroidDir $relative)
}

function Get-MobileReleaseDistPath {
    return (Join-Path $MobileDir ("dist/android/sylvie-gallery-{0}-release.apk" -f (Get-MobileVersion)))
}

function Set-MobileApiBaseUrlEnvironment {
    if ($ApiBaseUrl) {
        $env:EXPO_PUBLIC_API_BASE_URL = $ApiBaseUrl.Trim()
        Write-Host "已设置 EXPO_PUBLIC_API_BASE_URL=$env:EXPO_PUBLIC_API_BASE_URL" -ForegroundColor DarkGray
    }
}

function Invoke-MobilePnpm {
    param(
        [Parameter(Mandatory)]
        [string[]]$PnpmArgs,
        [Parameter(Mandatory)]
        [string]$FailureMessage,
        [switch]$InRoot
    )

    $workingDir = if ($InRoot) { $MonorepoRoot } else { $MobileDir }
    Push-Location -LiteralPath $workingDir
    try {
        & pnpm @PnpmArgs
    }
    finally {
        Pop-Location
    }

    if ($LASTEXITCODE -ne 0) {
        throw "$FailureMessage（退出码 $LASTEXITCODE）。"
    }
}

function Invoke-MobileGradle {
    param(
        [Parameter(Mandatory)]
        [string[]]$GradleArgs,
        [string]$Architecture = ''
    )

    $gradleWrapperName = if ($IsWindows) { 'gradlew.bat' } else { 'gradlew' }
    $gradlew = Join-Path $MobileAndroidDir $gradleWrapperName
    if (-not (Test-Path -LiteralPath $gradlew)) {
        throw "未找到 Gradle Wrapper：$gradlew，请先执行 pwsh ./manage.ps1 mobile prebuild。"
    }

    $previousArch = $env:ORG_GRADLE_PROJECT_reactNativeArchitectures
    if ($Architecture) {
        $env:ORG_GRADLE_PROJECT_reactNativeArchitectures = $Architecture
    }

    try {
        Push-Location -LiteralPath $MobileAndroidDir
        try {
            & $gradlew @GradleArgs | Out-Host
        }
        finally {
            Pop-Location
        }

        if ($LASTEXITCODE -ne 0) {
            throw "Gradle 构建失败（退出码 $LASTEXITCODE）。"
        }
    }
    finally {
        if ($null -eq $previousArch) {
            Remove-Item Env:ORG_GRADLE_PROJECT_reactNativeArchitectures -ErrorAction SilentlyContinue
        }
        else {
            $env:ORG_GRADLE_PROJECT_reactNativeArchitectures = $previousArch
        }
    }
}

function Resolve-MobileArchitecture {
    param(
        [string]$Default = '',
        [string]$DeviceSerial = '',
        [string]$AdbPath = ''
    )

    if ($Arch) {
        $parts = @($Arch -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
        $invalid = @($parts | Where-Object { $AllowedMobileAbis -notcontains $_ })
        if ($parts.Count -eq 0 -or $invalid.Count -gt 0) {
            throw "无效的 -Arch `"$Arch`"。可选值：$($AllowedMobileAbis -join '、')；多个 ABI 用英文逗号分隔（如 arm64-v8a,x86_64）。"
        }
        return ($parts -join ',')
    }

    if ($DeviceSerial -and $AdbPath) {
        $abi = Get-AdbDeviceAbi -AdbPath $AdbPath -Serial $DeviceSerial
        if ($abi) {
            return $abi
        }
    }

    return $Default
}

# 未指定 -Arch 时：优先已连接设备的 ABI，否则回退 x86_64（雷电 / 模拟器）
function Resolve-DebugArchitecture {
    if ($Arch) {
        return (Resolve-MobileArchitecture -Default 'x86_64')
    }

    if ($Device) {
        # 显式指定 -Device 时必须解析成功，不能静默回退
        $adbPath = Get-AdbPath
        $serial = Resolve-AdbDevice -AdbPath $adbPath
        $abi = Get-AdbDeviceAbi -AdbPath $adbPath -Serial $serial
        if ($abi) {
            return $abi
        }
        return 'x86_64'
    }

    try {
        $adbPath = Get-AdbPath
        $online = @(Get-AdbDevices -AdbPath $adbPath | Where-Object { $_.State -eq 'device' })
        if ($online.Count -eq 1) {
            $serial = $online[0].Serial
            $abi = Get-AdbDeviceAbi -AdbPath $adbPath -Serial $serial
            if ($abi) {
                return $abi
            }
        }
        elseif ($online.Count -gt 1) {
            $serials = ($online | ForEach-Object { $_.Serial }) -join '、'
            throw "检测到多个在线设备：$serials。请使用 -Device <serial> 指定目标设备，或通过 -Arch 指定 ABI（如 -Arch arm64-v8a,x86_64）。"
        }
    }
    catch {
        if ($_.Exception.Message -like '检测到多个在线设备*') {
            throw
        }
        # adb 不可用时使用回退值
    }

    return 'x86_64'
}

function Ensure-MobileAndroidProject {
    Assert-MobileBuildPrerequisites
    if (-not (Test-Path -LiteralPath (Join-Path $MobileAndroidDir 'settings.gradle'))) {
        Write-Host '未检测到 android/ 原生工程，先执行 prebuild...' -ForegroundColor Yellow
        Invoke-MobilePrebuild
    }
}

function Test-MobilePrebuildConfiguration {
    $settingsPath = Join-Path $MobileAndroidDir 'settings.gradle'
    $rootBuildPath = Join-Path $MobileAndroidDir 'build.gradle'
    $appBuildPath = Join-Path $MobileAndroidDir 'app/build.gradle'
    $wrapperPath = Join-Path $MobileAndroidDir 'gradle/wrapper/gradle-wrapper.properties'

    foreach ($path in @($settingsPath, $rootBuildPath, $appBuildPath, $wrapperPath)) {
        if (-not (Test-Path -LiteralPath $path)) {
            throw "prebuild 产物缺失：$path"
        }
    }

    $settings = Get-Content -Raw -LiteralPath $settingsPath
    $rootBuild = Get-Content -Raw -LiteralPath $rootBuildPath
    $appBuild = Get-Content -Raw -LiteralPath $appBuildPath
    $wrapper = Get-Content -Raw -LiteralPath $wrapperPath

    $mirrorDisabled = $env:SYLVIE_GRADLE_MIRROR -eq 'off'
    $mirrorInjected = $settings.Contains('sylvie-china-mirrors') -and $rootBuild.Contains('sylvie-china-mirrors')
    $wrapperMirror = $wrapper.Contains('mirrors.cloud.tencent.com')
    $cmakeLibrary = $rootBuild.Contains('sylvie-cmake-version')
    $cmakeApp = $appBuild.Contains('sylvie-cmake-app')

    if (-not $mirrorDisabled -and (-not $mirrorInjected -or -not $wrapperMirror)) {
        throw 'Gradle 国内镜像注入失败：请检查 plugins/withAndroidMirrors.js 与 scripts/gradle-china-mirrors.init.gradle。'
    }

    $mirrorLabel = if ($mirrorInjected) { '已注入' } else { '未注入' }
    $wrapperLabel = if ($wrapperMirror) { '腾讯云镜像' } else { '官方源' }
    Write-Host "  国内镜像：settings/build $mirrorLabel · wrapper $wrapperLabel" -ForegroundColor Green

    $modernCmake = Get-ModernCmakeVersion
    if ($cmakeLibrary -and $cmakeApp) {
        Write-Host '  CMake 版本：library + app 已指定现代 CMake（Windows 长路径安全）' -ForegroundColor Green
    }
    elseif ($IsWindows -and -not $modernCmake) {
        Write-Host '  CMake 版本：未检测到 CMake 4.x，Windows 长路径下可能触发 ninja 构建循环；请安装 Android SDK CMake 4.1.2。' -ForegroundColor Yellow
    }
    else {
        Write-Host '  CMake 版本：未注入（非 Windows 或本机无 CMake 4.x，使用 AGP 默认）' -ForegroundColor DarkGray
    }

    Write-Host 'Android 原生工程已就绪。' -ForegroundColor Green
}

function Invoke-MobileSetup {
    Assert-MobilePrerequisites

    Write-Host '1/2 安装 monorepo 依赖（pnpm install）...' -ForegroundColor Cyan
    Invoke-MobilePnpm -PnpmArgs @('install') -FailureMessage 'pnpm install 失败' -InRoot

    Write-Host '2/2 安装 Gradle 国内镜像 init 脚本...' -ForegroundColor Cyan
    $installScript = Join-Path $MobileDir 'scripts/install-gradle-mirrors.mjs'
    & node $installScript
    if ($LASTEXITCODE -ne 0) {
        throw 'Gradle 镜像 init 脚本安装失败。'
    }

    Write-Host ''
    Write-Host '环境准备完成，后续步骤：' -ForegroundColor Green
    Write-Host '  pwsh ./manage.ps1 mobile prebuild   # 首次生成 android/ 原生工程'
    Write-Host '  pwsh ./manage.ps1 mobile run        # 连接设备后构建 Debug、安装并启动 Metro'
    Write-Host '  pwsh ./manage.ps1 mobile release    # 打包 Release APK'
}

function Invoke-MobilePrebuild {
    Assert-MobilePrerequisites

    Write-Host '重新生成 Android 原生工程（图标、Gradle 国内镜像、CMake 版本）...' -ForegroundColor Cyan
    Invoke-MobilePnpm -PnpmArgs @('exec', 'expo', 'prebuild', '--platform', 'android', '--clean', '--no-install') -FailureMessage 'Expo prebuild 失败'
    Test-MobilePrebuildConfiguration
}

function Build-MobileDebugApk {
    param(
        [Parameter(Mandatory)]
        [string]$Architecture
    )

    $gradleArgs = @()
    if ($Force) {
        $gradleArgs += '--no-build-cache'
    }
    $gradleArgs += @(':app:assembleDebug', '--console=plain')

    Write-Host "构建 Debug APK（ABI：$Architecture）..." -ForegroundColor Cyan
    Invoke-MobileGradle -GradleArgs $gradleArgs -Architecture $Architecture

    $apkPath = Get-MobileApkPath -ApkVariant 'debug'
    if (-not (Test-Path -LiteralPath $apkPath)) {
        throw "未找到 Debug APK：$apkPath"
    }

    $sizeMb = [math]::Round((Get-Item -LiteralPath $apkPath).Length / 1MB, 1)
    Write-Host "Debug APK 构建完成：$apkPath（$sizeMb MB）" -ForegroundColor Green
    return $apkPath
}

function Invoke-MobileDebug {
    Assert-MobileBuildPrerequisites
    Set-MobileApiBaseUrlEnvironment
    # 先校验 -Arch / 解析设备 ABI，避免参数错误仍触发 prebuild
    $architecture = Resolve-DebugArchitecture
    Ensure-MobileAndroidProject

    $null = Build-MobileDebugApk -Architecture $architecture
    Write-Host '安装到设备：pwsh ./manage.ps1 mobile install -Variant debug' -ForegroundColor DarkGray
    Write-Host '开发联调：  pwsh ./manage.ps1 mobile run' -ForegroundColor DarkGray
}

function Invoke-MobileRelease {
    Assert-MobileBuildPrerequisites
    Set-MobileApiBaseUrlEnvironment
    # 先校验 -Arch，避免参数错误仍触发 prebuild
    $architecture = ''
    if ($Arch) {
        $architecture = Resolve-MobileArchitecture -Default 'arm64-v8a,x86_64'
    }
    $archLabel = if ($architecture) { $architecture } else { 'arm64-v8a,x86_64（gradle.properties 默认）' }
    Ensure-MobileAndroidProject

    $gradleArgs = @()
    if ($Force) {
        $gradleArgs += '--no-build-cache'
    }
    $gradleArgs += @(':app:assembleRelease', '--console=plain')

    Write-Host "构建 Release APK（ABI：$archLabel）..." -ForegroundColor Cyan
    Write-Host '首次编译 C++ 与 R8 压缩耗时较长，请耐心等待...' -ForegroundColor DarkGray
    Invoke-MobileGradle -GradleArgs $gradleArgs -Architecture $architecture

    $apkPath = Get-MobileApkPath -ApkVariant 'release'
    if (-not (Test-Path -LiteralPath $apkPath)) {
        throw "未找到 Release APK：$apkPath"
    }

    $distPath = Get-MobileReleaseDistPath
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $distPath) | Out-Null
    Copy-Item -LiteralPath $apkPath -Destination $distPath -Force

    $sizeMb = [math]::Round((Get-Item -LiteralPath $apkPath).Length / 1MB, 1)
    Write-Host "Release APK 构建完成：$apkPath（$sizeMb MB）" -ForegroundColor Green
    Write-Host "交付副本：$distPath" -ForegroundColor Green
    Write-Host '安装到设备：pwsh ./manage.ps1 mobile install -Variant release' -ForegroundColor DarkGray
}

function Invoke-MobileInstall {
    Assert-MobilePrerequisites

    $adbPath = Get-AdbPath
    $serial = Resolve-AdbDevice -AdbPath $adbPath
    $apkPath = Get-MobileApkPath -ApkVariant $Variant

    if (-not (Test-Path -LiteralPath $apkPath) -and $Variant -eq 'release') {
        $distPath = Get-MobileReleaseDistPath
        if (Test-Path -LiteralPath $distPath) {
            $apkPath = $distPath
        }
    }

    if (-not (Test-Path -LiteralPath $apkPath)) {
        throw "未找到 $Variant APK：$apkPath。请先执行 pwsh ./manage.ps1 mobile $Variant 构建。"
    }

    Write-Host "安装 $apkPath → 设备 $serial ..." -ForegroundColor Cyan
    Invoke-Adb -AdbPath $adbPath -Serial $serial -AdbArgs @('install', '-r', $apkPath)
    Write-Host '安装完成。' -ForegroundColor Green
}

function Invoke-MobileStart {
    Assert-MobilePrerequisites
    Set-MobileApiBaseUrlEnvironment

    $adbPath = $null
    $serial = ''
    if ($Device) {
        # 显式 -Device 解析失败时直接报错，不静默跳过端口转发
        $adbPath = Get-AdbPath
        $serial = Resolve-AdbDevice -AdbPath $adbPath
    }
    else {
        try {
            $adbPath = Get-AdbPath
            $online = @(Get-AdbDevices -AdbPath $adbPath | Where-Object { $_.State -eq 'device' })
            if ($online.Count -eq 1) {
                $serial = $online[0].Serial
            }
            elseif ($online.Count -gt 1) {
                Write-Host '检测到多个在线设备，未自动建立端口转发；可使用 -Device <serial> 指定。' -ForegroundColor Yellow
            }
        }
        catch {
            Write-Host "跳过 adb 端口转发：$($_.Exception.Message)" -ForegroundColor DarkGray
        }
    }

    if ($serial) {
        try {
            Invoke-Adb -AdbPath $adbPath -Serial $serial -AdbArgs @('reverse', "tcp:$Port", "tcp:$Port")
            Write-Host "已建立端口转发：adb reverse tcp:$Port tcp:$Port（设备 $serial）" -ForegroundColor DarkGray
        }
        catch {
            Write-Host "adb 端口转发失败：$($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
    elseif (-not $Device) {
        Write-Host "提示：连接设备后可执行 adb reverse tcp:$Port tcp:$Port，使 App 通过 localhost:$Port 连接 Metro。" -ForegroundColor DarkGray
    }

    $metroArgs = @('exec', 'expo', 'start', '--dev-client', '--localhost', '--port', "$Port")
    if ($Force) {
        $metroArgs += '--clear'
    }

    Write-Host ''
    Write-Host "启动 Metro 开发服务（端口 $Port，localhost + adb reverse），Ctrl+C 结束..." -ForegroundColor Cyan
    Invoke-MobilePnpm -PnpmArgs $metroArgs -FailureMessage 'Metro 开发服务启动失败'
}

# 启动后台任务：等待 Metro 监听端口后，用 adb -s 在指定设备上打开开发版 App
# （Expo CLI 的 --android 在多设备时固定选第一个设备，不遵循 ANDROID_SERIAL）
function Start-MobileDevClientLauncher {
    param(
        [Parameter(Mandatory)]
        [string]$AdbPath,
        [Parameter(Mandatory)]
        [string]$Serial,
        [Parameter(Mandatory)]
        [int]$MetroPort
    )

    # 与 Expo CLI 打开开发版 App 时使用的深链一致（附带参数可关闭开发菜单悬浮球 / 引导弹层）
    $deepLink = "exp+sylvie-gallery://?__expo_url=http%3A%2F%2Flocalhost%3A$MetroPort&__expo_disable_fab=1&__expo_disable_auto_launch=1&__expo_disable_onboarding=1"
    return Start-Job -ScriptBlock {
        param($TargetAdb, $TargetSerial, $Port, $Uri)
        $deadline = [DateTime]::UtcNow.AddSeconds(180)
        $ready = $false
        while ([DateTime]::UtcNow -lt $deadline) {
            $client = [System.Net.Sockets.TcpClient]::new()
            try {
                $client.Connect('127.0.0.1', [int]$Port)
                $ready = $true
                $client.Dispose()
                break
            }
            catch {
                $client.Dispose()
                Start-Sleep -Milliseconds 400
            }
        }
        if (-not $ready) {
            return
        }
        Start-Sleep -Milliseconds 800
        # 深链含 &，需以单引号包裹后交给设备端 shell 解析
        $quotedUri = "'" + $Uri + "'"
        & $TargetAdb -s $TargetSerial shell am start -a android.intent.action.VIEW -d $quotedUri | Out-Null
    } -ArgumentList $AdbPath, $Serial, $MetroPort, $deepLink
}

function Invoke-MobileRun {
    Assert-MobileBuildPrerequisites
    Set-MobileApiBaseUrlEnvironment

    $adbPath = Get-AdbPath
    $serial = Resolve-AdbDevice -AdbPath $adbPath
    $architecture = Resolve-MobileArchitecture -Default 'x86_64' -DeviceSerial $serial -AdbPath $adbPath
    Write-Host "目标设备：$serial（ABI：$architecture）" -ForegroundColor DarkGray

    Ensure-MobileAndroidProject
    $null = Build-MobileDebugApk -Architecture $architecture

    $apkPath = Get-MobileApkPath -ApkVariant 'debug'
    Write-Host "安装 Debug APK 到 $serial ..." -ForegroundColor Cyan
    Invoke-Adb -AdbPath $adbPath -Serial $serial -AdbArgs @('install', '-r', $apkPath)

    try {
        Invoke-Adb -AdbPath $adbPath -Serial $serial -AdbArgs @('reverse', "tcp:$Port", "tcp:$Port")
    }
    catch {
        Write-Host "端口转发失败：$($_.Exception.Message)" -ForegroundColor Yellow
    }

    $metroArgs = @('exec', 'expo', 'start', '--dev-client', '--localhost', '--port', "$Port")
    if ($Force) {
        $metroArgs += '--clear'
    }

    $launcherJob = Start-MobileDevClientLauncher -AdbPath $adbPath -Serial $serial -MetroPort $Port
    try {
        Write-Host ''
        Write-Host "启动 Metro（端口 $Port），就绪后在设备 $serial 上打开开发版 App，Ctrl+C 结束..." -ForegroundColor Cyan
        Invoke-MobilePnpm -PnpmArgs $metroArgs -FailureMessage '开发服务启动失败'
    }
    finally {
        if ($launcherJob) {
            Stop-Job -Job $launcherJob -ErrorAction SilentlyContinue
            Remove-Job -Job $launcherJob -Force -ErrorAction SilentlyContinue
        }
    }
}

function Invoke-MobileCheck {
    Assert-MobilePrerequisites

    $steps = @(
        @{ Name = 'TypeScript 类型检查'; Args = @('exec', 'tsc', '--noEmit') },
        @{ Name = 'ESLint 代码检查'; Args = @('exec', 'expo', 'lint') },
        @{ Name = 'Vitest 单元测试'; Args = @('test') },
        @{ Name = 'expo-doctor 工程检查'; Args = @('run', 'doctor') }
    )

    foreach ($step in $steps) {
        Write-Host "==> $($step.Name)" -ForegroundColor Cyan
        Invoke-MobilePnpm -PnpmArgs $step.Args -FailureMessage "$($step.Name) 失败"
    }

    Write-Host '移动端检查全部通过。' -ForegroundColor Green
}

function Invoke-MobileClean {
    Assert-MobilePrerequisites

    $gradleWrapperName = if ($IsWindows) { 'gradlew.bat' } else { 'gradlew' }
    $gradlew = Join-Path $MobileAndroidDir $gradleWrapperName
    if (Test-Path -LiteralPath $gradlew) {
        Write-Host '停止 Gradle 守护进程...' -ForegroundColor DarkGray
        Push-Location -LiteralPath $MobileAndroidDir
        try {
            & $gradlew --stop *> $null
        }
        finally {
            Pop-Location
        }
    }

    $targets = @(
        (Join-Path $MobileDir 'android'),
        (Join-Path $MobileDir '.expo'),
        (Join-Path $MobileDir 'dist')
    )

    $modulesDir = Join-Path $MobileDir 'modules'
    if (Test-Path -LiteralPath $modulesDir) {
        foreach ($module in (Get-ChildItem -LiteralPath $modulesDir -Directory -ErrorAction SilentlyContinue)) {
            $targets += (Join-Path $module.FullName 'android/build')
            $targets += (Join-Path $module.FullName 'android/.cxx')
        }
    }

    $removed = @()
    foreach ($path in $targets) {
        if (-not (Test-Path -LiteralPath $path)) {
            continue
        }
        try {
            Remove-Item -LiteralPath $path -Recurse -Force
            $removed += $path
        }
        catch {
            throw "清理失败：$path（$($_.Exception.Message)）。请先结束正在运行的构建 / Metro 后重试。"
        }
    }

    if ($removed.Count -eq 0) {
        Write-Host '没有需要清理的移动端构建产物。' -ForegroundColor DarkGray
        return
    }

    Write-Host '已清理：' -ForegroundColor Green
    foreach ($path in $removed) {
        Write-Host "  $path"
    }
    Write-Host '可执行 pwsh ./manage.ps1 mobile prebuild 重新生成 android/ 工程。' -ForegroundColor DarkGray
}

function Invoke-MobileDevices {
    $adbPath = Get-AdbPath
    $devices = @(Get-AdbDevices -AdbPath $adbPath)

    if ($devices.Count -eq 0) {
        Write-Host '未检测到 Android 设备。请启动雷电模拟器 / 连接真机并启用 USB 调试。' -ForegroundColor Yellow
        Write-Host '提示：雷电模拟器访问宿主机默认网关为 172.16.1.2；USB 真机可配合 adb reverse tcp:3100 tcp:3100 使用 127.0.0.1。' -ForegroundColor DarkGray
        return
    }

    Write-Host '已连接 Android 设备：' -ForegroundColor Cyan
    foreach ($entry in $devices) {
        if ($entry.State -eq 'device') {
            $model = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.product.model'
            $release = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.build.version.release'
            $sdkInt = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.build.version.sdk'
            $abi = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.product.cpu.abi'
            Write-Host "  $($entry.Serial)  在线  $model  Android $release（API $sdkInt）· $abi"
        }
        else {
            Write-Host "  $($entry.Serial)  $($entry.State)（请检查 USB 调试授权，或执行 adb kill-server / adb start-server）" -ForegroundColor Yellow
        }
    }
    Write-Host '提示：雷电模拟器访问宿主机默认网关为 172.16.1.2；USB 真机可配合 adb reverse tcp:3100 tcp:3100 使用 127.0.0.1。' -ForegroundColor DarkGray
}

function Invoke-MobileLogcat {
    $adbPath = Get-AdbPath
    $serial = Resolve-AdbDevice -AdbPath $adbPath
    $filter = @('ReactNativeJS:V', 'AndroidRuntime:E', 'ExpoModulesCore:V', 'SylvieFileKit:V', '*:S')

    if ($Follow) {
        Write-Host "跟踪设备 $serial 日志（Ctrl+C 结束）..." -ForegroundColor Cyan
        & $adbPath -s $serial logcat @filter
    }
    else {
        & $adbPath -s $serial logcat -d -t "$Tail" @filter
    }

    if ($LASTEXITCODE -ne 0) {
        throw "adb logcat 执行失败（退出码 $LASTEXITCODE）。"
    }
}

function Invoke-MobileStatus {
    Write-Host ''
    Write-Host 'Android 客户端状态：' -ForegroundColor Cyan

    $nodeVersion = '未安装'
    if (Get-Command node -ErrorAction SilentlyContinue) {
        $nodeRaw = & node -v 2>$null | Select-Object -First 1
        if ($nodeRaw) { $nodeVersion = [string]$nodeRaw }
    }

    $pnpmVersion = '未安装'
    if (Get-Command pnpm -ErrorAction SilentlyContinue) {
        $pnpmRaw = & pnpm -v 2>$null | Select-Object -First 1
        if ($pnpmRaw) { $pnpmVersion = [string]$pnpmRaw }
    }

    $javaVersion = '未安装'
    if (Get-Command java -ErrorAction SilentlyContinue) {
        $javaRaw = & java -version 2>&1 | Select-Object -First 1
        if ($javaRaw) { $javaVersion = ([string]$javaRaw).Trim() }
    }

    Write-Host "  工具链        Node $nodeVersion · pnpm $pnpmVersion · $javaVersion"

    $sdkRoot = Get-AndroidSdkRoot
    if ($sdkRoot -and (Test-Path -LiteralPath $sdkRoot)) {
        Write-Host "  Android SDK   $sdkRoot"
        $platforms = @(
            Get-ChildItem -LiteralPath (Join-Path $sdkRoot 'platforms') -Directory -ErrorAction SilentlyContinue |
                Where-Object { $_.Name -match '^android-' } |
                ForEach-Object { $_.Name }
        )
        $buildTools = @(
            Get-ChildItem -LiteralPath (Join-Path $sdkRoot 'build-tools') -Directory -ErrorAction SilentlyContinue |
                ForEach-Object { $_.Name }
        )
        $cmakeVersions = @(Get-AndroidCmakeVersions)
        $platformLabel = if ($platforms.Count -gt 0) { $platforms -join '、' } else { '未检测到' }
        $buildToolsLabel = if ($buildTools.Count -gt 0) { $buildTools[-1] } else { '未检测到' }
        $cmakeLabel = if ($cmakeVersions.Count -gt 0) { $cmakeVersions -join '、' } else { '未检测到' }
        Write-Host "    平台        $platformLabel；Build-Tools $buildToolsLabel；CMake $cmakeLabel"

        if ($IsWindows -and -not (Get-ModernCmakeVersion)) {
            Write-Host '    提示        未检测到 CMake 4.x；Windows 长路径下建议安装 CMake 4.1.2（SDK Manager）' -ForegroundColor Yellow
        }
    }
    else {
        Write-Host '  Android SDK   未配置（请设置 ANDROID_HOME，例如 D:\MyApp\android\sdk）' -ForegroundColor Yellow
    }

    try {
        $adbPath = Get-AdbPath
        $devices = @(Get-AdbDevices -AdbPath $adbPath)
        $online = @($devices | Where-Object { $_.State -eq 'device' })
        if ($devices.Count -eq 0) {
            Write-Host '  设备          未检测到（启动雷电模拟器 / 连接真机）' -ForegroundColor Yellow
        }
        else {
            foreach ($entry in $devices) {
                if ($entry.State -eq 'device') {
                    $model = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.product.model'
                    $release = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.build.version.release'
                    $sdkInt = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.build.version.sdk'
                    $abi = Get-AdbDeviceProp -AdbPath $adbPath -Serial $entry.Serial -Name 'ro.product.cpu.abi'
                    Write-Host "  设备          $($entry.Serial)（在线）· $model · Android $release（API $sdkInt）· $abi"
                }
                else {
                    Write-Host "  设备          $($entry.Serial)（$($entry.State)）" -ForegroundColor Yellow
                }
            }
        }
    }
    catch {
        Write-Host "  设备          $($_.Exception.Message)" -ForegroundColor Yellow
    }

    $initScript = Get-GradleInitScriptPath
    if (Test-Path -LiteralPath $initScript) {
        Write-Host "  Gradle 镜像   init 脚本已安装（$initScript）" -ForegroundColor Green
    }
    else {
        Write-Host '  Gradle 镜像   init 脚本未安装（执行 pwsh ./manage.ps1 mobile setup）' -ForegroundColor Yellow
    }

    $settingsPath = Join-Path $MobileAndroidDir 'settings.gradle'
    if (Test-Path -LiteralPath $settingsPath) {
        $rootBuildPath = Join-Path $MobileAndroidDir 'build.gradle'
        $appBuildPath = Join-Path $MobileAndroidDir 'app/build.gradle'
        $wrapperPath = Join-Path $MobileAndroidDir 'gradle/wrapper/gradle-wrapper.properties'
        $mirrorOk = (Get-Content -Raw -LiteralPath $settingsPath).Contains('sylvie-china-mirrors')
        $wrapperOk = (Test-Path -LiteralPath $wrapperPath) -and (Get-Content -Raw -LiteralPath $wrapperPath).Contains('mirrors.cloud.tencent.com')
        $cmakeOk = (Test-Path -LiteralPath $rootBuildPath) -and (Test-Path -LiteralPath $appBuildPath) -and
            (Get-Content -Raw -LiteralPath $rootBuildPath).Contains('sylvie-cmake-version') -and
            (Get-Content -Raw -LiteralPath $appBuildPath).Contains('sylvie-cmake-app')
        $mirrorMark = if ($mirrorOk) { '✓' } else { '✗' }
        $wrapperMark = if ($wrapperOk) { '✓' } else { '✗' }
        $cmakeMark = if ($cmakeOk) { '✓' } else { '✗' }
        Write-Host '  原生工程      android/ 已生成'
        Write-Host "    构建注入    国内镜像 settings $mirrorMark · wrapper $wrapperMark · CMake $cmakeMark"
    }
    else {
        Write-Host '  原生工程      未生成（执行 pwsh ./manage.ps1 mobile prebuild）' -ForegroundColor Yellow
    }

    foreach ($apkVariant in @('debug', 'release')) {
        $apkPath = Get-MobileApkPath -ApkVariant $apkVariant
        $label = if ($apkVariant -eq 'release') { 'Release APK  ' } else { 'Debug APK    ' }
        if (Test-Path -LiteralPath $apkPath) {
            $info = Get-Item -LiteralPath $apkPath
            Write-Host ('  {0} {1}（{2:N1} MB，{3:yyyy-MM-dd HH:mm}）' -f $label, $apkPath, ($info.Length / 1MB), $info.LastWriteTime)
        }
        else {
            Write-Host "  $label 未构建" -ForegroundColor DarkGray
        }
    }

    $distPath = Get-MobileReleaseDistPath
    if (Test-Path -LiteralPath $distPath) {
        $distInfo = Get-Item -LiteralPath $distPath
        Write-Host ('  交付副本      {0}（{1:N1} MB）' -f $distPath, ($distInfo.Length / 1MB))
    }

    if ($env:EXPO_PUBLIC_API_BASE_URL) {
        Write-Host "  API 地址      EXPO_PUBLIC_API_BASE_URL=$env:EXPO_PUBLIC_API_BASE_URL"
    }
    else {
        Write-Host '  API 地址      EXPO_PUBLIC_API_BASE_URL 未设置（代码默认 http://172.16.1.2:3100，雷电模拟器网关）'
    }
    $envApiPort = Get-EnvValue -Name 'API_PORT' -Default '3000'
    Write-Host "  后端端口      scripts/.env API_PORT=$envApiPort；应用默认请求 http://172.16.1.2:3100，若不一致请在应用「设置」修改或构建时传 -ApiBaseUrl http://172.16.1.2:$envApiPort" -ForegroundColor DarkGray

    Write-Host ''
    Write-Host '常用命令：' -ForegroundColor Cyan
    Write-Host '  pwsh ./manage.ps1 mobile setup            # 安装依赖 + Gradle 国内镜像 init 脚本'
    Write-Host '  pwsh ./manage.ps1 mobile prebuild         # 重新生成 android/（注入镜像 / CMake / 图标）'
    Write-Host '  pwsh ./manage.ps1 mobile run              # 构建 Debug、安装到设备并启动 Metro'
    Write-Host '  pwsh ./manage.ps1 mobile release          # 打包 Release APK（arm64-v8a + x86_64）'
    Write-Host '  pwsh ./manage.ps1 mobile debug            # 仅构建 Debug APK（默认按设备 ABI）'
    Write-Host '  pwsh ./manage.ps1 mobile install          # 安装已有 APK（默认 release，可 -Variant debug）'
    Write-Host '  pwsh ./manage.ps1 mobile start            # 仅启动 Metro 开发服务'
    Write-Host '  pwsh ./manage.ps1 mobile check            # 类型检查 / Lint / 单测 / expo-doctor'
    Write-Host '  pwsh ./manage.ps1 mobile logcat -Follow   # 查看 App 日志'
}

function Invoke-MobileAction {
    switch ($MobileTask) {
        'status' { Invoke-MobileStatus }
        'setup' { Invoke-MobileSetup }
        'prebuild' { Invoke-MobilePrebuild }
        'start' { Invoke-MobileStart }
        'run' { Invoke-MobileRun }
        'debug' { Invoke-MobileDebug }
        'release' { Invoke-MobileRelease }
        'install' { Invoke-MobileInstall }
        'check' { Invoke-MobileCheck }
        'clean' { Invoke-MobileClean }
        'devices' { Invoke-MobileDevices }
        'logcat' { Invoke-MobileLogcat }
        default { throw "未知的移动端任务：$MobileTask" }
    }
}

if ($Action -eq 'mobile') {
    Invoke-MobileAction
    exit 0
}

Assert-Prerequisites

switch ($Action) {
    'up' {
        $services = Get-TargetServices
        $upArgs = @()
        $upArgs += Get-ObsProfileArgs
        $upArgs += @('up', '-d')
        if ($services | Where-Object { $_ -in $AppServices }) {
            # 容器化运行时确保使用最新源码构建应用
            $upArgs += '--build'
        }
        $upArgs += $services
        Invoke-Compose -ComposeArgs $upArgs
        Wait-TargetHealthy
        Write-AccessUrls -IncludeObs:(Test-ObsTarget)
    }

    'down' {
        # down 作用于整个 compose 项目，-Target 不参与；显式带上 observability profile，
        # 避免通过 obs 动作启动的容器残留。
        Invoke-Compose -ComposeArgs @('--profile', 'observability', 'down')
        Write-Host '全部容器（含可观测性栈）已停止并移除（数据卷保留）。' -ForegroundColor Green
    }

    'restart' {
        $restartArgs = @()
        $restartArgs += Get-ObsProfileArgs
        $restartArgs += @('restart')
        $restartArgs += Get-TargetServices
        Invoke-Compose -ComposeArgs $restartArgs
        Wait-TargetHealthy
        Write-AccessUrls -IncludeObs:(Test-ObsTarget)
    }

    'reset' {
        Confirm-Destructive -Message '将删除 MySQL、Redis、RabbitMQ、Mailpit、RustFS 与可观测性栈（Prometheus / Loki / Tempo / Grafana）数据卷，数据库、缓存、队列、测试邮件、头像、图集原图与监控数据都会丢失。'
        # 同样带上 observability profile，确保 obs 容器与数据卷一并清理。
        Invoke-Compose -ComposeArgs @('--profile', 'observability', 'down', '-v')

        $services = Get-TargetServices
        $upArgs = @()
        $upArgs += Get-ObsProfileArgs
        $upArgs += @('up', '-d')
        if ($services | Where-Object { $_ -in $AppServices }) {
            $upArgs += '--build'
        }
        $upArgs += $services
        Invoke-Compose -ComposeArgs $upArgs
        Wait-TargetHealthy
        Write-AccessUrls -IncludeObs:(Test-ObsTarget)
    }

    'build' {
        if (Test-ObsTarget) {
            throw '可观测性栈使用官方镜像，不支持 build；请使用 pwsh ./manage.ps1 pull -Target obs。'
        }
        $buildServices = @((Get-TargetServices) | Where-Object { $_ -in $AppServices })
        if ($buildServices.Count -eq 0) {
            throw 'build 需要目标包含 api / web / admin，请使用 -Target api、web、admin 或 all。'
        }
        $buildArgs = @('build')
        if ($Force) {
            $buildArgs += '--no-cache'
        }
        $buildArgs += $buildServices
        Invoke-Compose -ComposeArgs $buildArgs
        Write-Host '镜像构建完成。' -ForegroundColor Green
    }

    'logs' {
        $logArgs = @()
        $logArgs += Get-ObsProfileArgs
        $logArgs += @('logs', '--tail', "$Tail")
        if ($Follow) {
            $logArgs += '-f'
        }
        $logArgs += Get-TargetServices
        Invoke-Compose -ComposeArgs $logArgs
    }

    'cli' {
        Assert-TargetIncludes -Service 'mysql' -ActionName 'cli'
        Invoke-Compose -ComposeArgs @(
            'exec', 'mysql', 'sh', '-c',
            'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$MYSQL_DATABASE"'
        )
    }

    'status' {
        # 带上 profile 才能看到 obs 容器；-Target all 仍只报告业务容器，并额外列出可观测性栈。
        Invoke-Compose -ComposeArgs @('--profile', 'observability', 'ps')

        $obsRunning = $false
        if ($Target -eq 'obs') {
            $obsRunning = Write-ObsStatus
        }
        else {
            foreach ($service in Get-TargetServices) {
                $container = $ContainerNames[$service]
                $health = Get-ContainerHealth -ContainerName $container

                if ($null -eq $health) {
                    Write-Host "$service（$container）尚未创建，执行 up 启动。" -ForegroundColor Yellow
                    continue
                }

                $color = if ($health -eq 'healthy' -or $health -eq 'running') {
                    'Green'
                }
                elseif ($health -eq 'unhealthy') {
                    'Red'
                }
                else {
                    'Yellow'
                }
                Write-Host "$service（$container）状态：$health" -ForegroundColor $color
            }

            if ($Target -eq 'all') {
                $obsRunning = Write-ObsStatus
            }
        }

        Write-AccessUrls -IncludeObs:$obsRunning
    }

    'init' {
        Assert-TargetIncludes -Service 'mysql' -ActionName 'init'
        Confirm-Destructive -Message '将删除业务库并重新建表、写入演示数据，原有业务数据会丢失。'
        Invoke-MySqlInit
    }

    'pull' {
        $services = Get-TargetServices
        if ($services -contains 'mysql') {
            Invoke-Compose -ComposeArgs @('pull', 'mysql')
        }
        if ($services -contains 'redis') {
            Invoke-Compose -ComposeArgs @('pull', 'redis')
        }
        if ($services -contains 'rabbitmq') {
            Invoke-Compose -ComposeArgs @('pull', 'rabbitmq')
        }
        if ($services -contains 'mailpit') {
            Invoke-Compose -ComposeArgs @('pull', 'mailpit')
        }
        if ($services -contains 'rustfs') {
            Invoke-Compose -ComposeArgs @('pull', 'rustfs')
        }
        foreach ($service in ($services | Where-Object { $_ -in $AppServices })) {
            Invoke-Compose -ComposeArgs @('build', '--pull', $service)
        }
        if (Test-ObsTarget) {
            $obsPullArgs = @('--profile', 'observability', 'pull')
            $obsPullArgs += $ObsServices
            Invoke-Compose -ComposeArgs $obsPullArgs
        }
        Write-Host '镜像拉取 / 重建完成。' -ForegroundColor Green
    }

    'dev' {
        Invoke-DevMode
    }

    'obs' {
        # 可观测性栈使用 compose profile 隔离，不参与默认 up / reset（-Target all）。
        Invoke-Compose -ComposeArgs (@('--profile', 'observability', 'up', '-d') + $ObsServices)

        foreach ($service in $ObsServices) {
            Wait-ContainerHealthy -ContainerName $ContainerNames[$service] -DisplayName (Get-DisplayName $service)
        }

        Write-ObsAccessUrls
        Write-Host ''
        Write-Host '在 scripts/.env 或 apps/api/.env 设置 OBSERVABILITY_ENABLED=true 后重启 API，才会开始上报数据。' -ForegroundColor Yellow
    }
}
