---
file: YYC3-dev-Readme.md
title: YYC³ dev 深度技术分析拆分架构 Readme
description: YYC³ dev（YYC³ IDE）开发工具应用 — 内嵌 IDE/终端/架构审计/Agent CLI 的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, dev, ide, terminal, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: advanced
---

# YYC³ dev 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-dev`（YYC³ IDE）承接源项目「开发工具」一级导航全域：内嵌 IDE、集成终端、架构审计、重构分析、设计系统、开发指南。它还独有 **Node CLI**（`cli/yyc-ide.ts`，headless 执行 agent/memory/sandbox 三命令），是家族中「前端应用 + CLI 工具」双形态的特例。

> ✅ 命名已纠偏：package.json name 原为 `yyc3-ide`，已于 2026-11-07 对齐为 `yyc3-dev`（总纲阶段 0 纠偏闭环）。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | name `yyc3-dev`（2026-11-07 纠偏，原 `yyc3-ide`）· dev **3223** / 生产 **3623** |
| 规模 | src 559 文件（191 tsx + 368 ts）· `modules/dev` 核心 **3,770 行** |
| 路由 | `/` · ide · terminal · theme · design-system · dev-guide · architecture · refactoring · agent · settings · users · config-center · variables · rbac |
| 独有能力 | `lib/sandbox/wasm-probe.ts`（WASM 沙箱探测）· `lib/ide-memory.ts` · Agent CLI（ide:agent / ide:memory / ide:sandbox 脚本） |

## 三、目录结构（实测）

```
yyc3-dev/src/app/modules/
├── dev/              # ★ 核心（3,770 行）
│   ├── ide/          # 30 文件完整 IDE：IDELayout · Workspace · TabBar · IDETerminal ·
│   │                 #   XtermTerminal/XtermIntegration · FileExplorer · GitPanel ·
│   │                 #   AIChatPanel · DeployDialog · IDEStatusBar · NotificationPanel …
│   ├── agent/AgentPanel
│   ├── design-system/   # DesignTokens · ComponentShowcase · StageReview · DesignSystemPage
│   ├── ArchitectureAudit.tsx   # 725 行
│   ├── RefactoringReport.tsx   # 861 行
│   ├── IntegratedTerminal.tsx  # 544 行
│   └── CLITerminal.tsx         # 216 行
├── admin/            # 瘦身版支撑页
└── shared/
└── cli/yyc-ide.ts    # ★ Node CLI（复用 src/app/lib/agent/loop 内核）
```

## 四、核心资产

- **内嵌 IDE 组件族**（ide/ 30 文件）：布局系统（IDELayout/LayoutContext/Panel 系列）、文件树、Git 面板、xterm 终端、AI 对话面板、部署对话框——家族内最重的自研编辑器资产，dev 域独占；
- **代码质量工具**：ArchitectureAudit（架构审计）、RefactoringReport（重构分析）——本仓库拆分工程自身即其用例；
- **设计系统工作台**：DesignTokens/ComponentShowcase/StageReview（对应源项目 design-system/ 四文件）；
- **Agent CLI**：headless 模式复用 agent loop 内核，是核心层 `lib/agent` 基座的第二消费形态（GUI 之外）。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| IDE 全家 | `src/app/components/ide/`（28 文件：IDELayout/Workspace/TabBar/FileExplorer/GitPanel/XtermTerminal/AIChatPanel/DeployDialog/GPUNodeCard/ide-types 等）+ `IDEPanel.tsx` |
| 终端 | `IntegratedTerminal.tsx`、`CLITerminal.tsx`、`hooks/useTerminal.ts` |
| 审计与重构 | `ArchitectureAudit.tsx`、`RefactoringReport.tsx` |
| 设计系统 | `components/design-system/`（4 文件）、`DesignSystemEditor.tsx`、`DevGuidePage.tsx`、`hooks/useDesignSystem.ts` |
| 编辑器 | `CodeEditor.tsx`（@uiw/react-codemirror） |
| 状态与库 | `store/slices/ide-settings-slice.ts`、`lib/GitService.ts`、`docs-generator.ts`、`api-docs-generator.ts` |

## 六、依赖关系与拆分要点

- **依赖核心**：ui 原子、useKeyboardShortcuts、usePersistedState、storageManager、agent 基座（CLI 复用 loop 内核）；
- **独占性强**：ide/ 组件族仅本应用使用，**留在本模块不下沉 core**（避免核心层臃肿）；设计系统工作台同理；
- **与 admin**：config-center/variables 支撑页与 admin 应用同源，待 workspace 收敛；
- **演进**：按《YYC3-IDE-演进实施文档》推进（E4 WASM 与 CLI 已落地 2026-10-06）。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 开发工具域最完整实现（IDE + 审计 + 设计系统 + CLI） |
| 2 | 包名纠偏 | ✅ name 已改 `yyc3-dev`（2026-11-07，commit d75b375；测试 214/4053 全绿） |
| 3 | admin/shared 副本 | ⏳ 待 workspace 化收敛 |
| 4 | WASM 沙箱 | ✅ E4 已落地（wasm-probe），保持模块内自治 |

## 八、验收对照

- ✅ 功能回归：对照导航截图「一级导航-开发工具」7 张（终端/主题定制/架构审计/重构分析/开发指南/设计系统/IDE）逐页一致；
- ✅ CLI 验收：ide:agent / ide:memory / ide:sandbox 三命令按 E4 落地记录验证。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.1.0 | 2026-11-07 | 包名纠偏闭环同步（yyc3-ide → yyc3-dev，d75b375） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：IDE 资产分析、CLI 双形态、包名勘误与源码映射 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版占位 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
