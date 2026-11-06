---
file: YYC3-AI-Family-Agent模块拆分指导.md
title: YYC³ AI Family 多 Agent 模块 · 完整代码组件拆分指导
description: YYC³ AI Family 多 Agent 模块 36 个组件按原子→分子→有机体→页面→路由→服务六层模型的标准化拆分指导，含时钟布局核心抽离与全量文件映射
author: YYC³ Team <admin@0379.email>
version: v2.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, ai-family, agent, clock-layout, component-split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: advanced
---

# YYC³ AI Family 多 Agent 模块 · 完整代码组件拆分指导

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

基于源项目 `src/app/components/ai-family` 全部 **36 个文件**与《YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导》四层架构，按照**原子 → 分子 → 有机体 → 页面 → 路由 → 服务**六层模型完成标准化拆分，实现「核心时钟布局 100% 复用、业务场景配置化扩展」。

## 一、拆分核心原则（对齐全局规范）

### 1.1 单一职责边界

- **核心时钟组件（AgentClockLayout）**：仅负责圆形放射布局、刻度渲染、指针动效、智能体节点交互，**不包含任何业务逻辑与业务数据**；
- **业务功能组件**：仅负责对应业务能力的逻辑与渲染，不关心自身在时钟中的位置与布局；
- **页面装配层**：仅负责组合组件、绑定路由、注入成员配置与数据，不实现内部布局逻辑。

### 1.2 复用层级划分

- **全局复用级**：核心时钟布局、通用动效组件 → 抽离至 `src/core/`，所有项目直接复用；
- **业务域复用级**：AI Family 域内通用组件 → 存放于业务模块 `components/` 下；
- **页面私有级**：特定页面独有的逻辑与 UI → 存放于对应页面目录内。

### 1.3 依赖方向规则

严格单向依赖：`原子组件 ← 分子组件 ← 业务有机体 ← 页面 ← 路由`，禁止下层依赖上层；业务组件只允许**经页面装配注入配置**的方式使用核心布局，禁止反向侵入核心代码。

## 二、现状事实基线（实测源码，2026-11-07）

> 拆分设计必须建立在以下真实事实上；旧版文档中的错误结论已在本版修正。

### 2.1 多 Agent 时钟布局的真实位置

- **主组件：`src/app/components/AIFamilyPage.tsx`（732 行）**，路由 `/ai-family`，是时钟布局本体；
- 内部 `CLOCK_SLOTS`：8 槽位，角度 0°/45°/90°/135°/180°/225°/270°/315°，时间刻度 06:00/07:30/09:00/10:30/12:00/13:30/15:00/16:30；
- `ClockMember` = `UnifiedFamilyMember` + `angle` + `timeLabel`，数据源 `useFamilyMemberSlice()`（Zustand）；
- 动效由 `useClockMinutes()`（`src/app/hooks/useClock.ts`，秒级 `useClock` + 分钟级 `useClockMinutes`）驱动：时针 `h*30 + m*0.5 - 90`、分针 `m*6 - 90`、秒针 `s*6 - 90`；
- 10 秒定时轮换 activeSpeaker；`useContainerSize`（ResizeObserver）自适应：`RING_RADIUS = clamp(usable*0.38, 120, 280)`、`MEMBER_SIZE = 72*scale`、`CENTER_SIZE = 100*scale`；
- **勘误**：`FamilyCluster.tsx` 是 `/ai-family/cluster` 集群视图子页，**不是**时钟布局本体。

### 2.2 8 位成员真实元数据（`src/app/components/ai-family/shared.ts` 的 FAMILY_MEMBERS，Store 回流经 MEMBERS_MAP）

