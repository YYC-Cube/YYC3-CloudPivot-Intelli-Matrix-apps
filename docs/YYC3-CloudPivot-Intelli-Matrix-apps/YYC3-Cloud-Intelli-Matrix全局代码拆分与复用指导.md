---
file: YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md
title: YYC³ Cloud Intelli-Matrix 全局代码拆分与复用指导
description: YYC³ Cloud Intelli-Matrix 四层架构拆分总纲 — 分层定义、标准目录、核心资产抽离清单、业务模块拆分、迁移路径与风险控制
author: YYC³ Team <admin@0379.email>
version: v3.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, cloud-intelli-matrix, architecture, split, scaffold, refactor]
category: architecture
language: zh-CN
audience: architects,developers
complexity: advanced
---

# YYC³ Cloud Intelli-Matrix 全局代码拆分与复用指导

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 总则：事实基线与拆分目标

本文是 YYC³ Cloud Intelli-Matrix 拆分工程的**总纲文档**，所有结论以单体源项目的真实代码为唯一事实来源（2026-11-07 审计基线）。

### 源项目事实基线（实测，禁止凭印象改写）

| 维度 | 实测事实 |
| ------ | ---------- |
| 项目 | `YYC3-CloudPivot-Intelli-Matrix`（package name `yyc3-cloudpivot-intelli-matrix` v3.4.1，dev 端口 3218） |
| 技术栈 | React ^19.2.5 · TypeScript ^5.9.3（严格模式）· Vite ^8.0.9 · Tailwind CSS ^4.2.1（CSS-first，`@tailwindcss/vite` + `postcss.config.mjs`，**无 tailwind.config.ts**）· react-router ^7.13/7.14（**HashRouter**）· Zustand ^5.0.12 · Electron ^41 · Motion ^12.34.5 · Radix UI · Vitest ^4.1.4（coverage-v8）· Playwright |
| src 顶层 | `main.tsx`（在 src 根，不在 src/app 下）· `app/` · `database/`（9 文件）· `shared/`（ipc-types.ts）· `styles/` · `imports/`（非代码素材堆放区）· `vite-env.d.ts` |
| src/app | `App.tsx`（AuthContext + I18nContext + RouterProvider）· `routes.tsx` · `components/`（约 100 个一级组件 + ui/ 50 + ai-family/ 36 + ide/ 28 + design-system/ 4 + theme/ 4 + figma/ 1）· `hooks/`（43 个）· `lib/`（约 90 个）· `config/`（5 个）· `i18n/`（zh-CN/en-US 各约 1400 行）· `store/`（单一 Zustand 根 Store + 30 个 slice）· `stores/`（2 个遗留）· `services/`（仅 storageManager.ts 722 行）· `types/`（33 领域类型 + barrel）· `docs/`（9 个 .ts 文档）· `__tests__/`（250+） |
| 构建 | `base: './'`（Electron 兼容）· 别名 `@ → ./src` · Ollama 代理 `/api/v1/llm/ollama → localhost:11434` · manualChunks 10 分包：react / mui / radix / recharts / lucide / motion / date / router / supabase / vendor 兜底 |
| 路由 | `createHashRouter` 单层平铺 40+ 条，页面全部 `lazy()` + `withSuspense()`（ErrorBoundary level="module"） |
| 代码规范 | `.prettierrc`：分号、双引号、行宽 100、尾逗号 all；ESLint 10 依赖与 lint 脚本在 package.json（仓库根暂无 ESLint 配置文件）；无 husky，用 `precommit` 脚本（check:testid → lint:fix → type-check） |
| CI | `workflows/ci.yml`：Node 20 + pnpm 9，lint → vitest（覆盖率 80% 门槛）→ vite build |

### 拆分目标

1. **底层架构 100% 复用**：新项目仅通过配置与业务模块扩展即可创建，核心层零修改；
2. **模块自治**：移除任意业务模块不影响核心架构与其他模块；
3. **终结复制粘贴**：当前十应用（`apps/`）共享代码 100% 靠复制（`Layout.tsx` 十应用各一份、实测已分叉为 4 组 md5 变体；`HotelDashboard.tsx`+`CommStationPanel.tsx` 在 music/digital-human 逐字节相同——均已独立复验），必须以共享层取代；
4. **能力不回退**：完全兼容 Electron 桌面端、PWA、launchd/nginx/Docker 部署，构建性能不低于基线（主包 ≤ 275KB、首屏 ≤ 1s）。

### 五大前置原则

1. **核心不变**：基础设施、构建体系、全局布局、基础服务、通用组件 100% 复用，禁止修改核心代码；
2. **配置驱动**：业务差异、品牌定制、模块开关全部通过配置文件实现；
3. **分层单向**：基础设施层 ← 核心框架层 ← 业务领域层 ← 应用装配层，禁止反向依赖；
4. **模块自治**：模块内高内聚，模块间通过核心服务总线通信，禁止直接交叉引用；
5. **原子复用**：组件按「原子 → 分子 → 有机体 → 页面」四级拆分，通用原子上浮核心层。

---

## 一、分层架构总览

### 1.1 四层架构定义

