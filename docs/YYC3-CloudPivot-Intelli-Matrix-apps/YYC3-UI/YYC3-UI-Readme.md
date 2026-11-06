---
file: YYC3-UI-Readme.md
title: YYC³ UI 规划位深度分析 Readme
description: YYC³ UI 共享组件包规划位 — 唯一非应用型规划位，落地形态为 packages/@yyc3/ui（apps/ 未落地）
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-11-07
updated: 2026-11-07
status: planned
tags: [yyc3, ui, shared-package, planning, architecture, split]
category: architecture
language: zh-CN
audience: architects,developers
complexity: advanced
---

# YYC³ UI 规划位深度分析 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、规划位声明

`yyc3-ui` 是《拆分APPS》14 位清单中的**第 14 位，规划未落地**，且是 14 位中**唯一的非应用型规划位**——它的落地形态不是 `apps/yyc3-ui` 可运行应用，而是共享组件包 **`packages/ui`（`@yyc3/ui`）**，属于《Packages 共享包复用体系指导》定义的 packages 分层中的核心一员。

## 二、现状：复制形态散布十应用

当前无任何共享包，UI 资产以三种复制形态存在：

| 形态 | 内容 | 分布 |
| -------- | -------- | -------- |
| 原子组件 | `components/ui/` shadcn/Radix 50 个（button/card/dialog/table/chart/form/tabs/sonner… + use-mobile + utils） | 十应用各自一份（`src/app/components/ui/`） |
| 模板布局层 | `modules/shared/`（Layout/Sidebar/TopBar/Login/CommandPalette 等 19 个） | 十应用各一份；**gateway 已漂移**（多出 FadeIn 等） |
| 品牌与反馈 | GlassCard、ErrorBoundary、YYC3Logo(Svg)、LanguageSwitcher、OfflineIndicator | 随各应用模板复制 |
| ⚠ 同名干扰 | zustand persist 键 `"yyc3-ui-prefs"`（ui-prefs slice） | 与本规划位**无关**，仅键名巧合 |

复制成本实证：`Layout.tsx` 在 admin/ops/music 三处 md5 相同，gateway 分叉——这是 packages 化的第一驱动力。

## 三、目标定位与包边界

`@yyc3/ui`（packages/ui）建议边界：

```
packages/ui/
├── src/
│   ├── primitives/       # shadcn/Radix 50 原子（自 components/ui/ 收敛）
│   ├── layout/           # AppShell 族（Layout/TopBar/Sidebar/BottomNav/CommandPalette）
│   ├── feedback/         # GlassCard · ErrorBoundary · OfflineIndicator · ConnectionStatus
│   ├── motion/           # FadeIn · LazyWrap · AudioVisualizer · EmotionVisualizer · EmotionRipple
│   ├── theme/            # ColorPicker/Swatch · color-utils · theme-presets（@theme 令牌基座）
│   ├── branding/         # YYC3Logo(Svg) · LanguageSwitcher
│   └── data-display/     # InlineEditableTable · DataFlowDiagram 等跨业务展示
├── tailwind.preset.css   # @theme 基础令牌（各应用经 @source/@import 接入）
└── package.json          # peerDeps: react ^19.2 / react-dom ^19.2 / tailwindcss ^4.2（对齐家族锁定版本）
```

**边界红线**：多 Agent 时钟布局（AgentClockLayout）与业务域组件（admin-kit/music/hotel）**不入** @yyc3/ui——时钟入 `@yyc3/core`，业务域组件独立成包（见 packages 指导文档分层表）。

## 四、启动条件与路径

即 packages 化路线图的 **P3 阶段**（ui 包），前置为 P1（workspace 骨架 + 校验层）与 P2（database/shared 基础包）。完整路线、依赖图与风险（Tailwind 4 workspace 内容扫描、peer deps、Electron 打包）见《YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导》。

## 五、验收对照

- ⏳ 无验收基线（未落地）；P3 完成时验收：十应用 `components/ui/` 与 `modules/shared/` 目录删除、全仓 md5 重复归零、gateway 分叉裁决留档、bundle 体积不劣化（tree-shaking 验证）。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-11-07 | 初版：占位分析（唯一非应用型规划位，落地形态 = packages/ui） | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