| id | name | shortName | enTitle | color | icon | role | 状态 |
| ------ | ---------- | ------ | ------------- | ---------- | ---------- | ---------- | ------ |
| navigator | 言启·千行 | 千行 | Navigator | #FFD700 | Ear | 系统的「耳朵」与「翻译官」 | online |
| thinker | 语枢·万物 | 万物 | Thinker | #FF69B4 | Brain | 系统的「哲学家」与「分析师」 | online |
| prophet | 预见·先知 | 先知 | Prophet | #00BFFF | Eye | 系统的「预言家」 | online |
| bolero | 千里·伯乐 | 伯乐 | Bolero | #E8E8E8 | Star | 系统的「人才官」与「推荐引擎」 | idle |
| meta-oracle | 元启·天枢 | 天枢 | Meta-Oracle | #00FF88 | Network | YYC3 的「大脑」与「总指挥」 | online |
| sentinel | 智云·守护 | 守护 | Sentinel | #BF00FF | Shield | 系统的「免疫系统」与「首席安全官」 | online |
| master | 格物·宗师 | 宗师 | Master | #C0C0C0 | Scale | 系统的「质量官」与「进化导师」 | online |
| creative | 创想·灵韵 | 灵韵 | Creative | #FF7043 | Lightbulb | 系统的「创意引擎」与「设计助手」 | online |

> 成员 Agent 实现位于 `src/app/lib/agent/agents/`（bolero/creative/master/meta-oracle/navigator/prophet/sentinel/thinker 8 个 `-agent.ts`）+ 编排器 `lib/agent/agent-orchestrator.ts`（Hook：`useAgentOrchestrator`）；导航协同 Hook 为 `hooks/useAIFamilyNav.ts`（八家人统一导航、场景推荐、分析→预测→推荐→创作链式协作）。

### 2.3 AIFamilyRouter 二级路由：18 个子页（实测 lazyMap）

| key | 组件 | 页面 | key | 组件 | 页面 |
| ------ | ---------- | -------- | ------ | ---------- | -------- |
| home | FamilyHome | 家族首页 | activities | FamilyActivityCenter | 活动中心 |
| center | AIFamilyCenterPage | Family 中心 | models | FamilyModelSettings | 模型设置 |
| planning | AIFamilyDesignDoc | 家族规划 | voice | FamilyVoiceSystem | 语音系统 |
| chat | FamilyChat | 交流中心 | data | FamilyDataHub | 数据中心 |
| share | FamilyShare | 分享空间 | comm | FamilyCommCenter | 通讯中心 |
| learn | FamilyLearn | 学习成长 | settings | FamilyUISettings | Family 设置 |
| music | FamilyMusic | 音乐空间 | hotel | FamilyHotel | 智慧酒店 |
| growth | FamilyGrowth | 共同成长 | cluster | FamilyCluster | 集群视图 |
| phone | FamilyPhone | 家人热线 | fun | FamilyEntertainment | 文娱中心 |

### 2.4 酒店映射的真实常量（配置化素材）

- `src/app/lib/hotel-bridge.ts`（137 行）：`FAMILY_TO_HOTEL_ROLE`（家人 ID ↔ 酒店角色双向映射）、`HOTEL_ROLE_LABELS`、`toHotelStaffCard`；
- `src/app/components/HotelDashboard.tsx`（885 行）：内含 `STAFF_FAMILY_MAP`（front-desk→navigator、manager→meta-oracle、security→sentinel 等 8 组）；
- 支撑库：`ai-family-hotel-manager.ts`（1251 行）、`ai-family-hotel.types.ts`、`hotel-knowledge-base.ts`、`hotel-voice-service.ts`。

## 三、目标分层架构总览

### 3.1 全局目录映射（核心抽离 + 业务保留）

```
src/
├── core/                           # 脚手架核心层（100%复用，不可修改）
│   └── layout/
│       └── AgentClockLayout/       # ✅ 抽离的核心时钟布局（源自 AIFamilyPage.tsx）
│           ├── AgentClockLayout.tsx   # 主容器：布局计算、CLOCK_SLOTS、发言轮换、自适应
│           ├── ClockHand.tsx          # 三针动效原子（时针/分针/秒针公式锁定）
│           ├── ClockNode.tsx          # 智能体节点原子（头像/光晕/角标）
│           ├── ClockScale.tsx         # 刻度与网格原子（纯 UI）
│           ├── ClockConnector.tsx     # 中心与节点连线原子
│           ├── useContainerSize.ts    # ResizeObserver 自适应 Hook
│           ├── types.ts               # ClockAgentConfig / AgentClockLayoutProps
│           └── index.ts
│
└── modules/
    └── ai-family/                  # AI Family 业务模块（业务差异化）
        ├── config/
        │   ├── agents.ts           # ★ 8 位成员元数据（上表实测值，业务可改）
        │   ├── menu.ts             # 模块导航菜单（18 子页）
        │   └── hotel-mapping.ts    # 酒店角色映射（迁自 hotel-bridge 常量）
        ├── components/
        │   ├── atoms/ · molecules/ · organisms/
        ├── pages/                  # 18 子页装配层
        ├── hooks/ · services/ · store/（11 个 family-* slice）· types/
        └── router.ts               # 模块路由注册（children 对应 2.3 实测子页）
```

