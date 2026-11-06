---
file: YYC3-Ai-Assistant-Readme.md
title: YYC³ Ai-Assistant 深度技术分析拆分架构 Readme
description: YYC³ Ai-Assistant AI 助手应用 — 对话/RAG/提示词库/模型供应商管理的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.0.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, ai-assistant, rag, chat, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Ai-Assistant 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-ai-assistant` 承接源项目「AI智能」域中的**对话助手子域**：SDK 对话、RAG 检索增强、提示词库、命令中心、模型供应商管理与 AI 诊断。它是十应用家族中**体量最小但业务自洽**的应用，也是「AI智能」域拆分三应用（gateway / ai-assistant / digital-human）中的对话侧。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-ai-assistant` · dev **3226** / 生产 **3626** |
| 规模 | src 362 文件（101 tsx + 261 ts，全家族最小）· 组件文件 52 |
| 路由 | `/` · chat · sdk-chat · commands · prompts · models · ai-diagnosis · settings · users · theme · rbac |
| 特色依赖 | 智谱 BigModel SDK（useBigModelSDK）+ 独有 `lib/rag/` 检索增强模块 |

## 三、目录结构（实测）

```
yyc3-ai-assistant/src/app/modules/
├── assistant/    # ★ ChatMainPage · CommandCenterPage · PromptLibraryPage + ai-assistant-config
├── chat/         # RagPanel · SDKChatPanel · UnifiedModelSelector
├── ai/           # ModelProviderPanel · AddModelModal · AIDiagnostics · ProviderEditorModal
├── admin/        # 瘦身版（6 组件支撑页）
├── dev/ · shared/
└── lib/rag/      # ★ 独有 RAG 检索增强
```

## 四、核心资产

- **SDKChatPanel 对话面板**：源项目 SDK 对话（/sdk-chat）的完整实现，多模型流式输出；
- **RAG 管线**（lib/rag + RagPanel）：知识检索增强问答，与 gateway 应用 knowledge/EmbeddingLab 页构成两端（本应用偏消费、gateway 偏治理）；
- **提示词库**（PromptLibraryPage + ai-assistant-config）：提示词资产化管理，与 docs「应用拆分-提示词闭环」体系呼应；
- **模型供应商管理**（ModelProviderPanel/ProviderEditorModal/AddModelModal）：provider 增删改查与连接测试，与 gateway 的 ModelRegistry 形成上下游。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| 对话与模型面板 | `components/SDKChatPanel.tsx`、`ModelProviderPanel.tsx`、`ProviderEditorModal.tsx`、`AddModelModal.tsx`、`UnifiedModelSelector.tsx`、`AIDiagnostics.tsx`、`AISuggestionPanel.tsx` |
| Hooks | `useBigModelSDK.ts`、`useInference.ts`、`useModelProvider.ts`、`useAIDiagnostics.ts`、`useMCP.ts` |
| 状态 | `store/slices/`：sdk-session、model、provider、ai-suggestion |
| 库 | `lib/inference-engine.ts`、`zhipu-ai-service.ts`、`lib/mcp/`、`connection-test-engine.ts` |

## 六、依赖关系与拆分要点

- **依赖核心**：MCP 基座（core/lib/mcp）、Agent 编排内核、useWebSocketData、ui 原子；
- **与 gateway**：模型注册（gateway）/ 模型消费（本应用）分工；provider-registry 数据结构须两端对齐（建议类型上浮 core/types 或独立 ai 域类型包）；
- **与 digital-human**：数字人生成管线属「生产侧」，本应用属「交互侧」，无直接依赖，经网关协作。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 对话/RAG/提示词/供应商管理自洽闭环 |
| 2 | 规划位重叠 | ⏳ 「yyc3-ai-intelligence」规划位与本病历部分重叠（ai 决策/诊断）——按《拆分APPS》第三节：决策/诊断留在本应用与 gateway，避免重复建设 |
| 3 | plist 规范 | ⏳ deploy 沿用 `com.yyc3.dashboard` 模板名，待统一 |
| 4 | admin 支撑页 | ⏳ 瘦身 admin 6 组件与其他九应用同源，待 workspace 收敛 |

## 八、验收对照

- ✅ 功能回归：对照导航截图「一级导航-AI-智能」6 张（AI 决策×3/模型管理/SDK 对话/AI 诊断）中对话与模型管理页一致；
- ⏳ RAG 效果与流式输出回归随阶段 5 验收。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：工程事实、目录结构、核心资产、源码映射与遗留问题 | YYC³ Team |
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
