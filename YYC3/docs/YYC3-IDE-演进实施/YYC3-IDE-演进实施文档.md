---
@file: YYC3-IDE-演进实施文档.md
@description: YYC³ IDE 演进实施路线 —— 基于同类 AI 开发应用核心能力与 2026 趋势调研（生成式 AI 提示词核心闭环驱动）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [dev], [ide], [演进], [趋势调研]
@trace_id: YYC3-ide-evolution-20261006-001
---

# YYC³ IDE · 演进实施文档

> **YanYuCloudCube · YYC³ Family** —— 从"AI 辅助的编辑器"到"自治闭环的开发智能体"。
> 本文档基于对 2026 年同类 AI 开发应用的**核心能力拆解与趋势调研**，为 yyc3-dev（YYC³ IDE，端口 3223）
> 制定可执行的演进路线；遵循《YYC3-应用拆分-提示词核心闭环》八要素（角色/背景/任务/范围/步骤/输出/验收/迭代）。

---

## 一、趋势调研综述（2026 · 同类产品核心）

### 1.1 市场三代演进格局

| 代际 | 形态 | 代表 | 核心特征 |
|------|------|------|---------|
| 第一代 | 内联补全 | GitHub Copilot（经典） | 行级/函数级补全，编辑器插件 |
| 第二代 | **AI-Native IDE** | **Cursor**（Agentic Powerhouse）、**Windsurf**（Flow State / Cascade Agent） | 深度仓库感知、Composer/Agent 多文件编辑、内置终端与浏览器操作 |
| 第三代 | **自治 Agent / 多形态** | **Claude Code**、Aider、Replit Agent、bolt.new、v0 | 终端/云端自治执行，"编辑器关了也在工作"；prompt-to-app 即时成 app |