```
┌────────────────────────────────────────────────────────────┐
│ ④ 应用装配层 Application                                  │
│    src/main.tsx · src/app/App.tsx · routes.tsx            │
│    路由聚合、模块注册、全局 Provider 装配、启动初始化      │
├────────────────────────────────────────────────────────────┤
│ ③ 业务领域层 Business Modules                             │
│    src/modules/{monitor,ops,ai-intelligence,ai-family,    │
│      smart-hotel,system-management,dev-tools,             │
│      communication,music,…}                               │
│    页面装配、业务组件、业务 Hook/Service/Store/类型        │
├────────────────────────────────────────────────────────────┤
│ ② 核心框架层 Core Framework                               │
│    src/core/{layout,components,hooks,lib,router,store,    │
│      services,types,i18n}                                 │
│    全局布局、通用组件、通用 Hooks、基础能力库、路由与状态基座│
├────────────────────────────────────────────────────────────┤
│ ① 基础设施层 Infrastructure                               │
│    vite/vitest/tsconfig/postcss/.prettierrc/.env/CI       │
│    src/database/ · src/shared/ · src/styles/              │
│    electron/ · deploy/ · workflows/                       │
└────────────────────────────────────────────────────────────┘
```

> 说明：源项目旧方案中的「跨域能力层」（src/database、electron、deploy）按其无业务依赖的本质**归入基础设施层**，避免出现语义含糊的第五层。

### 1.2 每层的职责边界与不可修改项

| 层 | 职责 | 不可修改项（锁定） | 可扩展项 |
| ---- | ------ | -------------------- | ---------- |
| ① 基础设施层 | 构建、类型、规范、跨端数据库抽象、Electron 壳、部署脚本 | Vite 分包策略与别名、TS 严格模式、`base: './'`、HashRouter 选型、IPC 白名单与危险参数过滤、plist/nginx 启动结构 | 新增 Vite 插件（需兼容性校验）、Tailwind 主题令牌扩展、新增 IPC 通道（走 shared 类型）、部署目标端口与域名 |
| ② 核心框架层 | 一切与业务无关的 UI 与能力 | AgentClockLayout 视觉结构与交互（见 1.3）、AppShell 三栏结构与响应式断点、ui/ 原子组件 API、路由工厂与懒加载包装、storageManager 单例契约 | 通过 props/配置注入的定制点、新增与业务无关的通用组件/Hook（需评审 + 单测） |
| ③ 业务领域层 | 业务功能实现 | 无（本层即差异所在） | 全部；但仅限本模块目录内 |
| ④ 应用装配层 | 装配与启动 | App.tsx 的 Provider 顺序（Auth → I18n → Router）、main.tsx 挂载流程 | 路由聚合清单、模块注册清单、`config/app.ts` 项目信息 |

### 1.3 核心视觉资产：多 Agent 时钟布局（AgentClockLayout）

真实位置：`src/app/components/AIFamilyPage.tsx`（732 行，路由 `/ai-family`）。

- **结构事实**：内部 `CLOCK_SLOTS` 定义 8 个槽位——角度 0°/45°/90°/135°/180°/225°/270°/315°，对应时间刻度 06:00/07:30/09:00/10:30/12:00/13:30/15:00/16:30；`ClockMember` = `UnifiedFamilyMember` + `angle` + `timeLabel`；数据源为 `useFamilyMemberSlice()`；`useClockMinutes()`（`src/app/hooks/useClock.ts`，秒级 `useClock` + 分钟级 `useClockMinutes`）驱动时针（`h*30 + m*0.5 - 90`）、分针（`m*6 - 90`）、秒针（`s*6 - 90`）；10 秒轮换 activeSpeaker；`useContainerSize`（ResizeObserver）自适应：`RING_RADIUS = clamp(usable*0.38, 120, 280)`，`MEMBER_SIZE = 72*scale`，`CENTER_SIZE = 100*scale`。
- **注意**：旧版文档误称时钟布局位于 `FamilyCluster.tsx`——实际 `FamilyCluster.tsx` 是 `/ai-family/cluster` 子页（集群视图），不是时钟布局本体。
- **不可变更**（100% 保留）：圆形放射结构、8 节点固定方位与时间刻度、三针实时动效公式、刻度/光晕视觉、hover/激活/详情 Modal 交互、10 秒发言轮换、自适应缩放规则。
- **可配置**：成员元数据（id/name/shortName/enTitle/color/icon/role/status）、中心内容、点击回调——通过 `agents` 配置数组注入，剥离对 `useFamilyMemberSlice` 的直接依赖（由页面层装配注入）。

### 1.4 跨层依赖规则与单向依赖校验标准

**依赖方向**（唯一合法方向）：

```
④ 应用装配层 → ③ 业务领域层 → ② 核心框架层 → ① 基础设施层
```

1. **模块间零引用**：`modules/a/**` 禁止 import `modules/b/**`（类型、组件、状态、工具一律禁止）；跨模块协作只允许两种途径——核心服务总线（`core/lib/data-bus`、事件）或页面层经路由参数/URL 传递；
2. **核心不可反向**：`core/**` 禁止 import `modules/**` 与 `app/**`；
3. **层内单向**：core 内部 `layout → components → hooks → lib` 单向；业务模块内部 `pages → organisms → molecules → atoms` 单向；
4. **基础设施最小暴露**：业务模块只允许经由 core 封装访问 `src/database`、`src/shared`（ipc-types 例外：electron preload 契约直接引用）。

**校验标准（CI 强制）**：

- `dependency-cruiser` / `eslint-plugin-boundaries` 规则：`modules → core|database|shared` 允许，`core → modules` 报错，`modules/a → modules/b` 报错，循环依赖报错；
- 别名约束：业务代码仅可 `@/core/*`、`@/modules/<自身>/*`、`@/database/*`、`@/shared/*`；
- 类型检查：`tsc --noEmit` 零错误，全链路禁用 `any`（`@typescript-eslint/no-explicit-any` error 级）；
- 测试门禁：core 层组件单测覆盖率 ≥ 90%（对齐 CI 既有 80% 全局门槛，核心层加严）。

