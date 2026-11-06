---
file: YYC3-Communication-Readme.md
title: YYC³ Communication 规划位深度分析 Readme
description: YYC³ Communication（通讯基站独立应用）规划位 — CommStationPanel 去向、启动条件与四规划位中最低启动成本分析（apps/ 未落地）
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-11-07
updated: 2026-11-07
status: planned
tags: [yyc3, communication, comm-station, planning, architecture, split]
category: architecture
language: zh-CN
audience: architects,developers
complexity: intermediate
---

# YYC³ Communication 规划位深度分析 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、规划位声明

`yyc3-communication` 是《拆分APPS》14 位清单中的**第 9 位，规划未落地**：`apps/` 无对应目录。目标业务为源项目「通讯基站」一级导航：连接配置、通信管理。

## 二、现状去向：唯一组件双份复制散存

源项目通讯基站的全部实现是**一个自包含组件**：

- `src/app/components/CommStationPanel.tsx`（**249 行**）：5g / 4g / wifi / mesh 四类基站的增删改查 + 信号强度/延迟监控 + 状态徽章；
- 持久化仅依赖 `usePersistedList`（通用 Hook，应随 core 上浮）与 `GlassCard`（通用反馈组件）——业务自包含度全源项目最高；
- 当前以**逐字节复制**形式存在于两个应用：`apps/yyc3-music/src/app/modules/business/` 与 `apps/yyc3-digital-human/src/app/modules/business/`（复制粘贴污染实证，见两应用 Readme 遗留问题清单）。

## 三、目标定位与目标结构

```
apps/yyc3-communication/          # dev 32?? / 生产 36??（启动时按端口表顺延登记）
└── src/app/modules/communication/
    ├── config/constants.ts       # 基站类型/信号阈值/轮询间隔
    ├── components/organisms/CommStationPanel   # 回抽自源组件（终结双份复制）
    ├── components/molecules/     # StationCard · SignalBadge · LatencyChart
    ├── pages/                    # 连接配置页 · 通信管理页
    └── types/                    # 基站/信号/延迟类型
```

路由建议：`/`（连接配置）、`/stations`（通信管理）、`/signal`（信号监控）。

## 四、启动条件与回抽清单

四规划位中**启动成本最低**，建议作为 workspace 化后「模板 + 薄业务」新应用创建路径的首个试点（与 comic-drama 范本同类）：

1. 从 music/digital-human 的 `modules/business/` 回抽 `CommStationPanel.tsx` → 本应用模块（两处副本同时删除）；
2. `usePersistedList`、`GlassCard` 经 `@yyc3/core` / `@yyc3/ui` 引入；
3. 与 yyc3-monitor 的 ConnectionMonitorPanel/ConnectionStatus 共享连接状态模型（network-types 上浮）；
4. 按脚手架八步流程创建（见《脚手架模板复用方案》7.2），端口向《拆分APPS》端口表登记。

## 五、与 packages 的关系

通讯基站的组件与类型若近期不独立成应用，正确过渡形态是 `@yyc3/business-comm` 业务域包（music/digital-human 改为包引用）；独立成应用后该包归并为应用私有模块。两条路径都比维持双份复制可接受。

## 六、验收对照

- ⏳ 无验收基线（未落地）；启动后按总纲阶段 5 标准 + 导航截图「一级导航-通讯基站」2 张（通讯基站/前版本-通讯基站）对照回归。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-11-07 | 初版：占位分析（组件溯源、目标结构、试点建议） | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
