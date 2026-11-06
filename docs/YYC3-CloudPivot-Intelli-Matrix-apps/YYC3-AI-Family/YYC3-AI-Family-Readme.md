---
file: YYC3-AI-Family-Readme.md
title: YYC³ AI Family 深度技术分析拆分架构 Readme
description: YYC³ AI Family 应用 — 8 角色时钟环家族体系的深度技术分析、源码映射、拆分架构与复用指南
author: YYC³ Team <admin@0379.email>
version: v2.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, ai-family, clock-layout, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: advanced
---

# YYC³ AI Family 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-ai-family` 是十应用家族的**第 1 号应用**，承接单体源项目「AI Family」一级导航全域：8 角色 Agent 家族体系（多 Agent 时钟环为核心视觉资产）、音乐空间、文娱中心、成长轨迹、通讯中心、语音系统等 18 个子页，并**内嵌智慧酒店控制台**（FamilyHotel 子页）。它是时钟布局核心组件（AgentClockLayout）的**首发载体与权威参照**。

- **业务映射**：源项目 AI Family 全域 + 智慧酒店（角色映射控制台入口 B）
- **配套文档**：《YYC3-AI-Family-Agent模块拆分指导》（36 文件全映射）· 《YYC3-AI-Family-Agent时钟布局项目脚手架模板-工程化复用方案》· 总纲《YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导》

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-ai-family` · dev **3220** / 生产 **3620**（launchd `com.yyc3.dashboard` 模板 plist，待统一为 `com.yyc3.app.ai-family.server`） |
| 技术栈 | 与家族一致：React ^19.2.5 · TS ^5.9.3 · Vite ^8.0.9 · Tailwind 4 · Zustand 5 · react-router 7（HashRouter）· Electron 41 · Vitest 4 |
| 独有依赖 | **@huggingface/transformers**（84 个依赖，家族中与 yyc3-comic-drama 仅有的两个）+ `src/workers/whisper-worker.ts` 本地 Whisper 语音识别 |
| 规模 | src 515 文件（200 tsx + 315 ts）· 组件文件 88 · `modules/ai-family` 单模块 **16,381 行**（全仓最大单业务模块） |
| 路由 | `/` · `/ai-family` · `/ai-family/:subpage`（18 子页分发）+ settings/users/theme/storage/data-editor/rbac 支撑页 |

## 三、目录结构（apps/yyc3-ai-family 实测）

```
yyc3-ai-family/
├── package.json · pnpm-lock.yaml · vite.config.ts（port 3220）· electron/ · deploy/
├── cli/、scripts/、public/
└── src/
    ├── main.tsx · app/App.tsx · app/routes.tsx
    ├── app/modules/ai-family/     # ★ 核心业务（自带 components/hooks/lib/store/types/routes 完整子结构）
    │   ├── AIFamilyPage 时钟环体系（源版迁入）
    │   ├── FamilyChat · FamilyMusic · FamilyHotel · FamilyLearn · FamilyPhone
    │   ├── FamilyCommCenter · FamilyEntertainment · FamilyGrowth · FamilyHome
    │   ├── CreationStudio · VinylPhotoPlayer · EmotionVisualizer · CoverFlow
    │   ├── FamilyAutomationPanel · FamilyVoiceSystem · voice-engine · family-memory-engine …（约 40 组件）
    │   └── workers/whisper-worker.ts（本地语音识别）
    ├── app/modules/{admin,dev,shared}/   # 家族模板副本（22 组件 admin 全家桶 + dev + shared）
    ├── database/ · shared/ · styles/ · workers/
    └── __tests__/