---

## 二、标准目录结构

重构后标准脚手架（scaffold）目录树。标注：【核心复用】禁止修改 ·【业务扩展】新项目开发处 ·【配置项】新项目唯一修改点。

```
<app-root>/
├── 【①基础设施层｜核心复用】工程化配置
│   ├── vite.config.ts              # base './' · 别名 @→src · 端口 · Ollama 代理 · manualChunks 10 分包
│   ├── vitest.config.ts            # Vitest 4 + coverage-v8
│   ├── tsconfig.json / tsconfig.base.json
│   ├── postcss.config.mjs          # Tailwind CSS 4（CSS-first，无 tailwind.config.ts）
│   ├── .prettierrc                 # 分号 · 双引号 · 行宽 100
│   ├── package.json                # 依赖版本锁定 · name 规范 yyc3-<app> · private: true
│   ├── .env.example                # VITE_YYC3_* 变量模板（见下）
│   ├── electron/                   # main.ts · preload.ts · ipc-handlers.ts · database-handlers.ts · permission-manager.ts
│   ├── deploy/                     # server.mjs · nginx.conf · start.sh · setup-nginx.sh · com.yyc3.app.<name>(.server).plist
│   ├── workflows/ci.yml            # lint → vitest(80%) → build
│   ├── scripts/                    # 工程脚本（源项目缺失的 check-headers 等需补齐或移除引用）
│   └── index.html
│
├── src/
│   ├── 【①基础设施层｜核心复用】
│   │   ├── database/               # DatabaseAdapter · ConnectionManager/Pool/Monitor · IndexManager · QueryAnalyzer/Cache · SlowQueryMonitor · types
│   │   ├── shared/ipc-types.ts     # IPCChannel 枚举 + YYC3BridgeAPI（electron/preload 契约）
│   │   ├── styles/                 # index.css（入口）· tailwind.css（@theme 令牌）· theme.css · globals.css · fonts.css
│   │   └── main.tsx                # 应用入口【④装配层】
│   │
│   ├── 【②核心框架层｜核心复用】core/
│   │   ├── layout/
│   │   │   ├── AppShell/           # Layout(TopBar+Sidebar+BottomNav+CommandPalette+AIAssistant 插槽)
│   │   │   ├── AgentClockLayout/   # ★ 多 Agent 时钟布局（从 AIFamilyPage.tsx 抽离，配置驱动）
│   │   │   │   ├── AgentClockLayout.tsx · ClockScale.tsx · ClockHand.tsx · ClockNode.tsx · ClockConnector.tsx · types.ts · index.ts
│   │   │   └── PageChrome/         # withSuspense（ErrorBoundary+Loading fallback）· LazyWrap · FadeIn
│   │   ├── components/
│   │   │   ├── ui/                 # shadcn/Radix 50 个原子组件（button/card/dialog/table/chart/…）
│   │   │   ├── feedback/           # GlassCard · ErrorBoundary · OfflineIndicator · ConnectionStatus · EmptyState
│   │   │   ├── motion/             # AudioVisualizer · EmotionVisualizer · EmotionRipple 等通用动效
│   │   │   ├── theme/              # ColorPicker · ColorSwatch · color-utils · theme-presets
│   │   │   ├── branding/           # YYC3Logo · YYC3LogoSvg · LanguageSwitcher
│   │   │   └── data-display/       # InlineEditableTable · DataFlowDiagram 等跨业务数据展示
│   │   ├── hooks/                  # useClock · useI18n · usePersistedState · useResponsive · useMobileView ·
│   │   │                           # useKeyboardShortcuts · useCopyFeedback · useYYC3Head · usePWAManager ·
│   │   │                           # useInstallPrompt · usePushNotifications · useOfflineMode · useWebSocketData
│   │   ├── lib/
│   │   │   ├── storage/            # yyc3-storage · cache-manager · migrate-storage
│   │   │   ├── network/            # websocket-manager · network-utils · api-config · ollama-url
│   │   │   ├── auth/               # authContext · supabaseClient(Real) · crypto-vault
│   │   │   ├── sync/               # cross-tab-sync · broadcast-channel · crdt · state-sync-manager · data-bus
│   │   │   ├── security/           # xss-protection · error-handler
│   │   │   ├── mcp/                # mcp-bridge/context/server/tools-builtin/types
│   │   │   ├── agent/              # agent-base · agent-types · agent-orchestrator（8 成员实现留业务模块）
│   │   │   └── utils/              # validators · config-validator · env-config · yyc3-icons · backgroundSync
│   │   ├── router/                 # createAppRouter 工厂（HashRouter）· RouteConfig 类型 · withSuspense 注册
│   │   ├── store/                  # createRootStore 工厂 · 基础 slice（app/ui-prefs/settings-ssot/offline）· slice 组合规范
│   │   ├── services/storageManager.ts  # 722 行单例：配置/离线队列/同步，桥接 src/database
│   │   ├── i18n/                   # useI18n + zh-CN/en-US 词条装载框架（词条按模块拆分注入）
│   │   └── types/                  # common/auth/error/ui/i18n/layout 等 Foundation 类型
│   │
│   ├── 【③业务领域层｜业务扩展】modules/
│   │   └── <module-name>/          # 标准模块结构（见第四节 4.1）
│   │       ├── config/             # menu.ts · constants.ts · agents.ts(如有时) · index.ts   【配置项】
│   │       ├── components/         # atoms/ · molecules/ · organisms/
│   │       ├── pages/              # 路由页面（lazy 导出）
│   │       ├── hooks/ · services/ · store/（slice）· types/
│   │       └── router.ts           # RouteConfig 导出 + index.ts 汇出 { router, menu, store }
│   │
│   └── 【④应用装配层｜配置项+核心复用】app/
│       ├── App.tsx                 # AuthContext → I18nContext → RouterProvider（顺序锁定）
│       ├── routes.tsx              # 聚合 modules/*/router（自动注册）
│       └── config/
│           ├── app.ts              # ★ 项目名/版本/logo/品牌/主题色 —— 新项目第一修改点
│           ├── menu.ts             # 全局导航装配
│           ├── agents.ts           # ★ 8 智能体元数据（时钟布局数据源，业务可改）
│           └── env.d.ts            # VITE_YYC3_* 类型声明
│
└── 【资产｜按需复用】public/        # manifest.json(PWA) · yyc3-icons · 音频资源按应用裁剪（源项目 950 文件中大量媒体资产不进脚手架）
```

