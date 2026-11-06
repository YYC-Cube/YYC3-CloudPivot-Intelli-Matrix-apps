---
file: YYC3-AI-Family-Agent时钟布局项目脚手架模板-工程化复用方案.md
title: YYC³ 多 Agent 时钟布局项目脚手架模板 · 工程化复用方案
description: YYC³ 多 Agent 时钟布局脚手架模板 — 基于源项目实测技术栈的分层架构、配置驱动复用与新项目创建全流程
author: YYC³ Team <admin@0379.email>
version: v2.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, scaffold, clock-layout, template, reuse]
category: architecture
language: zh-CN
audience: architects,developers
complexity: advanced
---

# YYC³ 多 Agent 时钟布局项目脚手架模板 · 工程化复用方案

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

基于源项目 YYC3-CloudPivot-Intelli-Matrix 的**实测技术栈**与 AI Family 时钟视觉组件（`src/app/components/AIFamilyPage.tsx`），抽离出可 100% 复用的底层架构模板。所有新项目仅通过配置智能体定义与业务模块即可快速创建，核心代码零修改。本方案与《YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导》（总纲）、《YYC3-AI-Family-Agent模块拆分指导》（组件级）配套使用。

## 一、核心设计原则

1. **架构分层原则**：严格遵循「应用装配层 → 业务领域层 → 核心框架层 → 基础设施层」四层架构（定义见总纲第一节），与源项目结构对齐后抽离；
2. **核心不变原则**：Agent 时钟视觉组件、全局布局骨架、工程化配置、路由体系、基础服务、错误处理机制 100% 复用，不允许修改核心代码；
3. **配置扩展原则**：业务差异、智能体定义、主题风格、导航菜单全部通过配置文件实现；
4. **类型安全原则**：全链路 TypeScript ^5.9.3 严格模式，从环境变量（`env-config.ts` 类型安全读写）到组件 Props 完整类型覆盖，禁止 any；
5. **性能一致原则**：继承源项目代码分割（manualChunks 10 分包）、懒加载、`base './'`、PWA 离线缓存等全部构建与运行时实践。

## 二、工程化配置体系（开箱即用底座）

### 2.1 构建与编译配置（实测版本）

**技术栈锁定**：React ^19.2.5 · TypeScript ^5.9.3 · **Vite ^8.0.9** · Tailwind CSS ^4.2.1 · Zustand ^5.0.12 · react-router ^7.13/7.14 · Electron ^41 · Motion ^12.34.5 · Radix UI · Vitest ^4.1.4 · Playwright。

```
├── vite.config.ts          # 主配置（核心不可改）：base './' · 别名 @→src · 端口 · Ollama 代理 · manualChunks
├── tsconfig.json           # TypeScript 严格模式（引用 tsconfig.base.json）
├── tsconfig.base.json      # 基础编译选项
├── postcss.config.mjs      # Tailwind CSS 4 插件链（@tailwindcss/vite）
└── vitest.config.ts        # Vitest 4 + @vitest/coverage-v8
```

> **勘误**：源项目**没有** `vite.electron.config.ts`、`tsconfig.node.json`、`tailwind.config.ts`。Electron 构建走 `tsc`（编译 electron/ 至 dist-electron）+ `electron-builder`；Tailwind 4 为 CSS-first 配置（令牌写在 `src/styles/tailwind.css` 的 `@theme` 块），无 JS 配置文件。

**核心配置项（不可修改）：**

- 别名系统：`@ → ./src`；核心层经 `@/core/*`、业务层经 `@/modules/*` 访问；
- 代码分割策略：manualChunks 实测 **10 分包**——`react-vendor`（react/react-dom）、`mui-vendor`、`radix-vendor`、`recharts-vendor`、`lucide-vendor`、`motion-vendor`、`date-vendor`（date-fns）、`router-vendor`（react-router）、`supabase-vendor`、`vendor`（其余 node_modules 兜底）；`chunkSizeWarningLimit: 600`；
- 构建产物：`base: './'`（Electron file:// 兼容必需）、esbuild minify、静态资源 hash 命名；
- 开发服务器：`host: true`；源项目端口 3218；十应用家族端口纪律 **dev 3220–3229 / 生产 3620–3629**；Ollama 代理 `/api/v1/llm/ollama → localhost:11434`。

