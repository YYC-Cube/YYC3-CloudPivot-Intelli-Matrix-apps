---
file: YYC3-Monitor-Readme.md
title: YYC³ Monitor 深度技术分析拆分架构 Readme
description: YYC³ Monitor 监控中心应用 — 数据监控/巡查/告警规则/一键跟进/协同管理的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, monitor, alerting, patrol, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Monitor 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-monitor` 承接源项目「监控中心」一级导航全域：数据监控（首页）、巡查管理（巡查模式/调度/历史/报告）、告警规则、一键跟进闭环、协同管理、连接监控、Prometheus。是「监控 → 告警 → 跟进」运维监控闭环的权威实现。

> ✅ 命名已纠偏：package.json name 原沿用单体名 `yyc3-cloudpivot-intelli-matrix`，已于 2026-11-07 对齐为 `yyc3-monitor`（总纲阶段 0 纠偏闭环）。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | name `yyc3-monitor`（2026-11-07 纠偏，原沿用单体名）· dev **3221** / 生产 **3621** |
| 规模 | src 510 文件（172 tsx + 338 ts） |
| 路由 | `/` · patrol · alerts · follow-up · follow-up-manager · ai · sdk-chat · connection-monitor · prometheus + settings/users/rbac/theme/performance |
| 独有库 | `lib/prometheus-adapter.ts` · `lib/alerting-manager.ts` |

## 三、目录结构（实测）

```
yyc3-monitor/src/app/modules/
├── monitor/     # ★ 24 文件：Dashboard · DataMonitoring ·
│               #   Patrol{Dashboard,History,Report,Scheduler} ·
│               #   AlertBanner · AlertRulesPanel · CreateRuleModal ·
│               #   FollowUp{Card,Drawer,EditDialog,Manager,Panel} ·
│               #   NodeDetailModal · PatternAnalyzer · ActionRecommender ·
│               #   AISuggestionPanel · SDKChatPanel · PrometheusPage · QuickActionGroup
├── ops/         # ConnectionMonitorPanel · OperationChain（跨界支撑）
├── admin/       # 瘦身版支撑页
└── shared/
```

## 四、核心资产

- **巡查调度体系**（Patrol 四件套 + usePatrol）：定时巡查、历史回溯、报告生成——监控主动性的核心；
- **告警规则引擎**（AlertRulesPanel/CreateRuleModal + alerting-manager + useAlertRules）：规则 CRUD 与触发判定；
- **一键跟进闭环**（FollowUp 五件套 + follow-up slice + useServiceLoop）：告警到处置的工单化闭环，与 ops 的服务闭环（ServiceLoopPanel）衔接；
- **Prometheus 适配**（prometheus-adapter + PrometheusPage）：指标拉取与展示，与 gateway 的监控页同源模式。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| 监控与巡查组件 | `components/`：DataMonitoring、Dashboard、PatrolDashboard/History/Report/Scheduler、AlertBanner、AlertRulesPanel、CreateRuleModal、FollowUpCard/Drawer/EditDialog/Manager/Panel、NodeDetailModal、DataFlowDiagram、LogViewer、QuickActionGrid |
| Hooks | `usePatrol.ts`、`useAlertRules.ts`、`useSecurityMonitor.ts`（安全监控页另见 admin） |
| 状态 | `store/slices/`：metrics、log、node、follow-up |
| 库 | `lib/alerting-manager.ts`、`lib/performance-monitor.ts`、`websocket-manager.ts`（实时数据） |

## 六、依赖关系与拆分要点

- **依赖核心**：图表组件（recharts）、useWebSocketData（实时推送）、data-bus、ui 原子；
- **与 ops**：告警跟进（本应用）→ 服务闭环处置（yyc3-ops `ServiceLoopPanel/OperationChain`）——两应用共享 service-loop/followup 类型（`types/followup-types.ts`、`service-loop-types.ts`），须上浮核心类型包，禁止两处维护；
- **与 gateway**：PrometheusPage 同源组件，指标模型共享。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 监控闭环 24 文件自洽（巡查/告警/跟进全链路） |
| 2 | 包名纠偏 | ✅ name 已改 `yyc3-monitor`（2026-11-07，commit d75b375；测试 199/3714 全绿） |
| 3 | 跨域类型共享 | ⏳ followup/service-loop 类型与 ops 双头维护，待上浮 |
| 4 | admin/shared 副本 | ⏳ 待 workspace 收敛 |

## 八、验收对照

- ✅ 功能回归：对照导航截图「一级导航-监控中心」5 张（数据监控/巡查模式/告警规则/一键跟进/协同管理）逐页一致；
- ✅ 七应用阶段终审验收通过（审核报告 yyc3-monitor 篇，2026-10-06）；
- ⏳ 实时推送性能（WebSocket 高频指标）随阶段 5 复测。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.1.0 | 2026-11-07 | 包名纠偏闭环同步（原沿用单体名 → yyc3-monitor，d75b375） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：监控闭环资产分析、包名勘误、跨域类型共享问题 | YYC³ Team |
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