**环境变量体系（源项目 `env-config.ts` 实测，`VITE_YYC3_` 前缀）**：`VITE_YYC3_SYSTEM_NAME` · `VITE_YYC3_SYSTEM_VERSION` · `VITE_YYC3_API_BASE_URL` · `VITE_YYC3_WS_ENDPOINT` · `VITE_YYC3_OLLAMA_BASE_URL` · `VITE_YYC3_OLLAMA_PROXY_PATH` · `VITE_YYC3_CLUSTER_ID` · `VITE_YYC3_STORAGE_PREFIX` · `VITE_YYC3_ENABLE_MOCK` · `VITE_YYC3_ENABLE_DEBUG` · `VITE_YYC3_ZHIPU_API_KEY` · `VITE_YYC3_DEEPSEEK_API_KEY`。运行时经 `env<K>()` / `getEnvConfig()` / `setEnvConfig()` / `onEnvConfigChange()` 类型安全读写。业务模块可追加专属变量，须同步补 `env.d.ts` 声明。

---

## 三、核心资产抽离清单

从 `src/app/**` 抽离至 `src/core/**` 的全部资产。判断标准：**无业务语义、被 ≥2 模块或 ≥2 应用使用**。

### 3.1 组件

| 资产 | 源位置（真实路径） | 目标位置 | 抽离理由与复用场景 |
| ------ | -------------------- | ---------- | -------------------- |
| shadcn/Radix 原子组件 ×50 | `src/app/components/ui/` | `core/components/ui/` | 纯 UI 原子；全部应用共用（button/card/dialog/table/chart/form/tabs/toast…含 use-mobile、utils） |
| AppShell 布局族 | `components/Layout.tsx`（Outlet+TopBar+Sidebar+BottomNav+AIAssistant+CommandPalette+IntegratedTerminal 槽位）、`TopBar.tsx`、`Sidebar.tsx`、`BottomNav.tsx`、`CommandPalette.tsx` | `core/layout/AppShell/` | 全局骨架；菜单/logo/主题/插槽内容全部 props 注入 |
| ★ 多 Agent 时钟布局 | `components/AIFamilyPage.tsx`（时钟部分，732 行中拆出） | `core/layout/AgentClockLayout/` | 核心视觉资产；成员配置化后可支撑 ai-family/酒店映射/数字人/漫剧等多 Agent 场景 |
| 页面包装 | `ai-family/LazyWrap.tsx`、`ai-family/FadeIn.tsx`、`routes.tsx` 内 `withSuspense` | `core/layout/PageChrome/` | 全路由懒加载统一包装（ErrorBoundary + Loading） |
| 通用反馈 | `GlassCard.tsx`、`ErrorBoundary.tsx`、`OfflineIndicator.tsx`、`ConnectionStatus.tsx`、`NotFound.tsx`、`Login.tsx` | `core/components/feedback/` | 跨模块通用容器/降级/状态 |
| 通用动效 | `ai-family/AudioVisualizer.tsx`、`ai-family/EmotionVisualizer.tsx`、`ai-family/EmotionRipple.tsx` | `core/components/motion/` | 音频/情感可视化被 music、ai-family、digital-human 复用 |
| 主题工具 | `theme/ColorPicker.tsx`、`theme/ColorSwatch.tsx`、`theme/color-utils.ts`、`theme/theme-presets.ts`、`ThemeCustomizer.tsx` | `core/components/theme/` | 主题定制被全部应用系统设置复用 |
| 品牌资产 | `YYC3Logo.tsx`、`YYC3LogoSvg.tsx`、`LanguageSwitcher.tsx` | `core/components/branding/` | 品牌统一；文案经配置注入 |
| 数据展示 | `InlineEditableTable.tsx`、`DataFlowDiagram.tsx`、`QuickActionGrid.tsx`、`LogViewer.tsx` | `core/components/data-display/` | 跨业务表格/流程/日志展示 |
| 图片兜底 | `figma/ImageWithFallback.tsx` | `core/components/` | 通用加载兜底 |

### 3.2 Hooks（通用 13 个上浮，业务 Hook 留模块）