**可扩展配置项：** `@theme` 主题令牌与自定义工具类、新增 Vite 插件（需兼容性校验）、业务环境变量（同步补 env.d.ts）。

### 2.2 代码规范与质量保障（实测）

- **TypeScript**：`strict` 严格模式，禁止 any；
- **Prettier**（`.prettierrc` 实测值）：**分号（semi: true）、双引号（singleQuote: false）、行宽 100、尾逗号 all、arrowParens always、endOfLine lf**；
- **ESLint**：ESLint ^10 + typescript-eslint ^8 + react-hooks 插件（依赖与 `lint`/`lint:fix` 脚本齐备；源项目仓库根暂无 ESLint 配置文件，脚手架落地时**必须补齐 eslint.config.js** 并纳入 CI）；
- **提交规范**：Conventional Commits（`feat/fix/docs/style/refactor/perf/test/chore`）；
- **前置校验**：源项目无 husky，使用 package.json `precommit` 脚本（`check:testid → lint:fix → type-check`）；脚手架保持该模式（或补 git hook 时不得破坏现有流程）；
- **CI**（`workflows/ci.yml` 实测）：Node 20 + pnpm 9 → lint → vitest（覆盖率 80% 门槛）→ vite build。

### 2.3 环境变量体系（实测 `VITE_YYC3_` 前缀）

> **勘误**：源项目不存在 `VITE_APP_MODE`、`VITE_SUPABASE_URL`、`VITE_GHOST_MODE` 等旧版文档所列变量。真实体系为 `src/app/lib/env-config.ts` 定义的 `EnvConfig` 运行时配置 + `VITE_YYC3_*` 环境变量覆盖。

| 变量名 | 作用 | 备注 |
| -------- | ------ | ------ |
| `VITE_YYC3_SYSTEM_NAME` | 系统名称（品牌定制点） | 新项目必改 |
| `VITE_YYC3_SYSTEM_VERSION` | 系统版本 | — |
| `VITE_YYC3_API_BASE_URL` | API 基础地址 | — |
| `VITE_YYC3_WS_ENDPOINT` | WebSocket 端点 | — |
| `VITE_YYC3_OLLAMA_BASE_URL` | Ollama 服务地址 | 默认 localhost:11434 |
| `VITE_YYC3_OLLAMA_PROXY_PATH` | Ollama 代理路径 | — |
| `VITE_YYC3_CLUSTER_ID` | 集群标识 | — |
| `VITE_YYC3_STORAGE_PREFIX` | 本地存储命名空间前缀 | 多应用同源部署时必改（防键冲突） |
| `VITE_YYC3_ENABLE_MOCK` | Mock 模式开关 | `"true"/"false"` |
| `VITE_YYC3_ENABLE_DEBUG` | 调试开关 | — |
| `VITE_YYC3_ZHIPU_API_KEY` | 智谱 API Key | 敏感，仅构建环境注入 |
| `VITE_YYC3_DEEPSEEK_API_KEY` | DeepSeek API Key | 敏感，仅构建环境注入 |

运行时访问经类型安全 API：`env<K>()`、`getEnvConfig()`、`setEnvConfig()`、`resetEnvConfig()`、`exportEnvConfig()`、`importEnvConfig()`、`onEnvConfigChange()`。新项目追加业务变量须同步补 `env.d.ts` 声明。

### 2.4 标准化目录结构

所有新项目严格遵循同一目录结构（完整树与层级标注见总纲第二节），要点：