### 3.2 现有 36 文件全量重构映射总表

| 原文件（`components/ai-family/`） | 目标层级 | 处理方式 | 说明 |
| ------------------------------------ | ---------- | ---------- | ------ |
| `AIFamilyPage.tsx`（时钟本体，位于 components 一级目录） | core/layout/AgentClockLayout + modules/pages | **抽离重构** | 布局/动效/交互入核心；页面装配与成员注入留 `pages/FamilyClockPage` |
| `AIFamilyRouter.tsx`（ai-family/ 目录内） | modules/router.ts | 改造 | 二级路由分发器（18 子页 lazyMap/lazyCache/LazyErrorBoundary）改造为模块路由注册（见 5.4） |
| `FamilyCluster.tsx` | modules/pages | 保留为页面 | 集群视图子页（勘误：非时钟布局） |
| `FamilyHome.tsx` | modules/pages | 保留为页面 | 家族首页（内嵌「时钟环视图」入口跳转 /ai-family，入口交互保留） |
| `AIFamilyCenterPage.tsx` | modules/pages | 保留为页面 | Family 中心页 |
| `AIFamilyDesignDoc.tsx` | modules/pages | 保留为页面 | 家族规划页（design doc 组件，planning 子页） |
| `FamilyHotel.tsx` | modules/pages | 保留为页面 | 智慧酒店控制台（依赖 hotel-bridge 映射，见 2.4） |
| `FamilyLearn.tsx` | modules/pages | 保留为页面 | 学习成长页 |
| `FamilyEntertainment.tsx` | modules/pages | 保留为页面 | 文娱中心页 |
| `FamilyActivityCenter.tsx` | modules/pages | 保留为页面 | 活动中心页 |
| `FamilyCommCenter.tsx` | modules/pages | 保留为页面 | 通讯中心页 |
| `FamilyDataHub.tsx` | modules/pages | 保留为页面 | 数据中心页 |
| `FamilyGrowth.tsx` | modules/pages | 保留为页面 | 共同成长页 |
| `FamilyShare.tsx` | modules/pages | 保留为页面 | 分享空间页 |
| `FamilyPhone.tsx` | modules/pages | 保留为页面 | 家人热线页 |
| `FamilyChat.tsx` | modules/components/organisms | 保留改造 | 家族对话组件 |
| `FamilyModelSettings.tsx` | modules/components/organisms | 保留改造 | 模型设置面板（models 子页） |
| `FamilyVoiceSystem.tsx` | modules/components/organisms | 保留改造 | 语音系统组件（配合 whisper-worker 本地识别） |
| `FamilyMusic.tsx` | modules/components/organisms | 保留改造 | 音乐空间组件（music 应用同源，注意与 yyc3-music 的复制收敛） |
| `CreationStudio.tsx` | modules/components/organisms | 保留改造 | 创作工作室 |
| `FamilyUISettings.tsx` | modules/components/organisms | 保留改造 | Family 设置面板（settings 子页） |
| `AgentSkills.ts` | modules/components/molecules | 保留改造 | 智能体技能渲染（ts 模块） |
| `LyricsGeneratorPanel.tsx` | modules/components/molecules | 保留 | 歌词生成面板 |
| `VinylPhotoPlayer.tsx` | modules/components/molecules | 保留 | 黑胶播放器（music 域复用件） |
| `CoverFlow.tsx` | modules/components/molecules | 保留 | 封面流组件（音乐空间，旧版映射表遗漏项） |
| `VoiceMusicControlPanel.tsx` | modules/components/molecules | 保留 | 语音点歌控制面板（旧版映射表遗漏项） |
| `FamilyPageHeader.tsx` | modules/components/molecules | 保留 | 统一页面头部 |
| `AchievementPanel.tsx` | modules/components/molecules | 保留 | 成就面板 |
| `FamilyAnnouncer.tsx` | modules/components/molecules | 保留 | 播报组件 |
| `AudioVisualizer.tsx` | core/components/motion | **抽离复用** | 音频可视化通用组件 |
| `EmotionVisualizer.tsx` | core/components/motion | **抽离复用** | 情感可视化通用组件 |
| `EmotionRipple.tsx` | core/components/motion | **抽离复用** | 情感波纹动效组件 |
| `ThemeSwitcher.tsx` | core/components/theme | **抽离复用** | 主题切换通用组件 |
| `FadeIn.tsx` | core/layout/PageChrome | **抽离复用** | 渐入动效通用组件 |
| `LazyWrap.tsx` | core/layout/PageChrome | **抽离复用** | 懒加载包裹通用组件 |
| `shared.ts` | modules/utils + config/agents.ts | **拆分** | `FAMILY_MEMBERS`/成员元数据 → `config/agents.ts`；`MEMBERS_MAP`/getMember 等工具 → `utils/`；Store 回流逻辑改由页面装配注入 |
| `ai-family-local.tsx` | modules/hooks | 改造 | 本地数据逻辑收敛为 Hook |