| Hook | 源位置 | 说明 |
| ------ | -------- | ------ |
| useClock / useClockMinutes | `hooks/useClock.ts` | 秒级/分钟级时间源；AgentClockLayout 依赖 |
| useI18n | `hooks/useI18n.ts` | 语言上下文；配合 core/i18n 框架 |
| usePersistedState | `hooks/usePersistedState.ts` | 类型安全持久化 |
| useResponsive / useMobileView | `hooks/useResponsive.ts` · `useMobileView.ts` | 断点/移动端判定 |
| useKeyboardShortcuts | `hooks/useKeyboardShortcuts.ts` | 全局快捷键（含命令面板） |
| useCopyFeedback | `hooks/useCopyFeedback.ts` | 复制反馈 |
| useYYC3Head | `hooks/useYYC3Head.ts` | 文档头管理 |
| usePWAManager / useInstallPrompt / usePushNotifications / useOfflineMode | `hooks/usePWAManager.ts` 等 | PWA 四件套 |
| useWebSocketData | `hooks/useWebSocketData.ts` | WS 数据订阅 |

留模块示例：usePatrol、useOperationCenter、useModelProvider、useBigModelSDK、useMusicPlayer、useEmotionMusic、useAIFamilyNav 等（业务语义明确）。

### 3.3 服务与库（lib/ 约 90 个中的基础设施子集）

| 资产 | 源位置 | 目标 | 说明 |
| ------ | -------- | ------ | ------ |
| storageManager 单例 | `src/app/services/storageManager.ts`（722 行） | `core/services/` | 配置/离线队列/同步统一入口，桥接 `src/database/DatabaseAdapter`；注意保持 core → database 单向 |
| 存储 | `lib/yyc3-storage.ts`、`cache-manager.ts`、`migrate-storage.ts` | `core/lib/storage/` | 命名空间/缓存/迁移 |
| 网络 | `lib/websocket-manager.ts`、`network-utils.ts`、`api-config.ts`、`ollama-url.ts` | `core/lib/network/` | WS 管理/URL 归一/配置 |
| 认证 | `lib/authContext.ts`、`supabaseClient.ts`、`supabaseClientReal.ts`、`crypto-vault.ts` | `core/lib/auth/` | Supabase 双客户端 + 加密保管 |
| 同步 | `lib/cross-tab-sync.ts`、`broadcast-channel.ts`、`crdt.ts`、`state-sync-manager.ts`、`data-bus.ts` | `core/lib/sync/` | 跨标签页同步/事件总线（模块间协作唯一通道） |
| 安全 | `lib/xss-protection.ts`、`error-handler.ts` | `core/lib/security/` | XSS 防护/错误归一 |
| MCP | `lib/mcp/`（5 文件） | `core/lib/mcp/` | 无业务依赖 |
| Agent 基座 | `lib/agent/agent-base.ts`、`agent-types.ts`、`agent-orchestrator.ts`、`index.ts` | `core/lib/agent/` | 编排内核上浮；`lib/agent/agents/` 8 个成员实现属 AI Family 业务，留模块并配置化 |
| 环境 | `lib/env-config.ts`、`config-validator.ts`、`validators.ts`、`yyc3-icons.ts`、`backgroundSync.ts` | `core/lib/utils/` | 类型安全环境变量（VITE_YYC3_*） |
| 设计令牌 | `config/colors.ts`、`config/design-system.ts` | `core/config/`（并入 core） | 基础令牌锁定 |
| i18n 框架 | `i18n/index.ts` + `hooks/useI18n.ts` | `core/i18n/` | 词条按模块拆分注册（zh-CN/en-US 各约 1400 行单文件需拆） |

### 3.4 跨域基础设施（原位模板化，不迁 src/core）

| 资产 | 源位置 | 处理 |
| ------ | -------- | ------ |
| 本地数据库引擎 | `src/database/`（DatabaseAdapter、ConnectionManager/Pool/Monitor、IndexManager、QueryAnalyzer/Cache、SlowQueryMonitor、types） | 逐字节模板化；各应用当前 md5 相同，是现成的「已复用」样本 |
| Electron 壳 | `electron/`（main/preload/ipc-handlers/database-handlers/permission-manager）+ `src/shared/ipc-types.ts` | 模板化；appId 统一 `com.yyc3.app.<name>` |
| 部署 | `deploy/`（server.mjs 零依赖静态+Ollama 反代、nginx.conf、start.sh、setup-nginx.sh、plist） | 模板化；**必须修正 plist 内嵌的旧机器路径**（`/Users/yanyu/Cloudpivotintellimatrix`、`/Users/my/YYC3-…` 两种遗留） |
| 状态基座 | `store/index.ts` 的根 Store 创建模式 | 改造为 `createRootStore(slices)` 工厂；app/ui-prefs/settings-ssot/offline 四个基础 slice 入 core，其余 26 个 slice 归业务模块 |

**明确不上浮**（业务耦合，留模块）：Patrol*/Operation*/FollowUp*/ServiceLoop*（运维）、ModelProvider*/UnifiedModel*/SDKChatPanel/AIAssistant（AI）、`components/ai-family/` 35 个业务组件、HotelDashboard/FamilyHotel/hotel-*（酒店）、ide/ 全目录与 CLITerminal/CodeEditor/DesignSystem*/ArchitectureAudit/RefactoringReport（开发工具）、CommStationPanel（通讯）、`config/page-config.ts`/`variable-center.ts`（系统管理域配置）、`lib` 中的 ai-family-*/family-*/hotel-*/音乐域/安全审计/性能工程文件。