```
src/
├── core/                    # 核心复用层（100%不可修改）
│   ├── layout/              # AppShell · AgentClockLayout（★核心时钟）· PageChrome
│   ├── components/          # ui/(50 原子) · feedback · motion · theme · branding · data-display
│   ├── router/ · store/（createRootStore 工厂）· services/（storageManager）
│   ├── hooks/ · lib/（storage/network/auth/sync/security/mcp/agent/utils）· i18n/ · types/
├── config/                  # ★ 项目配置层（新项目仅修改此处）
│   ├── app.ts               # 项目名称/版本/logo/品牌
│   ├── agents.ts            # 8 智能体元数据（时钟布局数据源）
│   ├── menu.ts              # 导航菜单
│   └── env.d.ts             # VITE_YYC3_* 类型声明
├── modules/                 # 业务模块层（新项目业务代码写在此，标准结构见总纲 4.1）
├── database/ · shared/ · styles/   # 基础设施（模板化逐字节复用）
├── App.tsx · main.tsx       # 装配层
```

## 三、全局布局体系（100% 视觉复用）

### 3.1 整体布局架构（源项目 Layout.tsx 实测）

- **桌面端**：左侧 Sidebar + 顶部 TopBar + 主内容区（Outlet）；
- **移动端**：TopBar + 主内容区 + 底部 BottomNav（Tab 导航）；
- **全局挂载件**：AIAssistant 全局 AI 浮窗（1210 行，浮球+可拖拽面板，位置持久化至 ui-prefs slice）、CommandPalette（Ctrl+K 命令面板）、IntegratedTerminal——AppShell 以**插槽**形式保留三者，新项目可经配置决定是否挂载；
- **布局状态**：侧边栏折叠/展开、深色/浅色主题，经 ui-prefs/settings-ssot slice 持久化。

### 3.2 核心复用组件：AgentClockLayout（多 Agent 时钟布局）

> **组件定位**：全局核心视觉组件（自 `AIFamilyPage.tsx` 抽离），所有项目复用同一组件结构，**仅可修改智能体配置数据，不可变更视觉布局与交互逻辑**。不可变更项与原子拆分详见《模块拆分指导》第四节的逐条实测清单（CLOCK_SLOTS 八槽位 0°–315°、三针动效公式、10 秒发言轮换、ResizeObserver 自适应）。

#### 可配置项（通过 `src/config/agents.ts` 修改）

```typescript
// src/config/agents.ts —— 类型与字段以模块拆分指导 4.3 为准（ClockAgentConfig）
export const AGENT_LIST: ClockAgentConfig[] = [
  // 8 个智能体配置：id/name/shortName/enTitle/icon/color/angle/timeLabel/role/status
  // AI Family 源值：navigator·言启·千行·#FFD700｜thinker·语枢·万物·#FF69B4｜prophet·预见·先知·#00BFFF｜
  //   bolero·千里·伯乐·#E8E8E8｜meta-oracle·元启·天枢·#00FF88｜sentinel·智云·守护·#BF00FF｜
  //   master·格物·宗师·#C0C0C0｜creative·创想·灵韵·#FF7043
  // 新项目按需整体替换成员与配色；槽位角度保持 45° 步进以保证时钟语义
];
```

### 3.3 全局导航系统

- **侧边栏导航**：读取 `config/menu.ts` 生成菜单，支持折叠、图标、激活高亮；
- **顶部状态栏**：连接状态、通知中心、用户菜单、语言切换（LanguageSwitcher，i18n 中英双语）；
- **路由联动**：菜单与路由经同一 `RouteConfig` 元数据绑定，当前路由自动高亮；
- **快捷键系统**：Ctrl+K 命令面板、全局快捷键（useKeyboardShortcuts）。

## 四、路由体系（HashRouter + 模块化注册）

基于 react-router 7（源项目为 **createHashRouter**——Electron file:// 场景必需，不可改为 BrowserRouter）。

### 4.1 路由分层架构

```
根路由 (/)                          # createHashRouter
└── 布局路由 (AppShell)              # 静态导入（仅 Layout/NotFound/ErrorBoundary）
    ├── 业务模块路由 children        # 全部 lazy() + withSuspense(ErrorBoundary+Loading)
    ├── 模块二级路由（如 /ai-family/:subpage → AIFamilyRouter 18 子页分发）
    └── 404 (NotFound)
```

### 4.2 核心路由能力（源项目实测模式）