> 36 个目录文件全部覆盖（含路由分发器 `AIFamilyRouter.tsx`）；另需注意时钟本体 `AIFamilyPage.tsx` 位于 `components/` 一级目录（不在 ai-family 子目录内），共 **37 个相关文件**参与本次拆分。

## 四、核心层：AgentClockLayout 标准组件设计

### 4.1 组件定位

全局脚手架级核心组件，**视觉结构与交互逻辑 100% 不可变更**，所有多 Agent 场景通过配置驱动复用。

### 4.2 不可变更项（强制复用，对照源码逐条验收）

1. 圆形放射状时钟布局结构、三层同心圆刻度、光晕视觉细节；
2. 8 个节点固定方位（0°–315° 每 45°）与时间刻度标签（06:00–16:30）；
3. 三针动效公式（时针 `h*30+m*0.5-90`、分针 `m*6-90`、秒针 `s*6-90`）与中心实时时间显示；
4. 节点 hover 态、激活态（activeSpeaker）、详情 Modal 交互逻辑；
5. 10 秒发言轮换节奏；`RING_RADIUS/MEMBER_SIZE/CENTER_SIZE` 自适应缩放规则（桌面/平板/移动端）。

### 4.3 可配置项（配置驱动，零代码修改）

```typescript
// core/layout/AgentClockLayout/types.ts
export interface ClockAgentConfig {
  id: string;                    // 成员 ID（navigator/thinker/prophet/bolero/meta-oracle/sentinel/master/creative）
  name: string;                  // 名称（如 言启·千行）
  shortName?: string;            // 短名（如 千行）
  enTitle?: string;              // 英文头衔（如 Navigator）
  icon: React.ReactNode;         // 节点图标
  color: string;                 // 主题色（节点光晕、连线）
  angle: number;                 // 时钟角度 0-360（CLOCK_SLOTS 缺省对齐 45° 步进）
  timeLabel?: string;            // 时间刻度标签（06:00 等）
  role?: string;                 // 角色描述（hover 展示）
  status?: 'online' | 'idle';    // 在线状态
  badge?: React.ReactNode;       // 角标
  disabled?: boolean;
}

export interface AgentClockLayoutProps {
  agents: ClockAgentConfig[];            // 成员配置（页面经 config/agents.ts 注入）
  activeAgentId?: string;
  showClockHand?: boolean;               // 是否显示指针（默认 true）
  centerContent?: React.ReactNode;       // 中心自定义内容
  onAgentClick?: (agent: ClockAgentConfig) => void;
  className?: string;
}
```

> 与源码 `ClockMember` 的关系：`ClockAgentConfig` 是 `UnifiedFamilyMember` 的**视图投影**（+angle/timeLabel），成员状态数据仍由业务层经 Zustand slice 提供，核心组件不直接 import store——这保证核心可移植。

### 4.4 内部子组件拆分（原子级）

见 3.1 目录树：`AgentClockLayout.tsx`（容器与状态）+ `ClockScale/ClockHand/ClockNode/ClockConnector`（纯 UI 原子）+ `useContainerSize`（自适应 Hook）+ `types.ts`。

## 五、业务层：AI Family 模块分层拆分

### 5.1 配置层（Config）