```

## 四、核心资产：多 Agent 时钟布局

本应用是时钟布局的权威实现（总纲 1.3 与模块拆分指导第二节的全部实测值以本应用源码为基准）：

- **结构**：8 槽位环形时钟（0°–315° 每 45°，刻度 06:00–16:30）；`ClockMember` = `UnifiedFamilyMember` + angle + timeLabel；`useClockMinutes` 驱动三针动效；10 秒轮换 activeSpeaker；ResizeObserver 自适应（RING_RADIUS 120–280）；
- **8 角色体系**（shared.ts 实测）：navigator·言启·千行（#FFD700）｜thinker·语枢·万物（#FF69B4）｜prophet·预见·先知（#00BFFF）｜bolero·千里·伯乐（#E8E8E8，idle）｜meta-oracle·元启·天枢（#00FF88）｜sentinel·智云·守护（#BF00FF）｜master·格物·宗师（#C0C0C0）｜creative·创想·灵韵（#FF7043）；
- **18 子页路由**：home/center/planning/chat/share/learn/music/growth/phone/fun/activities/models/voice/data/comm/settings/hotel/cluster；
- **支撑能力**：Agent 编排（lib/agent + agent-orchestrator）、MCP、yyc3-core/ai-family 域库、family-memory-engine 家族记忆、voice-engine 语音管线、11 个 family-* Zustand slice、@huggingface/transformers 本地 Whisper。

## 五、源项目文件映射（拆分溯源）

| 本应用内容 | 源项目位置（YYC3-CloudPivot-Intelli-Matrix） |
| ------------ | ---------------------------------------------- |
| 时钟环 + 18 子页 | `src/app/components/AIFamilyPage.tsx` + `src/app/components/ai-family/`（36 文件）+ `AIFamilyRouter.tsx` |
| 8 成员 Agent | `src/app/lib/agent/agents/`（8 个 -agent.ts）+ `agent-orchestrator.ts` + `hooks/useAgentOrchestrator.ts` + `hooks/useAIFamilyNav.ts` |
| Family 域库 | `src/app/lib/ai-family-{intelligence,memory,sync,telemetry,types}.ts`、`family-ai-service.ts`、`family-data-accessor.ts`、`family-db-bridge.ts`、`AchievementSystem.ts`、`local-knowledge-base.ts` |
| 状态 | `src/app/store/slices/family-*`（11 个 slice）+ `types/family-member.ts`、`family-message.ts` |
| 语音 | `hooks/useAudioEngine.ts`、`lib/VoiceProfileManager.ts`、`MultimodalEmotionEngine.ts` + whisper worker |
| 智慧酒店（内嵌） | `HotelDashboard.tsx` / `FamilyHotel.tsx` / `lib/hotel-bridge.ts` / `ai-family-hotel-manager.ts` / `hotel-knowledge-base.ts` / `hotel-voice-service.ts` |
| 音乐（同源） | `FamilyMusic.tsx`、`VinylPhotoPlayer.tsx` 等——与 yyc3-music 应用为**复制同源**，收敛策略见第七节 |

## 六、依赖关系

- **依赖核心**：ui/ 原子组件、AppShell（Layout/TopBar/Sidebar/BottomNav/CommandPalette）、useClock/useI18n/usePersistedState、storageManager、env-config、data-bus、MCP 基座——拆分后统一来自 `@yyc3/core`；
- **被依赖**：本应用是「复用 ai-family 八家人人格同源」的应用（yyc3-comic-drama）的人格参照源；
- **与酒店域**：FamilyHotel 在本应用内，酒店映射常量（hotel-bridge）随本应用维护；独立酒店应用尚未规划落地；
- **与音乐域**：yyc3-music 承接音乐子域独立运营，本应用保留完整 FamilyMusic 以维持家族首页体验——两边必须以「同一核心组件 + 各自配置」收敛，禁止继续双向复制。

## 七、拆分状态与遗留问题（2026-11-07 审核结论）

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 完整应用：AI Family 全域可独立运行，子页 18 个全部可达 |
| 2 | 时钟布局核心化 | ⏳ 待办：从 AIFamilyPage 抽离 AgentClockLayout 至 `@yyc3/core`，本应用改为 config/agents.ts 装配（《模块拆分指导》四步流程） |
| 3 | 模板副本冗余 | ⏳ 携带完整 modules/admin + dev + shared 副本；workspace 化后替换为 `@yyc3/*` 包引用 |
| 4 | 与 yyc3-music 复制同源 | ⏳ FamilyMusic/VinylPhotoPlayer/CoverFlow 等音乐组件双处维护；收敛归属：核心组件入 `@yyc3/ui` 或 music 域包，本应用按需引入 |
| 5 | plist 规范 | ⏳ deploy 沿用 `com.yyc3.dashboard` 模板名，待统一为 `com.yyc3.app.ai-family(.server).plist` |
| 6 | 视觉品牌 | ✅ UI 品牌按家族口径 YanYuCloud；文档/代码命名按 YYC³/YYC3 口径 |

## 八、验收对照

- ✅ 功能回归：18 子页与源项目逐页一致（对照导航截图「一级导航-AI-FAmily」22 张：AI-FAmily 时钟主视图/家族首页/Family中心/Family设置/模型设置/数据中心/语音系统/学习成长/共同成长/活动中心/家族规划/交流中心/通讯中心/文娱中心/家人热线/分享空间/通信基站/音乐空间 5 张）；
- ✅ 交互保真：时钟环视觉与动效、成员详情 Modal、语音系统（本地 Whisper）、音乐播放全量保留；
- ⏳ 性能基准：主包 ≤ 275KB、首屏 ≤ 1s 待 workspace 化后复测（当前含 transformers 依赖，需确认仅 worker 分包加载）。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.0.1 | 2026-11-07 | 自查整改：第八节截图数与清单校准为 22 张（补 AI-FAmily 时钟主视图，实测） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 由文件清单升级为完整 Readme：补充应用定位、工程事实、时钟核心资产实测、源码映射、依赖关系与遗留问题清单 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版：ai-family 代码结构清单 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