1. **路由懒加载**：页面级组件一律 `lazy(() => import(...).then(m => ({ default: m.Xxx })))`（命名导出转换）+ `withSuspense()`（ErrorBoundary level="module" + 统一 Loading fallback）；
2. **路由元信息**：`RouteConfig` 的 `meta` 支持 `title/icon/permission` 等；
3. **路由注册**：装配层 `routes.tsx` 聚合 `modules/*/router` 导出（新项目在模块内新建 router.ts 即完成注册，无需修改核心文件）；
4. **过渡动画**：FadeIn/PageChrome 统一转场（Motion 12）。

### 4.3 业务路由扩展方式

```typescript
// src/modules/demo/router.ts
import { lazy } from 'react';
import type { RouteConfig } from '@/core/router/types';

export const demoRoutes: RouteConfig = {
  path: '/demo',
  name: 'demo',
  meta: { title: '示例模块', icon: 'Grid3X3' },
  children: [
    { path: 'list', name: 'demo-list', component: lazy(() => import('./pages/List')) },
  ],
};
```

## 五、基础服务层（通用能力复用）

### 5.1 状态管理体系（实测：Zustand 5 为主）

> **勘误**：旧版文档所称「Context + 自定义 Hooks 三层状态管理」与源码不符。真实架构：

- **全局状态**：**Zustand 5 单一根 Store**——源项目 `store/index.ts`（barrel + `useUnifiedStore` 组合 Hook）+ `store/slices/` 30 个 slice（app/ui-prefs/settings-ssot/offline 为基础设施 slice，其余为业务 slice）；persist 中间件持久化（存储键经 `VITE_YYC3_STORAGE_PREFIX` 隔离）；脚手架改造为 `createRootStore(slices)` 工厂以支持模块化注册；
- **上下文状态**：仅 AuthContext（认证）与 I18nContext（语言）用 React Context（App.tsx 装配顺序锁定）；
- **模块状态**：业务模块以 slice 形式注册进根 Store 工厂；模块内局部状态用自定义 Hooks；
- **本地持久化**：usePersistedState + core/lib/storage（yyc3-storage 命名空间封装）+ services/storageManager（722 行单例，桥接 src/database，支持离线队列与同步）；
- **遗留清理**：源项目 `stores/global-store.ts`（Config+Chat persist）与 `stores/dashboard-stores.ts`（legacy）在脚手架中**不纳入**，新项目禁止再建平级 store 目录。

### 5.2 数据请求与通信服务

- **多后端适配**：Supabase 客户端（supabaseClient/supabaseClientReal 双实例）、Ollama 本地推理（vite 代理 + ollama-url 归一）、自建网关（如 gateway 应用的 `/api/gw` 转发模式）；
- **WebSocket 服务**：websocket-manager（连接管理、心跳、重连、订阅分发）+ useWebSocketData；
- **缓存策略**：cache-manager（过期失效、手动刷新）+ QueryCache（数据库查询缓存，src/database 内置）；
- **跨标签页同步**：cross-tab-sync + broadcast-channel + crdt + data-bus（模块间协作唯一通道）。

### 5.3 AI 服务抽象层

- **统一接入**：智谱（zhipu-ai-service/useBigModelSDK）、Ollama、浏览器端推理（@mlc-ai/web-llm、inference-engine）；新增 provider 实现 adapter 接口即可；
- **智能体编排**：core/lib/agent 基座（agent-base/agent-types/agent-orchestrator）——对应时钟布局 8 角色；成员实现与人格配置留业务模块；
- **MCP**：core/lib/mcp（bridge/context/server/tools-builtin）；
- **对话管理**：MultiTurnDialogManager、会话上下文与流式输出封装。

### 5.4 存储与离线服务

- **本地数据库**：`src/database/`（DatabaseAdapter、ConnectionManager/Pool、QueryCache、SlowQueryMonitor 等 9 文件）——逐字节模板化复用；
- **PWA**：manifest.json + Service Worker + usePWAManager/useInstallPrompt/usePushNotifications/useOfflineMode 四件套；
- **离线优先**：storageManager 离线队列，网络恢复自动同步（backgroundSync）。

## 六、错误处理体系（全链路异常捕获）