```
// modules/ai-family/config/agents.ts（节选，完整值见 2.2 实测表）
import { Ear, Brain, Eye, Star, Network, Shield, Scale, Lightbulb } from 'lucide-react';
import type { ClockAgentConfig } from '@/core/layout/AgentClockLayout';

export const AI_FAMILY_AGENTS: ClockAgentConfig[] = [
  { id: 'navigator', name: '言启·千行', shortName: '千行', enTitle: 'Navigator',
    icon: <Ear />, color: '#FFD700', role: '系统的「耳朵」与「翻译官」', status: 'online' },
  { id: 'thinker', name: '语枢·万物', shortName: '万物', enTitle: 'Thinker',
    icon: <Brain />, color: '#FF69B4', role: '系统的「哲学家」与「分析师」', status: 'online' },
  // … prophet / bolero / meta-oracle / sentinel / master / creative（与 2.2 一致）
];
```

### 5.2 组件层（Components）

- **原子（atoms）**：成员头像、技能标签、状态徽章、业务图标与装饰元素；
- **分子（molecules）**：AgentSkills、FamilyPageHeader、AchievementPanel、FamilyAnnouncer、LyricsGeneratorPanel、VinylPhotoPlayer、CoverFlow、VoiceMusicControlPanel；
- **有机体（organisms）**：FamilyChat、FamilyModelSettings、FamilyVoiceSystem、FamilyMusic、CreationStudio、FamilyUISettings。

### 5.3 页面层（Pages）

18 个子页（对应 2.3 实测路由）迁移至 `pages/`，全部改为装配模式。时钟主视图装配示例：

```tsx
// pages/FamilyClockPage.tsx（由 AIFamilyPage.tsx 装配逻辑改写）
import { AgentClockLayout } from '@/core/layout/AgentClockLayout';
import { AI_FAMILY_AGENTS } from '../config/agents';
import { useFamilyMemberSlice } from '../store';
import { useClockMinutes } from '@/core/hooks/useClock';
import { useAIFamilyNav } from '../hooks/useAIFamilyNav';

export function FamilyClockPage() {
  const members = useFamilyMemberSlice();          // 成员状态（在线/情绪/发言）
  const { openMember } = useAIFamilyNav();         // 真实导航协同 Hook
  return (
    <AgentClockLayout
      agents={AI_FAMILY_AGENTS.map(a => ({ ...a, ...members[a.id] }))}
      onAgentClick={openMember}
    />
  );
}
```

### 5.4 路由层（Router）

沿用 `AIFamilyRouter` 的实测 18 子页映射，改造为模块化注册：

```typescript
// modules/ai-family/router.ts
import { lazy } from 'react';
import type { RouteConfig } from '@/core/router/types';

export const aiFamilyRoutes: RouteConfig = {
  path: '/ai-family',
  name: 'ai-family',
  meta: { title: 'AI Family', icon: 'Users' },
  children: [
    { path: '',      name: 'home',       component: lazy(() => import('./pages/FamilyHomePage')) },
    { path: 'center',    name: 'center',    component: lazy(() => import('./pages/FamilyCenterPage')) },
    { path: 'planning',  name: 'planning',  component: lazy(() => import('./pages/FamilyPlanningPage')) },
    { path: 'hotel',     name: 'hotel',     component: lazy(() => import('./pages/FamilyHotelPage')) },
    { path: 'cluster',   name: 'cluster',   component: lazy(() => import('./pages/FamilyClusterPage')) },
    // … chat/share/learn/music/growth/phone/fun/activities/models/voice/data/comm/settings
  ],
};
```

> 关键约定：`/ai-family/:subpage` 二级分发的 key 集合以 2.3 表为准；子页懒加载保持 `lazyCache` 缓存与 `LazyErrorBoundary` 降级行为（源实现已有，迁移不回退）。

### 5.5 状态与服务层