---

## 四、业务模块拆分方案

### 4.1 模块标准结构

```
modules/<module-name>/
├── index.ts                  # 唯一出口：export const module = { router, menu, store?, i18n? }
├── router.ts                 # RouteConfig：path/name/meta{title,icon,permission}/children（lazy）
├── config/                   # menu.ts · constants.ts · agents.ts? —— 全部业务差异收敛点【配置项】
├── components/
│   ├── atoms/                # 模块专属原子（无业务逻辑）
│   ├── molecules/            # 组合原子，单一业务能力
│   └── organisms/            # 完整业务体（含状态与逻辑）
├── pages/                    # 页面装配层：组合 organisms + 注入配置/Hook，不写业务逻辑
├── hooks/                    # 模块专属 Hook
├── services/                 # 业务服务（对接 core 能力，禁止直连他模块）
├── store/<name>-slice.ts     # Zustand slice，符合 core/store 工厂签名
└── types/                    # 模块类型（跨模块通用类型须上浮 core/types，禁止模块间互引）
```

**对外导出约定**：模块仅经 `index.ts` 导出 `{ router, menu, store, i18n }` 四个注册项；应用装配层聚合注册，无需修改核心路由/菜单文件。**命名**：组件前缀带模块名（如 `MonitorDashboard`），与源项目现状一致。

### 4.2 八大业务模块 → 源码文件映射 → 应用承接

| 模块名 | 核心职责 | 源码归属（真实路径） | 承接应用（apps/） |
| -------- | ---------- | ---------------------- | ------------------- |
| monitor 监控中心 | 数据监控、巡查管理、告警规则、一键跟进、协同管理 | `DataMonitoring/Dashboard/Patrol*(4)/AlertBanner/AlertRulesPanel/CreateRuleModal/FollowUp*(5)/NodeDetailModal` + `metrics/log/node/follow-up` slices + `usePatrol` + `lib/alerting-manager` + `prometheus-adapter` | yyc3-monitor（24 文件已成型） |
| operation 运维管理 | 操作中心、服务闭环、文件/宿主机文件、数据库管理、连接配置/测试、报表导出、Docker | `Operation*(5)/ServiceLoopPanel/LoopStageCard/FileBrowser/HostFileManager/LocalFileManager/DatabaseManager/DatabaseConnectionPanel/ServiceConnectionTest/ReportGenerator/ReportExporter/ConfigExportCenter` + `fs/db-conn` slices + `lib/docker-observer/disaster-recovery/full-backup` | yyc3-ops（20 文件已成型） |
| ai-intelligence AI智能 | AI 决策、模型管理、AI 诊断、SDK 对话、全局 AI 浮窗 | `ModelProviderPanel/ProviderEditorModal/AddModelModal/UnifiedModelManager/UnifiedModelSelector/SDKChatPanel/AISuggestionPanel/AIDiagnostics/ActionRecommender/PatternAnalyzer/AIAssistant(浮窗,1210行,Layout 全局挂载)` + `model/provider/sdk-session/ai-suggestion` slices + `lib/inference-engine/zhipu-ai-service` + `useInference/useBigModelSDK/useMCP/useModelProvider` | yyc3-gateway（网关子域）+ yyc3-ai-assistant（对话/RAG 子域）+ yyc3-digital-human（生成管线） |
| ai-family AI Family | 8 角色时钟环、音乐空间、文娱、成长、通讯、语音（Whisper 本地推理） | `AIFamilyPage` + `components/ai-family/`（36 文件）+ `lib/agent/agents/`（8 成员）+ `lib/yyc3-core/ai-family/` + `ai-family-{intelligence,memory,sync,telemetry,types}` + `family-*-service/accessor/db-bridge` + 11 个 `family-*` slices + `useAgentOrchestrator/useAIFamilyNav` | yyc3-ai-family（16,381 行单模块）+ yyc3-music（音乐子域独立成应用） |
| smart-hotel 智慧酒店 | 角色映射控制台、员工/会话/绩效 | `HotelDashboard.tsx`（885 行，内含 `STAFF_FAMILY_MAP` 8 组映射）+ `FamilyHotel.tsx`（519 行）+ `lib/hotel-bridge.ts`（`FAMILY_TO_HOTEL_ROLE`/`HOTEL_ROLE_LABELS`/`toHotelStaffCard`）+ `ai-family-hotel-manager.ts`（1251 行）+ `hotel-knowledge-base/hotel-voice-service/ai-learning-engine` | 内嵌于 yyc3-ai-family（FamilyHotel 子页）；HotelDashboard 独立版随 business 副本散落 music/digital-human（待收敛） |
| system-management 系统管理 | 用户、统一设置、安全监控、操作审计、PWA 管理、配置/变量中心、数据编辑 | `SystemSettings/UnifiedSettingsPanel/UserManagement/ConfigCenter/VariableCenter/EnvConfigEditor/PageConfigEditor/SecurityMonitor/OperationAudit/PerformanceMonitor/PWAInstallPrompt/PWAStatusPanel/StorageConfigPanel/NetworkConfig/DataEditorPanel(Tables)/ThemeCustomizer/Login` + `user-mgmt/settings-ssot/ui-prefs` slices + `config/page-config.ts`/`variable-center.ts` | yyc3-admin（22 组件含 RbacCenter，最完整） |
| dev-tools 开发工具 | 内嵌 IDE、终端、架构审计、重构分析、设计系统 | `components/ide/`（28 文件：IDELayout/Workspace/TabBar/FileExplorer/GitPanel/XtermTerminal/AIChatPanel/DeployDialog…）+ `IDEPanel/CodeEditor/CLITerminal/IntegratedTerminal/DesignSystemEditor/DevGuidePage/ArchitectureAudit/RefactoringReport` + `design-system/`（4 文件）+ `ide-settings` slice + `lib/GitService/docs-generator` | yyc3-dev（30 文件 IDE + `cli/yyc-ide.ts` Agent CLI） |
| communication 通讯基站 | 连接配置、通信管理（5g/4g/wifi/mesh 基站） | `CommStationPanel.tsx`（249 行，自包含，仅依赖 GlassCard + usePersistedList） | 独立应用未建；现散存 yyc3-music、yyc3-digital-human 的 `modules/business/` |

