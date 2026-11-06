---
file: YYC3-Digital-Human-Readme.md
title: YYC³ Digital-Human 深度技术分析拆分架构 Readme
description: YYC³ Digital-Human MiniMax-H3 数字人工作台 — 生成管线/口型同步/批量生产的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, digital-human, minimax, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Digital-Human 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-digital-human`（MiniMax-H3 数字人工作台）是「三新应用」之二，承接**数字人生成管线**：生产流水线、提示词工坊、评审工作室、引擎健康、口型同步看板、批量管理、种子库、交付物金库八页。属「AI智能」域拆分三应用中的**生成侧**。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-digital-human` · dev **3228** / 生产 **3628**（成对 plist `com.yyc3.app.digital-human(.server)`） |
| 规模 | src 432 文件（208 tsx + 224 ts）· 组件文件 89 |
| 路由 | `/` · batches · scores · review · seeds · prompts · engine · deliverables + settings/users/theme/storage/rbac |
| 冗余度 | **全仓模块最杂**（8 个模块共存），真实业务 `modules/digitalhuman` 仅 591 行 |

## 三、目录结构（实测）

```
yyc3-digital-human/src/app/modules/
├── digitalhuman/   # ★ 真实业务（591 行 8 页面：ProductionLine 224 行最大 ·
│                  #   PromptWorkshop · ReviewStudio · EngineHealth · LipSyncBoard ·
│                  #   BatchExplorer · SeedVault · DeliverableVault）
├── business/       # ⚠ 复制副本：HotelDashboard(885行) + CommStationPanel(249行)（与 yyc3-music 逐字节相同）
├── ops/            # ⚠ 完整运维 19 组件副本
├── ai/ · admin/ · dev/ · shared/   # ⚠ 模板/域副本（待收敛）
├── ai-family/     # ✅ 已精简为 21 文件活闭包（store slices/shared/data-accessor/types，
│                  #   2026-11-07 删除 43 文件死子簇 db6b7ba，其余 43 文件为无引用模板残留）
└── lib/manifest-bridge.ts   # ★ 独有
```

## 四、核心资产

- **数字人生产线**（ProductionLine）：生成任务流水线编排（对应 MiniMax-H3 引擎）；
- **质量评审闭环**：ReviewStudio + scores 评分 + LipSyncBoard 口型质量看板——「生成→评审→返工」质量环；
- **资产管理**：SeedVault 种子库 + BatchExplorer 批量管理 + DeliverableVault 交付物（与 comic-drama 交付物模式同构，可抽公共组件）；
- **manifest-bridge**：清单桥接（与 yyc3-music 的 subsonic-library 同为 deploy 侧数据桥）。

## 五、源项目文件映射

| 本应用内容 | 来源 |
| ------------ | ------ |
| 数字人 8 页 | 新业务（2026-10-07 构建，参照《YYC3-远程三仓-独立应用构建建议文档》第 9 应用位设计，复用 music 应用模板） |
| business 副本 | 源项目 `HotelDashboard.tsx` + `CommStationPanel.tsx` 的逐字节复制（复制粘贴污染证据：连 music 的 `subsonic-library.mjs` 230 行也被一并带入 deploy/） |
| AI 能力 | 源项目 `ModelProviderPanel/AIDiagnostics/SDKChatPanel` 等 ai 模块副本 |

## 六、依赖关系与拆分要点

- **依赖核心**：ui 原子、AppShell、ai 服务层（推理/MCP）、音视频组件（motion/AudioVisualizer 类）；
- **与 music**：`modules/business` 为两应用间逐字节复制的反面教材——按《拆分APPS》规划，HotelDashboard/CommStationPanel 的归属是：酒店组件随 ai-family/未来酒店应用、通讯组件待 yyc3-communication 落地；本应用应**剥离 business 副本**；
- **与 gateway**：生成任务经网关调度（provider-registry/canary），本应用消费。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 数字人管线 8 页自洽可运行 |
| 2 | business 副本剥离 | ⏳ HotelDashboard + CommStationPanel + subsonic-library.mjs 均为 music 残留，待移除（总纲阶段 4 收敛清单） |
| 3 | 8 模块冗余 | 🟡 ai-family 已按活闭包精简（21 文件，db6b7ba）；ops/admin/dev/shared 副本仍待收敛 |
| 4 | plist 规范 | ✅ 成对独立 plist 符合规范（但内嵌路径含旧机器路径待参数化） |

## 八、验收对照

- ✅ 功能回归：对照《三新应用面板风格审核报告》与验收报告（2026-10-07）闭环；
- ⏳ 口型同步质量、批量生产吞吐随引擎接入深化后按验收体系复测。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | ---- | ---- |
| v2.1.0 | 2026-11-07 | ai-family 活闭包精简同步（db6b7ba：删 43 文件死子簇，保留 store/shared/data-accessor/types 21 文件） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：生成管线资产分析、business 副本污染定位与收敛方案 | YYC³ Team |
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