- **hooks/**：useAgentOrchestrator（编排调度）、useAIFamilyNav（导航协同）、useFamilyChat、useMusicPlayer/useEmotionMusic（音乐）、useAudioEngine（音频引擎）；
- **services/**：对接 core AI 能力（MCP/推理基座），封装 Family 域业务（family-ai-service、family-data-accessor、ai-family-memory/sync/telemetry）；
- **store/**：11 个 `family-*` slice（activities/calllog/chat/medals/member/memories/message/milestones/moments/news/posts/settings/skills，源码实测以 `store/slices/family-*` 为准）收敛进模块 store 目录；
- **types/**：family-member、family-message 领域类型；`UnifiedFamilyMember` 若被酒店域复用，上浮 `core/types` 后由两模块共享。

## 六、与全局脚手架的集成规范

### 6.1 核心复用边界

- ✅ 直接复用：AgentClockLayout、ui 原子组件、路由体系、状态工厂、错误处理、构建配置；
- ❌ 禁止修改：`core/` 下任何代码；
- ✅ 允许扩展：模块内新增组件、配置、页面、服务、Hook。

### 6.2 导航菜单注册

在 `src/app/config/menu.ts` 引入 AI Family 菜单配置，自动生成侧边栏与底部导航；菜单项与 18 子页一一对应。

### 6.3 智能体业务映射（酒店示例，真实常量迁移）

```typescript
// modules/ai-family/config/hotel-mapping.ts（值迁自 lib/hotel-bridge.ts 的 FAMILY_TO_HOTEL_ROLE）
export const HOTEL_AGENT_MAPPING = {
  'front-desk': 'navigator',   // 前台接待 → 言启·千行
  manager: 'meta-oracle',      // 酒店经理 → 元启·天枢
  security: 'sentinel',        // 安保 → 智云·守护
  // … 其余 5 组以 hotel-bridge.ts 实测值为准
} as const;
```

映射只改配置文件，不改核心时钟组件；酒店页面经 `toHotelStaffCard` 转换为员工卡片视图（与 HotelDashboard/FamilyHotel 现状交互一致）。

## 七、重构实施四步流程

1. **核心组件抽离**：从 `AIFamilyPage.tsx` 剥离布局/动效/刻度/节点为 AgentClockLayout 五件套 + Hook；通用动效（AudioVisualizer/EmotionVisualizer/EmotionRipple）与 ThemeSwitcher/FadeIn/LazyWrap 迁至 core；补单测（含三针公式、槽位映射、轮换节奏的快照与行为测试）；
2. **业务组件分层**：36 文件按 3.2 映射归位 atoms/molecules/organisms/pages；`shared.ts` 拆分为 config/agents.ts（元数据）+ utils（工具）；提取公共类型到 `types/`；
3. **页面与路由改造**：18 子页迁移 pages/ 并改为装配模式；AIFamilyRouter 改模块化注册，保持 lazyCache 与错误降级；
4. **配置收敛与验证**：成员/菜单/酒店映射全部收敛 config/；与源版逐页对照回归（截图比对 74 张导航截图中的 AI-FAmily 22 张，含时钟主视图 AI-FAmily.png）；输出「新项目仅需修改 config/agents.ts」的复用说明。

## 八、质量检查清单

- ✅ 单一职责：核心时钟组件无业务逻辑；业务组件无布局逻辑；
- ✅ 复用性：AgentClockLayout + 通用动效已入 core，跨项目可复用；
- ✅ 依赖方向：严格单向，无循环/反向依赖（dependency-cruiser 校验零违规）；
- ✅ 配置驱动：成员元数据、菜单、酒店映射全部配置化，核心代码零修改；
- ✅ 视觉保真：CLOCK_SLOTS、三针公式、10 秒轮换、自适应缩放与源版逐项一致；
- ✅ 类型安全：全链路 TypeScript，无 any；
- ✅ 测试覆盖：核心组件单测 ≥ 90%（含时钟动效公式测试）；
- ✅ 文档完整：组件 API、复用指南、配置说明齐备。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.0.1 | 2026-11-07 | 自查整改：3.2 映射表补入 AIFamilyRouter.tsx 行（36 文件全量覆盖成立）· 第七节截图数校准（全景 74 张 / AI-FAmily 22 张，实测） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 重大勘误：时钟布局本体修正为 AIFamilyPage.tsx（旧版误标 FamilyCluster.tsx）· 36 文件映射补全（CoverFlow/VoiceMusicControlPanel/AIFamilyDesignDoc）· 子页修正为实测 18 个 · 补入 8 成员实测元数据与酒店映射真实常量 · Hook 引用改为真实 useAIFamilyNav | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版拆分指导 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