**衍生业务域**（非源项目一级导航，十应用阶段新增）：music 音乐子域（`FamilyMusic/VinylPhotoPlayer/CoverFlow/VoiceMusicControlPanel` + `dmusic-resources/LyricsGenerator/SmartPlaylistGenerator/FamilyMusicThemes/MusicEventBus/EmotionMusicBridge/MultimodalEmotionEngine/VoiceProfileManager` + Subsonic 兼容层）、gateway 网关域（`gateway-api/registry-api/canary-api/provider-registry/prometheus-adapter/rag`）、digital-human 数字人域、comic-drama 漫剧六阶段管线域——均按同一模块标准结构装配。

### 4.3 与核心层的交互方式（仅三条通道）

1. **组件**：业务组件从 `@/core/components/*` 引入原子与反馈组件；页面经 props 向 `AgentClockLayout`/`AppShell` 注入配置与回调；
2. **状态**：业务 slice 注册进 `createRootStore` 工厂，经 core 暴露的组合规范访问；跨模块数据经 `core/lib/sync/data-bus` 事件或 URL 参数；
3. **能力**：业务 service 只调用 `core/lib/*` 与 `@/database/*` 封装；AI 能力统一走 `core/lib/mcp`、`core/lib/agent` 基座 + 自带 provider 适配。

---

## 五、迁移实施路径

### 阶段 0：基线冻结与纠偏（前置，1 个迭代）

| 交付物 | 验收标准 |
| -------- | ---------- |
| 回归基线 | 源项目 `pnpm test`（250+ 用例）、`pnpm build` 全绿并留档；e2e 关键路径（navigation/dashboard/cross-page-data-flow）通过 |
| 工程纠偏 | 修正包名失控：`apps/yyc3-dev`（name 应为 `yyc3-dev` 而非 `yyc3-ide`）、`apps/yyc3-monitor`（name 应为 `yyc3-monitor` 而非沿用 `yyc3-cloudpivot-intelli-matrix`）；全部应用补 `private: true`；删除 `modules/modules` 嵌套残留（admin/ops）；移除或实现 package.json 中引用但不存在的脚本（check-headers.js 等）；清理 `src/imports/` 素材区与 `stores/dashboard-stores.ts` legacy（连带 2 个测试文件） |

### 阶段 1：脚手架模板库建立（核心交付）

