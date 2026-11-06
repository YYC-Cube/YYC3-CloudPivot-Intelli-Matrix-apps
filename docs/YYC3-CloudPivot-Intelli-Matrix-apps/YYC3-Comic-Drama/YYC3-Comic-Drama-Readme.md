---
file: YYC3-Comic-Drama-Readme.md
title: YYC³ Comic-Drama 深度技术分析拆分架构 Readme
description: YYC³ Comic-Drama 言启象限漫剧工场 — 六阶段内容生产管线的薄骨架应用分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, comic-drama, pipeline, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Comic-Drama 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-comic-drama`（言启象限漫剧工场）是「三新应用」之一（2026-10-07 与 gateway、digital-human 同批构建），定位**漫画/短剧内容生产工作流**：北极星目标 → 分镜台本 → 闸门评审 → 一致性实验室 → 成本台账 → 交付物金库六阶段管线。它同时是拆分策略的**样板应用**：壳完整（全套脚手架 + 部署配置最全）、肉极薄（真实业务仅 309 行骨架）——验证了「模板继承 + 薄业务扩展」的新应用创建路径。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-comic-drama` · dev **3229** / 生产 **3629** |
| 规模 | src 465 文件（绝大多数为模板继承），真实业务 7 页面合计 **309 行** |
| 部署 | **唯一具备成对独立 plist 的老三样之外应用**：`com.yyc3.app.comic-drama.plist` + `com.yyc3.app.comic-drama.server.plist`（新应用 plist 规范的范本） |
| 独有依赖 | 与 yyc3-ai-family 同为家族中仅有的两个含 @huggingface/transformers + whisper-worker 的应用 |

## 三、目录结构（实测）

```
yyc3-comic-drama/src/app/modules/
├── comic/        # ★ 真实业务（309 行六阶段管线骨架）
│   ├── NorthStarDashboard.tsx   # 北极星仪表盘（41 行）
│   ├── StoryboardDesk.tsx       # 分镜台（38 行）
│   ├── GateBoard.tsx            # 闸门评审（42 行）
│   ├── ConsistencyLab.tsx       # 一致性实验室（35 行）
│   ├── CostLedger.tsx           # 成本台账（33 行）
│   ├── DeliverableVault.tsx     # 交付物金库（23 行）
│   ├── SixStagePipeline.tsx     # 六阶段管线容器（40 行）
│   └── pipeline-data.ts         # 管线数据（57 行）
├── ai-family/    # 完整模板副本（八家人人格同源：FamilyChat/FamilyMemoryPanel 等）
├── admin/ · dev/ · shared/
└── workers/whisper-worker.ts
```

## 四、核心资产

- **六阶段管线模型**（pipeline-data.ts + SixStagePipeline）：北极星→分镜→闸门→一致性→成本→交付物的内容生产元模型，可作为「创意生产类应用」的通用管线模板；
- **人格同源接入**：复用 AI Family 八家人人格（言启象限世界观），家族角色可作内容生产的多 Agent 协作方；
- **部署配置范本**：成对 plist（app + app.server）是十应用 plist 统一化的参照实现。

## 五、源项目文件映射

| 本应用内容 | 来源 |
| ------------ | ------ |
| 管线骨架 | 新业务（2026-10-07 构建，无单体源项目对应物；参照《YYC3-远程三仓-独立应用构建建议文档》第 10 应用位设计） |
| 八家人人格 | 源项目 `lib/agent/agents/`（8 成员）+ `components/ai-family/shared.ts`（FAMILY_MEMBERS）的副本 |
| 脚手架底座 | 家族模板（database/electron/deploy/admin/dev/shared 全套复制） |

## 六、依赖关系与拆分要点

- **依赖**：家族模板全套 + ai-family 人格副本 + whisper worker；
- **拆分要点**：本应用证明了「新应用 = 模板 + config + 薄 modules」路径可行；待 `@yyc3/core` 落地后，其 465 文件中的模板继承部分（admin/dev/shared/ai-family 副本）应缩减为包引用，真实业务（comic 模块 309 行）保持模块自治；
- **与 digital-human**：同为内容生产类应用，交付物金库（DeliverableVault）模式一致，可共享交付物组件。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务成熟度 | ⏳ 六阶段为占位骨架（每页 <45 行），业务深化按《YYC3-comic-drama-五高五标五化五维闭环规划》推进 |
| 2 | 模板冗余 | ⏳ ai-family 完整副本 + admin/dev/shared 副本待收敛为包引用（冗余比全家族最高） |
| 3 | plist 规范 | ✅ 成对独立 plist 已符合 `com.yyc3.app.<name>` 规范（家族范本） |
| 4 | 端口注册 | ✅ 3229/3629 已按家族端口纪律分配 |

## 八、验收对照

- ✅ 应用可独立构建运行（build:electron/web 全链路）；
- ✅ 对照《三新应用全维度深度审核报告》与验收报告闭环；
- ⏳ 管线业务验收待骨架充实后按 13 阶段验收体系执行。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：六阶段管线分析、模板继承定位与 plist 范本说明 | YYC³ Team |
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
