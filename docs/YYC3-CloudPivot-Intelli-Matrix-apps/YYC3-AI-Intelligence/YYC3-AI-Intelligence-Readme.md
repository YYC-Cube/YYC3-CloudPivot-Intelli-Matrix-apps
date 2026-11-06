---
file: YYC3-AI-Intelligence-Readme.md
title: YYC³ AI-Intelligence 规划位深度分析 Readme
description: YYC³ AI-Intelligence（AI 智能中枢）规划位 — 现状去向、目标定位、启动条件与回抽清单（apps/ 未落地）
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-11-07
updated: 2026-11-07
status: planned
tags: [yyc3, ai-intelligence, planning, architecture, split]
category: architecture
language: zh-CN
audience: architects
complexity: advanced
---

# YYC³ Ai-Intelligence 规划位深度分析 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、规划位声明

`yyc3-ai-intelligence` 是《拆分APPS》14 位清单中的**第 3 位，规划未落地**：`apps/` 无对应目录，全仓（含 package.json）无任何引用。本 Readme 是该规划位的**占位分析文档**，防止后续会话误以为业务缺失或重复建设。

## 二、现状去向（业务已三巨头分担）

源项目「AI智能」一级导航的四项能力（AI 决策、模型管理、AI 诊断、SDK 对话）当前按子域就近拆入三个已落地应用：

| 能力 | 承担应用 | 实际落点 |
| -------- | ---------- | ---------- |
| 模型管理 / 网关治理 | yyc3-gateway | `modules/gateway`（ModelRegistry/TrafficMetrics/CanaryBoard/Keys）+ `lib/provider-registry`、`registry-api` |
| AI 诊断 / 决策面板 | yyc3-gateway（aiconsole） | `modules/aiconsole`：AIDiagnostics、AISuggestionPanel、ActionRecommender、PatternAnalyzer |
| SDK 对话 / RAG | yyc3-ai-assistant | `modules/chat`（SDKChatPanel/RagPanel）+ `lib/rag/`、useBigModelSDK |
| AI 决策（AI 辅助决策-Family 场景） | yyc3-ai-family | 家族对话与智能体编排（agent-orchestrator） |
| 生成式管线（数字人/漫剧） | yyc3-digital-human / yyc3-comic-drama | `modules/digitalhuman`、`modules/comic` |

## 三、目标定位（若独立）

AI 决策中枢：统一决策编排入口（多 Agent 决策链）、跨应用诊断聚合视图、统一模型调用侧写。**不建议承载**模型注册/灰度（属 gateway）与对话交互（属 ai-assistant），避免三巨头职责回流。

## 四、启动条件与回抽清单

仅当出现以下任一信号才启动：①决策链组件（ActionRecommender/PatternAnalyzer）需要在 ≥3 个应用独立配置与运行；②诊断数据需要跨应用聚合分析。

回抽清单（启动前置）：

1. 从 gateway `modules/aiconsole` 抽出决策组件（AISuggestionPanel/ActionRecommender/PatternAnalyzer）→ `packages/` 业务域包（见《Packages 共享包复用体系指导》）或本应用模块；
2. 从 monitor 抽出告警→决策的联动契约（alerting-manager 对接）；
3. 与 gateway 裁决 aiconsole 去留（重叠红线：两边都留 = 重复建设）。

## 五、与 packages 的关系

本规划位是「业务域包」策略的候选受益者：决策组件若先以 `@yyc3/ai-decision` 包形态共享，则独立成应用的迁移成本趋近于零；反之若三巨头格局稳定，本位可长期保留占位。

## 六、验收对照

- ⏳ 无验收基线（未落地）；本 Readme 随三巨头演进每季度复核一次「是否维持占位」。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-11-07 | 初版：规划位占位分析（现状去向/启动条件/回抽清单） | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