1. **视图层**：全局 ErrorBoundary（分 module 级与全局级，Loading/Error 降级 UI 统一；懒加载失败可重试）；
2. **运行时**：error-handler 归一错误；Figma 平台加载错误过滤（figma-error-filter，App.tsx 已集成拦截）；
3. **数据层**：Supabase/Ollama 调用经服务层统一错误映射与提示；
4. **路由级**：404 NotFound + 模块子页 LazyErrorBoundary（AIFamilyRouter 模式：子页不可用时展示「页面暂时不可用」降级卡片）。

## 七、模板复用与项目创建流程

### 7.1 100% 复用保障机制

1. **核心层锁定**：`src/core/`、`src/database/`、`electron/`、构建配置全部只读；
2. **配置驱动**：项目名/logo/主题/成员/菜单全部经 `src/config/`；
3. **业务隔离**：业务代码只写 `src/modules/`；
4. **版本对齐**：依赖版本锁定（见 2.1），升级由模板统一维护；十应用家族成员跟随模板升级（负面清单：禁止私引新核心依赖）；
5. **端口与命名纪律**：dev 322X / 生产 362X；plist `com.yyc3.app.<name>(.server).plist`；appId 同名；包名必须等于目录名 `yyc3-<name>` 且 `private: true`。

### 7.2 新项目创建步骤（对应十应用家族扩员流程）

1. **克隆模板**：基于脚手架模板创建 `apps/yyc3-<name>/`；
2. **基础配置**：`config/app.ts` + `package.json` name/port + `vite.config.ts` server.port + plist/nginx 端口（四处置点逐一核对）；
3. **成员配置**：`config/agents.ts` 替换为新项目的智能体定义（保持 8 槽位 45° 步进）；
4. **主题配置**：`src/styles/tailwind.css` 的 `@theme` 令牌适配品牌；
5. **业务开发**：`modules/<module>/` 按标准结构开发，导出 `{ router, menu, store }`；
6. **注册接线**：`routes.tsx` 聚合模块路由、`config/menu.ts` 装配菜单；
7. **环境变量**：`.env` 配置 `VITE_YYC3_*`（必改 SYSTEM_NAME 与 STORAGE_PREFIX）；
8. **验收**：对照总纲阶段 5 标准回归（功能对照导航截图、bundle 体积、Lighthouse 首屏 ≤ 1s、主包 ≤ 275KB）。

### 7.3 构建与部署复用

- **Web 端**：`pnpm build` → dist/；launchd（server.mjs 零依赖静态服务 + Ollama 反代）或 nginx 托管；
- **桌面端**：`pnpm build:electron / build:mac / build:win / build:linux`（electron-builder 多平台）；
- **PWA**：构建自动纳入 manifest + SW，支持离线；
- **CI/CD**：复用 workflows/ci.yml（lint → vitest 80% → build）。

## 八、代码拆分最佳实践对齐

1. **组件拆分**：原子 → 分子 → 有机体 → 页面，单向依赖，禁止反向引用；
2. **职责分离**：页面只做装配；逻辑封装在 Hooks；数据访问统一在 services；业务 slice 管共享状态；
3. **类型下沉**：模块类型留模块 types/；跨模块类型上浮 core/types（禁止模块间互引类型）；
4. **常量配置化**：魔法数字、文案、枚举全部抽离为常量或 config；i18n 词条不入组件硬编码；
5. **副作用隔离**：所有副作用收敛到 useEffect / 自定义 Hooks / services，组件保持纯渲染；
6. **品牌纪律**：文档正文 `YYC³`、代码与路径 `YYC3`、UI 视觉品牌按十应用家族口径（YanYuCloud）。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.0.0 | 2026-11-07 | 实测校准：Vite 8（旧版误写 7）· Tailwind 4 CSS-first（无 tailwind.config.ts/vite.electron.config.ts）· manualChunks 实为 10 分包 · Prettier 实为分号+双引号 · 环境变量体系修正为 VITE_YYC3_*（旧版变量名系虚构）· 状态管理修正为 Zustand 5 根 Store + 30 slices · 路由锁定 HashRouter · 补端口纪律与包名纪律 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版脚手架复用方案 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