| 交付物 | 验收标准 |
| -------- | ---------- |
| `yyc3-app-scaffold` 模板（本文第二节目录树全量落地） | 从零 `pnpm i && pnpm dev && pnpm build && pnpm electron:dev` 一次通过；dev 端口按 322X 位段分配、生产 362X；`createHashRouter` + `base './'` 保持；manualChunks 10 分包与源一致 |
| 配置层三件套 | `config/app.ts`（项目信息）、`config/menu.ts`、`config/agents.ts` 全部生效——**只改这三个文件 + modules/** 即可产出新应用 |
| 部署模板 | plist（`com.yyc3.app.<name>(.server)`）/ nginx / server.mjs / start.sh 参数化，机器路径不再硬编码；Electron `build:mac/win/linux` 通过 |

### 阶段 2：核心抽离（源项目 → core）

| 交付物 | 验收标准 |
| -------- | ---------- |
| 3.1–3.4 清单全量迁移 | 视觉与交互回归对比通过（时钟布局逐帧对照截图）；core 组件单测覆盖率 ≥ 90%；`dependency-cruiser` 单向依赖零违规 |
| AgentClockLayout 组件化 | `AIFamilyPage` 改为装配层：8 成员经 `config/agents.ts` 注入（含 name/shortName/enTitle/color/icon/role/status 实测元数据），CLOCK_SLOTS/三针公式/10 秒轮换/自适应缩放 100% 保留；`FamilyHome` 内嵌时钟环入口、详情 Modal 交互不变 |

### 阶段 3：业务模块化（源项目 8 模块 → modules）

| 交付物 | 验收标准 |
| -------- | ---------- |
| 8 模块按 4.1 标准结构装配 | 每模块 `index.ts` 四注册项齐备；40+ 平铺路由迁移为模块 children 后全部可达（含 `/ai-family/:subpage` 18 个子页）；移除任意一个模块目录后，其余模块与核心构建、运行不受影响 |
| 状态拆分 | 30 个 slice 中 26 个业务 slice 归位模块；`useUnifiedStore` 组合 Hook 改造为工厂组合；持久化键兼容迁移（老键平滑过渡，无数据丢失） |
| i18n 拆分 | zh-CN/en-US 按模块拆词条并注册装载；`TranslationKeys` 类型保持从 zh-CN 推导；切换语言全量回归 |

### 阶段 4：十应用接入共享层（终结复制粘贴）

| 交付物 | 验收标准 |
| -------- | ---------- |
| pnpm workspace 化 | 根 `pnpm-workspace.yaml` + `@yyc3/core`、`@yyc3/ui`、`@yyc3/database`、`@yyc3/electron-shell`、`@yyc3/deploy` 共享包落地；十应用逐一接入；对应规划位 `yyc3-ui` 由此落地 |
| 复制资产收敛 | `Layout.tsx`（admin/ops/music）、`HotelDashboard+CommStationPanel`（music/digital-human）、`subsonic-library.mjs`（music/digital-human）、`src/database/`（十应用）、`modules/shared`、gateway 已漂移的 shared——全部改为包引用；全仓重复文件扫描（md5）归零 |
| 端口与部署清单化 | 3220–3229 / 3620–3629 端口表与 `com.yyc3.app.<name>.server` plist 命名全仓一致；launchd 全量重载验证 |

### 阶段 5：验收与性能基准

| 交付物 | 验收标准 |
| -------- | ---------- |
| 功能回归 | 源项目全部功能与交互在对应应用中等价可用（对照 74 张导航截图逐页核对）；Electron/PWA/Docker 三端兼容验证 |
| 性能基准 | 主包 ≤ 275KB、首屏 ≤ 1s（Lighthouse），构建耗时与产物体积不劣化于源项目基线 |
| 文档闭环 | 本文档族（拆分 APPS 清单 / AI Family 两篇 / 十应用 Readme）与代码同步更新；脚手架使用手册与模块开发指南发布 |

---

## 六、风险与注意事项

| # | 风险 | 规避方案 |
| ---- | ------ | ---------- |
| 1 | **单一根 Store 与 `useUnifiedStore` 组合 Hook**：30 个 slice 共享一个 barrel，拆分时组合选择器断裂 | 过渡期保留兼容 barrel（re-export 旧路径），按 slice 逐个迁移并双跑测试；工厂化后删除 barrel |
| 2 | **`MEMBERS_MAP` 全局可变单例**（shared.ts 运行时重建成员表），AI Family 与智慧酒店（FamilyHotel/HotelDashboard/STAFF_FAMILY_MAP）共享 | 时钟布局组件化后改为 props/config 注入；酒店域与 Family 域在同一应用内保持同一成员数据源，跨应用场景经 data-bus 同步 |
| 3 | **智慧酒店与 AI Family 的双向耦合**（hotel-bridge 依赖家人体系、FamilyHotel 内嵌 Family 域） | 拆分顺序锁定：先 core 化时钟与成员配置，再拆酒店；酒店独立成应用前必须完成成员数据注入接口抽象 |
| 4 | **复制粘贴已漂移**（Layout.tsx 实测 4 组 md5 变体：7 应用同源 admin/ai-assistant/ai-family/monitor/music/ops，gateway+digital-human 一组，dev、comic-drama 各自漂移；两套 plist 机器路径） | workspace 化前先做全仓 md5 diff，人工裁决差异归属，再统一为包引用； plist/端口以本清单表格为准全仓校正 |
| 5 | **i18n 单文件 1400 行**且 key 与业务强耦合 | 按模块拆分词条 + 合并校验测试（沿用 i18n-consistency/i18n-packs 测试）防漏 key |
| 6 | **Electron 兼容回归**：`base './'`、HashRouter、preload IPC 白名单任何一项改动都会破坏桌面端 | 三项列入不可修改项；每个阶段结束跑 `build:electron` 冒烟 |
| 7 | **性能回归**：chunk 合并/依赖升级可能破坏 manualChunks 10 分包与首屏指标 | 阶段 5 前每阶段对比 bundle 体积报告；禁止引入新核心依赖（负面清单），升级需附兼容性风险说明 |
| 8 | **测试资产迁移**：250+ 测试与源码路径强耦合 | 测试随被测代码同目录迁移；`vitest.config` 的 setup/shim 同步；先迁测试再迁实现，保持全程绿灯 |
| 9 | **`src/imports/` 素材区与 `stores/dashboard-stores.ts` legacy** 混入运行时依赖判断 | 明确其为非代码资产；迁移工具忽略该目录，避免误判循环依赖 |
| 10 | **规划位与实际不符导致重复建设**（system-management= admin 已承担；communication/ui 未落地） | 以《YYC3-Cloud-Intelli-Matrix-拆分APPS.md》现状表为唯一名单 SSOT，新建应用前先对照 |

**负面清单（红线）**：禁止修改核心组件视觉结构、交互逻辑与动效；禁止在 core 写入业务逻辑/业务常量/业务文案；禁止业务模块交叉引用与共享状态；禁止破坏既有提交规范与 CI 流程；禁止引入新的核心依赖。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v3.0.1 | 2026-11-07 | 自查整改：截图总数 69→74（实测）· Layout.tsx 复制断言按独立复验精化为 4 组 md5 变体 | YYC³ Team |
| v3.0.0 | 2026-11-07 | 全文重审：修正技术栈事实（Vite 8/Tailwind 4 CSS-first/Zustand 5/HashRouter/10 分包）· 修正时钟布局真实位置（AIFamilyPage.tsx，非 FamilyCluster.tsx）· 六章结构重组 · 核心资产清单落到真实文件路径 · 补充十应用承接映射与迁移五阶段验收标准 | YYC³ Team |
| v2.0.0 | 2026-11-06 | 初版分层架构与目录规范 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
