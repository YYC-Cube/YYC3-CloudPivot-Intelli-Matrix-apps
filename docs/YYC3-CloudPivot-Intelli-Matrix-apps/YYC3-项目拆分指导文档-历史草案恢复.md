---
file: YYC3-项目拆分指导文档-历史草案恢复.md
title: YYC³ 项目拆分指导文档 · 历史草案恢复（Monorepo 包架构蓝图）
description: 自 vim swap 恢复的旧机草案《YYC3-项目拆分指导文档》— 细粒度 @yyc3/* 包架构蓝图（contracts/data-core/react-data/worker-pool/design-system）与工程门禁设计，作为 Packages 体系的历史蓝本
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-10-09
updated: 2026-11-07
status: archived
tags: [yyc3, monorepo, packages, blueprint, recovery]
category: architecture
language: zh-CN
audience: architects
complexity: advanced
---

# YYC³ 项目拆分指导文档 · 历史草案恢复（Monorepo 包架构蓝图）

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 恢复说明（2026-11-07）

本档案自仓库根遗留的 vim swap 文件 `.YYC3-项目拆分指导文档.md.swp`（40960 字节，Vim 9.1，创建于旧开发机 `yyc3-77.local`，原路径 `~my/YYC3-CloudPivot-Intelli-Matrix/YYC3-项目拆分指导文档.md`，文件时间戳 2026-10-09）经 `strings` 提取并重组而成。

- **性质**：这是团队在「十应用家族」成型之前（约 2026-10-09）撰写的**细粒度 Monorepo 包架构蓝图**——是现行《YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导》的历史蓝本；
- **与现状的差异**：蓝图描述的是「packages/* + modules/* + apps/web|electron|pwa」的目标态；现仓库实际为「apps/yyc3-* 十应用 + electron 内嵌每应用」格局。两版对照见《Packages 指导》第十一节；
- **保真声明**：swap 经 strings 提取为碎片，章节顺序已按内容逻辑重组；个别数值（如覆盖率阈值、版本号）以提取原文为准，不确定处以「（草案原值）」标注。恢复后 swap 原件已删除。

---

## 一、蓝图分层总览（草案原文结构）

```
┌────────────────────────────────────────────────────────────┐
│ Apps        apps/web-app · apps/electron-app · apps/pwa-app │
│             （单 App 多形态：Electron renderer 复用 web-app）│
├────────────────────────────────────────────────────────────┤
│ Modules     module-monitor · module-inspection             │
│             module-operation · module-ai · module-settings │
│             （业务模块，模块间禁止互引）                     │
├────────────────────────────────────────────────────────────┤
│ Business    @yyc3/business-components（跨模块业务组件）     │
├────────────────────────────────────────────────────────────┤
│ Core        @yyc3/react-data（React 数据层，peerDep: react）│
│             @yyc3/data-core（平台无关数据引擎，禁依赖 React）│
│             @yyc3/worker-pool（Worker 池）                  │
│             @yyc3/ai-core · @yyc3/hooks                     │
├────────────────────────────────────────────────────────────┤
│ Base        @yyc3/design-system · @yyc3/contracts          │
│             @yyc3/types · @yyc3/shared-utils               │
├────────────────────────────────────────────────────────────┤
│ Tooling     @yyc3/{tsconfig,eslint-config,vite-config,     │
│             vitest-config}（packages/config/）             │
└────────────────────────────────────────────────────────────┘
```

## 二、工作区与工具链（草案原文配置）

### 2.1 pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'modules/*'
  - 'packages/*'
```

### 2.2 根 package.json（草案原值）

```json
{
  "name": "yyc3-cpim",
  "private": true,
  "packageManager": "pnpm@9.12.0",
  "engines": { "node": ">=20.11.0" },
  "scripts": {
    "dev": "turbo run dev --parallel",
    "build": "turbo run build",
    "test": "turbo run test",
    "type-check": "turbo run type-check",
    "lint": "turbo run lint",
    "graph": "pnpm dlx depcruise --config .dependency-cruiser.cjs packages modules apps",
    "changeset": "changeset",
    "version-packages": "changeset version",
    "release": "turbo run build && changeset publish"
  }
}
```

### 2.3 turbo.json

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["tsconfig.base.json", ".env"],
  "pipeline": {
    "build": { "outputs": ["dist/**", ".vite/**"], "dependsOn": ["^build"] },
    "test": { "dependsOn": ["^build"], "outputs": [] },
    "type-check": { "outputs": [] },
    "lint": { "outputs": [] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

### 2.4 .dependency-cruiser.cjs（依赖规则，草案原文规则名）

```javascript
module.exports = {
  forbidden: [
    { name: 'no-data-core-to-react', severity: 'error',
      from: { path: '^packages/data-core/' },
      to: { path: '^node_modules/react', dependencyTypes: ['npm'] },
      comment: 'data-core 不依赖 React（平台无关）' },
    { name: 'no-ui-to-hooks', severity: 'error',
      from: { path: '^packages/design-system/' },
      to: { path: '^packages/hooks/' },
      comment: 'design-system 不依赖 hooks' },
    { name: 'no-module-to-module', severity: 'error',
      from: { path: '^modules/([^/]+)/' },
      to: { path: '^modules/([^/]+)/', pathNot: '^modules/$1/' },
      comment: '模块间禁止互引，跨模块经 @yyc3/contracts' },
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'no-orphans', severity: 'warn',
      from: { orphan: true, pathNot: ['\\.d\\.ts$', 'index\\.ts$', '\\.config\\.'] }, to: {} }
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'require', 'node', 'default'] }
  }
};
```

### 2.5 tsconfig.base.json（别名）

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["src/*"],
      "@yyc3/design-system": ["packages/design-system/src"],
      "@yyc3/types": ["packages/types/src"]
    }
  }
}
```

### 2.6 Changesets（.changeset/config.json，草案原值）

```json
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.0/schema.json",
  "access": "restricted",
  "baseBranch": "main",
  "commit": false,
  "updateInternalDependencies": "patch",
  "ignore": ["@yyc3/web-app", "@yyc3/electron-app", "@yyc3/pwa-app", "@yyc3/module-*"]
}
```

## 三、核心包设计（草案要点）

### 3.1 @yyc3/data-core（平台无关数据引擎，禁依赖 React）

```
packages/data-core/src/
├── supabase/    createClient.ts · auth.ts · access/       # Supabase 适配
├── realtime.ts  websocket/ ConnectionPool.ts · heartbeat.ts · reconnect.ts
├── rest/        HttpClient.ts
├── adapters/    Adapter.ts（端口适配）
├── process/     transform.ts · aggregate.ts · metrics.ts · anomaly.ts
├── cache/       TtlCache.ts · RequestDeduper.ts · strategies.ts
├── client/      createDataClient.ts
├── ports/       StoragePort.ts · LoggerPort.ts · TimerPort.ts   # Web/Electron/Node 可替换端口
└── index.ts
```

要点：Supabase 与 WebSocket 双后端可切换；`createDataClient(config)` 统一入口（websocket 心跳 15000ms）；ports 模式实现 Web/Electron/Node 三端替换。

### 3.2 @yyc3/worker-pool（Worker 池）

- `pool.ts`：`WorkerPool` 类（队列 + `navigator.hardwareConcurrency || 4` 并发）；
- `worker-entry.ts`：`self.onmessage` 分发 `aggregate / computeMetrics / detectAnomaly`，复用 `@yyc3/data-core/process` 的纯函数——CPU 密集计算（聚合/指标/异常检测）下沉 Worker。

### 3.3 @yyc3/react-data（React 数据层）

- `DataProvider.tsx`（`<DataProvider client={dataClient}><App /></DataProvider>`）+ hooks：`useQuery`（key + `client.cache.getOrFetch` + 竞态取消）、`useMutation`、`useRealtime`、`useWorkerQuery`（对接 worker-pool）、`charts/useChartAdapter`（Recharts 适配）；
- package.json：`peerDependencies: { react, @yyc3/data-core }`。

### 3.4 @yyc3/contracts（跨模块契约）

- `routes.ts`：`ROUTES = { MONITOR: { ROOT: '/monitor', DETAIL: (id) => `/monitor/${id}` }, OPERATION: { ROOT: '/operation', RUN: (id) => `/operation/${id}/run` } } as const`；
- `events.ts`：`MonitorAlertEvent { type: 'monitor.alert'; nodeId; level: 'info'|'warn'|'error'; timestamp }`、`InspectionCompletedEvent { type: 'inspection.completed'; reportId; anomalies }`；
- `bus.ts`：`EventBus` 接口（emit / on<T extends CrossModuleEvent>），跨模块通信唯一通道。

### 3.5 @yyc3/design-system（设计系统，Tailwind 4 CSS-first）

- `package.json`（草案原值）：exports `{ ".", "./theme.css", "./tokens", "./styles/globals.css" }`，`sideEffects: ["*.css"]`，peerDependencies `react ^19.0.0 / react-dom ^19.0.0 / tailwindcss ^4.2.0`；
- `styles/theme.css`：`@theme` 块定义 `--color-primary/--color-accent` 语义令牌映射 `--cyber-primary/--cyber-accent`；`:root, [data-theme="cyan"]` 与 `[data-theme="magenta"]` 双主题切换（赛博青 `#00e5ff` / 品红 `#ff00aa`）；
- `ThemeProvider`：`useLocalStorage('yyc3-theme', 'cyan')` + `document.documentElement.dataset.theme = theme`；
- 无 `tailwind.config.js`（Tailwind 4 CSS-first）；`bg-[var(--color-primary)]` 改写为语义 `bg-primary`；
- Storybook（apps/storybook）承载组件展示。

### 3.6 Apps 层（单 App 多形态）

- `apps/web`：`@yyc3/web-app`，exports `"." → ./src/app.tsx`；`index.css` 首行 `@import "@yyc3/design-system/theme.css"; @import "tailwindcss";`；
- `apps/electron`：`src/main/`（主进程）+ `src/renderer/`（`main.tsx` 直接 `import { App } from '@yyc3/web-app'`，包 `ElectronPlatformProvider`）——Electron 100% 复用 Web App，仅 PlatformProvider 差异注入（文件系统/原生能力经平台端口）；
- `apps/pwa`：复用 web-app 加 PWA 壳。

## 四、质量门禁（草案原文指标）

| 维度 | 指标 |
| ------ | ------ |
| 依赖 | dependency-cruiser 违规 0 · madge `--circular` 0 · jscpd 重复率 ≤ 10% |
| 覆盖率（分层阈值，草案原值） | `packages/{design-system,data-core,shared-utils,react-data}`：85/85/80（行/函数/分支）· `business-components`：80/85/80 · `modules/**`：60/60/55 |
| 体积 | Web bundle size-limit **350KB gzip** · Electron 安装包 ≤ 120MB（electron-builder） |
| 性能 | 交互 < 16ms/帧 · Turbo build < 30s · dev 启动 < 5s |
| CI 步骤 | `pnpm install --frozen-lockfile` → `turbo run type-check` → `lint` → `test --coverage` → `pnpm graph`（依赖图校验）→ `turbo run build` → `pnpm dlx size-limit` |

## 五、迁移步骤（草案要点，序号以原文为准）

1. 统一全仓 tsconfig（草案称 21 个配置文件收敛）：`packages/config/` 提供 `@yyc3/{tsconfig,eslint-config,vite-config,vitest-config}`；
2. `src/app/types/**` → `@yyc3/types`；`src/app/lib/**` → `@yyc3/shared-utils`；
3. `src/styles/**` → `@yyc3/design-system/src/styles/`；`src/app/components/ui/**` → `design-system/src/components/`；
4. `src/app/hooks/**` → `@yyc3/hooks`；EventBus 接入跨模块通信；
5. Storybook 建设；`@/*` 别名全量替换为 `@yyc3/*`（grep 驱动）；
6. 分支 `chore/monorepo-init` 上完成工作区初始化（pnpm init → pnpm-workspace.yaml → turbo → dependency-cruiser → changesets → CI）。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-11-07 | 自 yyc3-77 遗留 swap 恢复成档（原稿约 2026-10-09），重组章节并标注保真声明 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