来源：[Vellum 2026 AI Coding Agents 横评](https://website.vellum.ai)、[eesel: Cursor vs Windsurf](https://www.eesel.ai)、[ThinkPeak 2026 编辑器榜单](https://thinkpeak.ai)、[Nucamp Vibe Coding Tools](https://www.nucamp.co)、[凤凰网：AI 编程进入 Agent 时代](https://sz.ifeng.com)。

### 1.2 SWE-Agent 自治闭环四要素（2026 评测硬标准）

中文社区横评（[知乎 2026 全景测评](https://zhuanlan.zhihu.com)、[搜狐终极横评](https://www.sohu.com)）提出完整闭环 =：

```
① 规划（Plan）→ ② 多文件编辑（Multi-file Edit）→ ③ 终端执行（Terminal Execute）→ ④ 自省修复（Self-heal）
```

Anthropic《2026 Agentic Coding Trends Report》：工程师价值转向**架构设计、Agent 协调、质量评估与战略决策**；
GitHub 2026 趋势：**多 Agent 协作**取代单一助手。

### 1.3 五大技术趋势

| # | 趋势 | 事实依据 | 对 YYC³ IDE 的意义 |
|---|------|---------|-------------------|
| T1 | **跨会话记忆** | Windsurf Memories 持久化用户偏好；Cursor rules 文件（.cursorrules） | 本地优先的记忆层是差异化机会（隐私闭环） |
| T2 | **MCP 工具标准层** | MCP 成为 Agent↔工具通用连接器，多 Agent 经 MCP 协作（[Educative](https://www.educative.io)、[DigitalKin](https://www.digitalkin.com)、[Webvise 指南](https://www.webvise.io)） | 插件系统升级为 MCP Server 市场 |
| T3 | **WASM 浏览器运行时** | WebContainers（毫秒级 Node 环境）vs CodeSandbox Nodebox（Next/Vite/Astro SSR 支持）（[webcontainers.io](https://webcontainers.io)、[sandpack.codesandbox.io](https://sandpack.codesandbox.io)） | Sandpack 预览升级为全栈沙箱 |
| T4 | **多形态覆盖** | CLI / IDE 插件 / Web / 桌面端齐备（Kimi Code 桌面端等） | Electron 桌面壳已有 → 补 CLI 形态 |
| T5 | **本地推理** | Ollama 生态成熟，本地模型跑 Agent 工作流 | inference-engine（Ollama/WebGPU 双后端）是现成底座 |

---

## 二、YYC³ IDE 现状对标（拆分完成态 → 演进基线）

### 2.1 能力对标矩阵

| 核心能力（同类产品定义） | YYC³ IDE 现状 | 对标差距 | 判定 |
|------------------------|--------------|---------|------|
| 编辑器 | Monaco（modules/dev/ide 壳：语法高亮/多 Tab） | 无 LSP/无 AI 内联 diff | 🟡 部分具备 |
| 实时预览 | Sandpack（PreviewEngine） | 仅前端沙箱，无 Node SSR | 🟡 |
| 终端 | xterm（IDETerminal + CLITerminal 页 + Ctrl+` 集成终端） | 命令为 Mock 注册表，无真实 shell | 🟡 |
| Git | GitPanel + GitService | 无 Agent 级 commit/PR 流 | 🟡 |
| **AI 对话** | AIChatPanel（useBigModelSDK chat-stream）+ AI 浮窗（10 命令/5 预设） | 无仓库级上下文注入 | 🟡 |
| **多模型底座** | 智谱/DeepSeek/Ollama/WebGPU 四通道 + provider-slice + connection-test | ✅ 领先项：本地推理双后端 | ✅ |
| 插件系统 | PluginSystem + PluginMarketPanel | 非 MCP 协议 | 🟡 |
| **多 Agent 编排** | 基线根 ide/ 曾有 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService（拆分时判定零引用未迁入，**随源项目归档可回收**） | 未接线 | 🔴 缺失 |
| **跨会话记忆** | 无 | — | 🔴 缺失 |
| **Agent 自治闭环**（规划→多文件→终端→自省） | 无 | — | 🔴 缺失 |
| **MCP** | 无 | — | 🔴 缺失 |
| WASM 运行时 | 无（仅 Sandpack） | — | 🔴 缺失 |

### 2.2 演进定位 statement

> **YYC³ IDE = 本地优先（Local-first）的 AI-Native IDE**：
> 以"Ollama/WebGPU 本地推理 + 家庭数据闭环"为差异化底座，分四阶段补齐
> **记忆 → Agent 闭环 → MCP → WASM 沙箱**，对标 Cursor/Windsurf 的核心体验，
> 同时保持"数据不出本机"的隐私主张（与 YYC³ Family 生态协同：dev 产出直接入库 family-data）。

---

## 三、演进主线：四阶段实施路线（E1→E4）

> 每阶段 = 一个可独立验收的里程碑；沿用八要素提示词闭环（任务/范围/步骤/输出/验收/迭代），验收不过不进下一阶段。

### E1 · 记忆与规则层（Memories & Rules）—— 对标 T1

**任务目标**：让 IDE 跨会话记住用户偏好与项目约定。

**范围约束**：
- 保留：现有 settings-ssot / ui-prefs 持久化机制；
- 新增：① `lib/ide-memory.ts` —— 三类记忆（用户偏好 / 项目约定 / 会话摘要），存 `yyc3:dev:memory:*` 命名空间；② `.yycrules` 项目规则文件（类比 .cursorrules，Markdown 格式，随 workspace 加载注入 system prompt）；③ AIChatPanel/AIAssistant 的每次请求自动拼接记忆上下文（≤2KB 截断）。

**执行步骤**：P1 记忆模型与存储 → P2 rules 文件解析器 → P3 prompt 注入链路 → P4 记忆管理 UI（设置页新分区"IDE 记忆"）→ P5 测试。

**输出契约**：`lib/ide-memory.ts` + `.yycrules` loader + 设置分区 + 测试。

**验收标准**：
- ✅ 告知偏好一次（如"回复用中文"），重启 IDE 后新会话仍生效；
- ✅ `.yycrules` 修改后无需重启即影响下次对话；
- ✅ 记忆可在设置页查看/删除；✅ 全部数据本地存储（grep 无外发请求）。

### E2 · Agent 自治闭环（SWE-Agent Loop）—— 对标 1.2 四要素

**任务目标**：实现"规划 → 多文件编辑 → 终端执行 → 自省修复"闭环（从基线归档回收 AgentOrchestrator/MultiAgentPanel 改造）。

**范围约束**：
- 保留：既有 IDE 壳（IDELayout/文件树/编辑器 Tab）；
- 回收：基线 `ide/AgentOrchestrator.tsx`、`MultiAgentPanel.tsx`、`RAGChat.tsx`、`LLMService.ts`（源项目归档前回移，判死原因仅为"未接线"而非"无价值"）；
- 新增：① PlanService（任务→步骤清单，LLM 结构化输出）；② MultiFileEditor（diff 预览 + 批量应用，复用 DiffPreviewModal）；③ 真实终端桥（Electron `SHELL_EXECUTE` IPC 已存在 → 会话级 PTY + 白名单命令）；④ SelfHeal（执行报错 → 自动回喂 LLM → 修复补丁 → 重试 ≤3 次）。

**执行步骤**：P1 回收归档组件并接线 → P2 PlanService 结构化输出 → P3 MultiFileEditor diff 流 → P4 Electron PTY 桥 → P5 SelfHeal 循环 → P6 多 Agent 面板 UI（编排者/编码者/评审者三角色）→ P7 E2E（"添加一个功能"全自治完成）。

**输出契约**：`modules/dev/agent/`（PlanService/MultiFileEditor/SelfHeal/AgentPanel）+ Electron PTY handler + 测试。

**验收标准**：
- ✅ 输入"在 DesignSystemPage 新增一个颜色对比度检查卡片"→ Agent 规划 ≥3 步、改 ≥2 文件、终端跑通 `pnpm build`、构建错误自愈；
- ✅ 全程 diff 可见可回滚；✅ 每 5s 快照（复用 ide 快照体系）；✅ 危险命令（rm/sudo）白名单拦截。

### E3 · MCP 工具层（Plugin → MCP）—— 对标 T2

**任务目标**：插件系统升级为 MCP 标准，接入外部工具生态。

**范围约束**：
- 保留：PluginSystem/PluginMarketPanel 骨架；
- 新增：① MCP Client（stdio + SSE 双传输，TypeScript SDK）；② 内置 MCP Servers：filesystem（复用 Electron FILE_*）、database（复用 DB_*）、terminal（E2 PTY）；③ AgentPanel 的工具调用走 MCP 统一协议；④ MCP Server 市场 UI（本地 json 清单，本地优先不联网）。

**验收标准**：
- ✅ Agent 可经 MCP 列目录/读写文件/查库；✅ 第三方 MCP Server（如 fetch）可被加载并调用；✅ 每次工具调用有审计日志（复用 OperationAudit 组件）。

### E4 · WASM 全栈沙箱与多形态 —— 对标 T3/T4

**任务目标**：预览升级全栈沙箱；形态补齐 CLI。

**范围约束**：
- 评估双路线：StackBlitz WebContainers（成熟/商业授权）vs CodeSandbox Nodebox（Next/Vite/Astro 支持）——**POC 后选型**（验收含 Vite 项目热更新 <3s）；
- CLI：`yyc-ide` 命令（Node CLI：`yyc-ide agent "任务"` 直连 E2 闭环，无头执行）；
- 保持 Electron 桌面端（已有）。

**验收标准**：
- ✅ 浏览器内跑通 Vite + 前端项目预览（Nodebox/WebContainer 二选一落地）；
- ✅ `yyc-ide agent "修复 lint 错误"` 无头完成并输出 diff 摘要；
- ✅ 桌面/CLI 共享同一 agent 内核（`modules/dev/agent/core` 与 UI 解耦）。

---

## 四、核心提示词模板（每阶段可直接投喂）

### E2 Agent 自治闭环 · 系统提示词（Planner）

```text
你是 YYC³ IDE 的规划智能体（Planner）。输入：用户任务 + 项目结构摘要 + .yycrules 约定。
输出 JSON：{ "steps": [{ "id", "action": "edit|terminal|verify", "target", "detail", "risk": "low|mid|high" }] }
规则：步骤 ≤ 8；涉及删除/覆盖必须标 risk=high 并要求确认；terminal 步骤仅用白名单命令；
每步必须可独立验证。用中文输出 detail 字段。
```

### E2 SelfHeal · 修复提示词

```text
你是 YYC³ IDE 的自愈智能体。输入：失败步骤 + 命令完整输出（stderr 优先）+ 相关文件当前内容。
输出：{ "diagnosis": "根因一句话", "patches": [{ "file", "search", "replace" }] }
约束：只输出最小修复；同一步骤连续失败 3 次则终止并输出人工介入建议。中文诊断。
```

---

## 五、总验收与度量（四阶段全量）

| 维度 | 指标 | 目标 |
|------|------|------|
| 闭环 | E2E 自治任务完成率（10 个基准任务） | ≥ 70% |
| 自愈 | SelfHeal 三次内修复成功率 | ≥ 60% |
| 性能 | 沙箱预览冷启动 / 记忆注入延迟 | < 3s / < 100ms |
| 安全 | 危险命令拦截率 / 外发数据 | 100% / 0（本地优先） |
| 质量 | tsc 0 错 · vitest 全绿 · 覆盖率 ≥ 门槛 | 沿用拆分闸门 |

## 六、实施顺序与依赖

```
E1 记忆（1-2 周）──→ E2 Agent 闭环（3-4 周，依赖 E1 记忆注入）──→ E3 MCP（2 周，依赖 E2 工具调用位）──→ E4 WASM/CLI（3 周，可与 E3 并行）
                     ↑ 回收基线 AgentOrchestrator（源项目归档前执行）
```

> **同步动作**：E2 开工前从源项目归档回移根 ide/ 的 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService 四件
> （本轮拆分时判定零引用未迁入，已在 SPLIT-REPORT 遗留注明）。

---

## 七、溯源（Sources）

- [Vellum — 10 Best AI Coding Agents in 2026](https://website.vellum.ai)
- [eesel — Cursor vs Windsurf comparison (2026)](https://www.eesel.ai)
- [ThinkPeak — Best AI Code Editors 2026](https://thinkpeak.ai)
- [Nucamp — Top 10 Vibe Coding Tools in 2026](https://www.nucamp.co)
- [知乎 — 2026 年 AI 编程工具全景测评](https://zhuanlan.zhihu.com)
- [凤凰网 — AI 编程软件进入 Agent 时代：2026 市场格局与三代产品演进](https://sz.ifeng.com)
- [WebContainers — Dev environments in your web app](https://webcontainers.io)
- [Sandpack / Nodebox — CodeSandbox](https://sandpack.codesandbox.io)
- [Educative — MCP Architecture for Scalable AI Agents](https://www.educative.io)
- [DigitalKin — MCP: The Universal AI Connector](https://www.digitalkin.com)
- [Webvise — AI Coding Tools & Multi-Agent Orchestration (2026)](https://www.webvise.io)

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³ IDE · 演进实施文档 · © 2026 YanYuCloudCube Team

联系：admin@0379.email · 遵循 [LICENSE](../../apps/yyc3-dev/LICENSE) 与 [行为准则](../../apps/yyc3-dev/CODE_OF_CONDUCT.md)

</div>
