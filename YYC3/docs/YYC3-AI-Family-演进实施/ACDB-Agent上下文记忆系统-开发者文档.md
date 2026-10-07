---
@file: ACDB-Agent上下文记忆系统-开发者文档.md
@description: YYC3 AI Family AI Agent 上下文/记忆系统 开发者文档（自研版 ACDB）—— 行业对标 + 现状架构分析 + 自研蓝图
@author: YanYuCloudCube Team
@version: v0.2.1
@created: 2026-10-07
@updated: 2026-10-07
@status: draft
@tags: [ai-family], [agent], [context], [memory], [ACDB], [架构设计]
@trace_id: YYC3-aifamily-acdb-doc-20261007-001
---

# YYC3 AI Family · AI Agent 上下文/记忆系统 开发者文档（自研版 · ACDB）

| 项 | 值 |
| --- | --- |
| 版本 | v0.2.1（v0.1 行业蓝图 → v0.2 结合 YYC3 工程现状完善 → v0.2.1 事实核对勘误） |
| 状态 | YYC3 AI Family AI Agent 架构设计摘要（建议按 E 系列立项为 E5 候选） |
| 数据周期 | 2026 年 5-10 月 |
| 主载体 | `apps/yyc3-ai-family`（dev 3220 / 生产 3620，YanYuCloud 品牌） |
| 对齐规范 | 《电商运维场景多Agent编排核心协同框架》v1.0（经 `lib/agent/orchestration/*` 代码注释对齐引用） |

> **修订记录**
> - v0.1（2026-10-07）：基于公开项目资料、官方文档与第三方基准形成行业五大技术路线分析与自研蓝图骨架。
> - v0.2（2026-10-07）：结合 yyc3-ai-family 工程现状（八位成员角色注册表、六阶段闭环、七段统一上下文、E1 家人长期记忆引擎、工具网关与治理件、存储与测试基线）完成现状分析章节（§3）、模块映射（§6.2）、数据模型对齐（§7.2）、TS API 草案（§10.1）、E 系列路线图（§15）与工程命名规范（§4.4）。
> - v0.2.1（2026-10-07）：对照源码逐项复核勘误——orchestration 目录实为 **9 文件**（§3.4/附录 A）；`family-memories-slice` 为 **Zustand persist** 而非 Redux（§3.6）；ai-family 测试基线锚定 `vitest.config.ts` 注释 **2,910/2,910**、当前 **175 个测试文件**（§3.8/§11）；复核确认工具网关 15 工具/7 类/3 高危、编排测试 8 文件 66 用例、role-registry 八成员权限名册与代码一致。

说明：GitHub Stars、基准数值等仅供相对参考，选型时需以最新官方数据为准。

---

## 1. 文档目标

为 AI Family AI Agent 上下文/记忆系统提供一份开发者视角的设计蓝图，覆盖：

- 行业主流技术路线与对标项目
- **YYC3 AI Family 当前 Agent 架构现状分析（§3，v0.2 新增）**
- 自研系统（ACDB）定位、架构原则与工程命名规范
- 核心模块、数据模型、API 草案，**及与现有工程件的映射**
- 检索编排、分层加载、性能目标
- 工程化、生态兼容、安全合规
- 选型映射与迭代路线图（**衔接 E1-E4 演进系列**）

自研目标不是复刻单一项目，而是融合当前主流方案优势，构建：

**统一上下文数据库 + 可插拔记忆内核 + 企业级治理能力**

并在 YYC3 落地语境下加一条硬约束：**本地优先、零外发、不破绿池**（对齐 E1「全程零网络请求」与 25,242/0 十应用红线）。

---

## 2. 行业结论

当前 Agent 记忆/上下文系统已从"单一向量记忆"分化为五大技术路线：

| 技术路线 | 代表项目 | 核心思想 | 适用场景 |
| --- | --- | --- | --- |
| 虚拟文件系统 | OpenViking | 用目录/文件组织记忆、知识、技能，可浏览、可编辑、可审计 | 编码 Agent、长周期任务、团队上下文底座 |
| 事实向量记忆 | Mem0 | 单遍事实提取 + 向量检索 + 增量写入 | 快速接入、跨会话用户记忆 |
| 时序知识图谱 | Zep / Graphiti | 双时态图谱、事实有效期、矛盾检测 | 客服、CRM、事实随时间变化 |
| OS 级内存管理 | Letta | LLM 自主调度内存换页、归档、持久化 | 长生命周期自主 Agent |
| 图优先多源推理 | Cognee | 实体关系本体图谱 + ECL 流水线 | 企业多源知识、多跳推理 |
| 高性能流式记忆 | Hindsight | 增量流式索引、低延迟、长会话记忆 | 高并发对话、实时交互 |
| 团队级资产化 | TencentDB Agent Memory | L0-L3 分层、资产体系、混合检索、技能沉淀 | 多 Agent 协作、企业研发团队 |

核心趋势：

1. 从"能记住"走向"会管理"：不只看召回率，更看 token 效率、可观测性、自进化、资产化。
2. 工程化与合规成为核心竞争力：部署、权限、审计、留存策略、多租户比纯算法更重要。
3. 从对话记忆插件升级为 Agent 基础设施：统一管理记忆、知识、技能。
4. 不存在通用最优解：自研应采用模块化、多范式、可插拔架构。

**YYC3 视角注解**：上表"L0-L3 分层、混合检索、技能沉淀"与本项目闭环编排层的 L0-L3 权限分级（`role-registry.ts`）、七段上下文（`unified-context.ts`）、场景模板（`scenario-templates.ts`）天然同构——治理层已有行业级雏形，缺口集中在**持久化、检索、跨事件记忆**（详见 §3.9）。

---

## 3. YYC3 AI Family 当前 Agent 架构分析（v0.2 新增）

### 3.1 应用定位与工程坐标

- **产品定位**：八位 AI 家人陪伴的家庭智能中枢，「家人 AI 人格中枢」（不做设备中枢，对标 Home Assistant 错位竞争；见《YYC3-审核报告-ai-family.md》）。
- **家族地位**：十应用家族首拆**样板应用**（范式 1-12 由其写入）；comic-drama（第 10 应用·旗舰）整体复用 ai-family 骨架（轮盘→八 Agent 工位、家人抽屉→Agent 详情、**记忆→工作记忆**）；gateway 为七应用 AI 浮窗提供 provider-registry「Mock→真连」通道。
- **工程坐标**：appId `com.yyc3.app.ai-family`，dev 端口 3220（原 3218）、生产 3620，存储命名空间 `yyc3:ai-family:*`；E1-E4 演进项（长期记忆 / 语音管线 V1+V2 / 家族自动化规则 / PWA 深化+移动壳）已全部落地。

### 3.2 八位 AI 成员（角色注册表 · 单一事实源）

出自 `src/app/lib/agent/orchestration/role-registry.ts`（`ROLE_PROFILES`），与 `agents/*-agent.ts` 一一对应：

| agentId | 中文名 | 职责（duty） | 权限级 | 工具白名单 | 边界（一句话） |
| --- | --- | --- | --- | --- | --- |
| meta-oracle | 元启·天枢 | 运维总指挥 | **L3** | monitoring | 有全部调度权（经 bolero 执行）但不直接调业务工具 |
| sentinel | 智云·守护 | 异常检测 | L0 | monitoring, logging | 只读检测级，无执行权限，不做根因结论 |
| prophet | 预见·先知 | 预测预警 | L0 | monitoring, analysis | 只读分析级，只输出预测与建议 |
| thinker | 语枢·万物 | 数据分析 | L0 | monitoring, logging, analysis | 只读分析级，不下处置指令 |
| master | 格物·宗师 | 性能质量 | L1 | monitoring, logging, config-query | 可提执行建议但不亲自执行 |
| bolero | 千里·伯乐 | 资源执行 | **L2** | monitoring, config-query, execution | **全体系唯一执行级**，高危须人工审批标记 |
| navigator | 言启·千行 | 交互通知 | L1 | monitoring, notification | 指令只转交不执行 |
| creative | 创想·灵韵 | 文档生成 | L1 | monitoring, documentation | 仅写知识库/文档，不虚构上下文外事实 |

> 命名差异备忘：历史设计文档（_archive 教科书级架构设计）中伯乐为「知遇·伯乐」，现行代码与 README 为「千里·伯乐」，以 role-registry.ts 为准。

### 3.3 Agent 运行时分层（`lib/agent/` + `lib/mcp/`）

```text
AIAgent（agent-base.ts，抽象基类）
  生命周期：think → act → report；状态机 idle/thinking/executing/waiting/reporting/error
  工具调用：act() → MCPServer.callTool(agentId, toolName, args)
  上下文注入：addContext()/getContext() → MCPContextManager
        │
AgentOrchestrator（agent-orchestrator.ts）
  任务分解 TaskDecomposition / AgentSelection 评分选员
  消息队列 AgentMessage（task_request/result/delegate/context_share/query/response/notification）
  协作组 AgentCollaboration（sharedContext 共享上下文）
        │
MCP 层（lib/mcp/：server / bridge / context / tools-builtin / types）
  8 位成员专属工具集（intent_parse、data_analyze、trend_forecast、route_query…）
```

### 3.4 闭环编排层（`lib/agent/orchestration/`，9 文件，2026-10-07 新增）

对齐《电商运维场景多Agent编排核心协同框架》v1.0：

- **六阶段闭环**（`closed-loop-orchestrator.ts`）：`intake → decompose → dispatch → decide → execute-feedback → verify-archive`，产出 `LoopReport`（闭环报告：phases/dispatches/decisions/riskLevel/approvalLevel/breaker/outcome/archived）。
- **四种编排模式**：hierarchical（层级指挥·故障处置）/ parallel（并行协作·巡检）/ chain（链式流转·工单对账）/ negotiation（自主协商·资源调度）。
- **事件接入**（`event-bus.ts`）：P0-P3 四级分级、五类来源（monitor-alert/schedule/human-command/system-event/business-event）、`fingerprint`（type+source+links）去重抑制、低价值过滤。
- **工具网关**（`tool-gateway.ts`）：全部工具调用唯一入口——先鉴权、后执行、全留痕；内置 15 工具（`BUILTIN_TOOLS`）分 7 类，高危 3 项（scale_execute/traffic_switch/config_rollback）需二次鉴权令牌。
- **人机协同**（`human-approval.ts`）：L1-suggest / L2-review / L3-auto 三级授权、强制人工接管、24h 重复故障自动升级。
- **熔断韧性**（`resilience.ts`）：单步超时 30s、重试、循环检测、轻/中/重三级熔断（轻度暂停角色 → 中度决策全转人工 → 重度锁定执行）。
- **场景模板**（`scenario-templates.ts`）：核心接口故障处置 / 大促容量评估 / 库存对账巡检三模板 + 协商 + 通用兜底，含效果校验标准（verifyAssignee 通常为 master）。

### 3.5 统一上下文 UnifiedContext（七段结构 · ACDB 的直接前身）

`unified-context.ts`（框架 §6），当前为**单事件内存态**实现：

- **七段结构** `ContextSegment`：`event_info / business_context / task_context / role_contexts / tool_calls / decision_trace / result_data`；
- **只追加语义**：角色输出 `appendRoleOutput` 仅追加自身桶，不改他人；工具调用与决策轨迹全量留痕；
- **版本控制**：每次写入 `commit()` 产生 `ContextVersion{version, at, mutatedBy}` 历史；
- **按需授权读取**：`read(agentId, segments?)` 按权限裁剪——L3（meta-oracle）全量可读；他人 role_contexts 不可读；task_context 非编排层仅见状态摘要；
- **闭环归档**：`archive()` 冻结写入返回全量快照（§6.3 生命周期）。

### 3.6 上下文/记忆现状「四件套」

| 件 | 位置 | 职责 | 存储 | 局限 |
| --- | --- | --- | --- | --- |
| MCPContextManager | `lib/mcp/mcp-context.ts` | 8 成员 per-Agent 对话窗口，4096 token 上限，超限截断（保 system + 最近消息） | localStorage `yyc3_mcp_ctx_{agentId}`（最近 50 条） | 无语义分层，截断即丢历史 |
| UnifiedContext | `lib/agent/orchestration/unified-context.ts` | 单事件七段编排上下文（见 §3.5） | **内存态，闭环即弃** | 无持久化、无跨事件关联 |
| FamilyMemoryEngine（E1） | `lib/family-memory-engine.ts` | 对话→偏好沉淀：6 条正则规则抽取 preference/fact/routine 三类记忆，同键去重提权（weight/lastSeenAt），200 条上限淘汰最旧，晨间问候每日一次；**预留 `extractor` 注入位**（LLM 语义抽取可无缝替换） | localStorage `yyc3:ai-family:memory:v1` | 规则式抽取，无检索、无图谱 |
| family-memories-slice | store（GrowthMemory 成长相册） | 成长回忆相册（**与对话记忆不同域**） | Zustand persist / localStorage | 情感域，非 Agent 记忆 |

相邻域参考：dev 应用 `ide-memory`（三类记忆 + .yycrules）、`local-knowledge-base.ts` / `hotel-knowledge-base.ts`（知识库雏形）、`family-automation-engine.ts`（E3 触发器引擎，范式被 digital-human/comic-drama 复用）。

### 3.7 治理与可观测现状（行业对比中的强项）

- **权限**：`role-registry.ts`（L0-L3 四级 + 7 类工具白名单）+ `lib/rbac/`（engine/schema/rbac-slice）双轨；
- **审计**：`tool_calls` 全量审计记录（ToolCallRecord：caller/args/authorized/denialReason/approvalToken/起止时间）；
- **决策账本**：`decision_trace`（DecisionRecord：phase/conclusion/rationale/riskLevel/approvalLevel/requireHumanTakeover/alternatives）——即行业所讲"decision ledger"的落地件；
- **可观测**：LoopReport 汇总六阶段轨迹；`metrics-slice`/`log-slice` 承接运行指标。

### 3.8 存储与测试基线

- **存储**：`yyc3-storage.ts` 统一本地存储层——IndexedDB `yyc3_ai_family`（v5，双层缓存：localStorage 轻配置 + IndexedDB 大数据 + BroadcastChannel 多标签同步）；云端侧 `src/database/`（ConnectionManager/ConnectionPool/QueryCache/SlowQueryMonitor/IndexManager）+ Supabase 适配；MCP 上下文注释已预留「Phase 2E 迁移 IndexedDB」。
- **测试**：编排层 8 份 `orchestration-*.test.ts` 合计 66 用例；ai-family 全量 **2,910/0 零失败**（`vitest.config.ts` 注释锚定；当前 175 个测试文件）。十应用家族红线 **25,242 测试 / 0 失败**。验收范式固定为「tsc 0 / vitest 全绿 / build OK / dev 3220 冒烟 200 / 全程零网络请求」。

### 3.9 差距分析（现状 → ACDB 目标）

| 维度 | 现状 | ACDB 目标 | 差距 |
| --- | --- | --- | --- |
| 持久化 | UnifiedContext 内存态；MCP ctx 50 条；E1 200 条 | 统一持久化 + 版本快照 + commit/rollback | **大** |
| 检索 | 无（list 线性过滤） | 目录限定 + 向量 + BM25 + 图 + RRF + 重排 | **大** |
| 跨事件记忆 | 无（单事件闭环即归档） | 跨事件关联、复盘、时序追溯 | **大** |
| 图谱 | 无（OpsEvent.links 为雏形） | 实体关系 + 多跳推理 | **大** |
| 分层加载 | token 截断（保 system+最近） | L0-L3 语义分层注入 | 中（截断机制已有） |
| 时序 | ContextVersion 历史；无 valid_from/to | 双时态 + 事实有效期 + 矛盾检测 | 中 |
| 技能沉淀 | scenario-templates 静态模板 | SkillStore 从闭环中提炼沉淀 | 中 |
| 治理 | L0-L3 + 白名单 + 审计 + 人机协同 + 熔断 | + 多租户 + ABAC 细化 | **小（领先行业蓝图）** |
| 可观测 | decision_trace + LoopReport | + Web Studio + 指标看板 | 小 |

**结论**：YYC3 的治理与审计骨架（权限四级、工具网关、决策账本、人机分级、熔断）已是行业「团队级资产化」路线的落地形态；ACDB 的核心增量 = **把"单事件内存态七段上下文 + 规则式 200 条记忆"升级为"持久化、可检索、跨事件、可进化的统一上下文资产库"**。

---

## 4. 自研系统定位

### 4.1 定位与命名

**代号：ACDB，Agent Context Database**（中文口径：Agent 上下文数据库）。

面向长周期 Agent 的统一上下文数据库，原生支持**记忆、知识、技能**三类资产，提供文件系统式可审计入口，同时支持向量、全文、图谱、时序、流式多索引融合。

在 YYC3 语境下：ACDB 是 AI Family「家人 AI 人格中枢」的记忆底座——让八位家人**跨会话、跨事件地记住这个家庭**（E1 的放大器），同时把闭环编排层的七段上下文从"单事件"扩展为"可沉淀资产"。

### 4.2 核心差异化

1. **文件系统范式入口（ContextFS）**：目录树与文件语义，全量可浏览、可编辑、可审计——降低理解成本，避免纯向量黑盒。
2. **多记忆范式融合**：事实记忆、时序图谱、图推理、OS 自主调度均可插拔。
3. **L0-L3 渐进加载**：按需注入上下文，显著节省 token（沿用并升级 MCPContextManager 的截断思想）。
4. **企业级治理**：多租户、ABAC、审计、版本、留存策略——**直接继承 role-registry / tool-gateway / decision_trace 既有资产**。
5. **运行时无关**：兼容 LangChain、LlamaIndex、LangGraph、CrewAI、Claude Code、Cursor、MCP 等；YYC3 内部先经 `mcp-bridge` 接入。

### 4.3 与 YYC3 十应用家族的关系

- **ai-family**：首发宿主（E5 候选）；FamilyChat / FamilyMemoryPanel 为首个消费方。
- **comic-drama**：骨架复用方，其「工作记忆」位即 ACDB 工作区投影。
- **gateway**：未来 ACDB 读写通道可挂网关侧 provider-registry（Mock→真连同范式）。
- **跨应用共享**：`YYC3/packages/` 目前为空目录，ACDB 若抽象为 `@yyc3/acdb` 共享包，将成为家族首个跨应用复用件（长期项，先在 ai-family 内验证）。

### 4.4 工程命名规范对齐（ACDB 落地必须遵守）

对齐仓库既有惯例（E1 方案与 orchestration 层的实际写法）：

| 规范项 | 约定 | 先例 |
| --- | --- | --- |
| 源码位置 | `src/app/lib/acdb/`（引擎）+ `src/app/modules/ai-family/` 内消费组件 | `lib/agent/`、`lib/mcp/` |
| 文件名 | kebab-case | `unified-context.ts`、`family-memory-engine.ts` |
| 类/接口 | PascalCase；导出函数 camelCase；方法 camelCase（`remember/recall/writeFile/listTree/upsertSkill`） | `UnifiedContext`、`FamilyMemoryEngine` |
| 文件头 | `@file/@description/@author: YanYuCloudCube Team/@version/@created/@updated/@status/@tags/@brief/@details/@trace_id` | 全库统一 |
| localStorage 命名空间 | `yyc3:ai-family:acdb:*` | `yyc3:ai-family:memory:v1` |
| IndexedDB | 沿用 `yyc3_ai_family` 库，升版新增 `acdb_*` object stores（v5 → v6+） | `yyc3-storage.ts` DB_VERSION 5 |
| scope 四级映射 | tenant=家族工作区 / workspace=应用 / agent=agentId（八成员不变） / user=ownerId（对齐 E1） | role-registry + E1 |
| 路径树根 | `/memory`（家人记忆）`/knowledge`（知识库）`/skills`（技能）`/events`（闭环归档）`/documents`（文档） | ContextFS 草案 |
| 测试 | 与源码同构 `__tests__`，编排层范式（66 用例风格）+ 验收五件套 | `orchestration-*.test.ts` |

---

## 5. 设计原则

1. **上下文即资产**：记忆、知识、技能统一建模，支持版本、权限、审计、共享。
2. **文件系统优先，可审计**：对外暴露目录树与文件语义，避免纯向量黑盒。
3. **分层渐进加载**：L0 摘要、L1 关键事实、L2 全文、L3 原始归档，按需加载。
4. **多索引融合检索**：目录限定 + 向量 + BM25 + 图遍历 + 时序过滤 + RRF 融合 + LLM 重排。
5. **自进化与自管理**：自动去重、冲突解决、摘要合并、时效更新、技能提炼、归档。
6. **运行时解耦**：核心存储与检索独立，Agent 运行时通过 SDK/HTTP/MCP 接入。
7. **企业级默认安全**：租户隔离、ABAC、审计日志、加密、留存策略。
8. **协议友好**：自研主项目 Apache 2.0；依赖优先 Apache/MIT，谨慎引入 AGPL 代码。
9. **（YYC3 增补）本地优先、零外发**：默认全本地持久化，任何外发/云端同步为显式可选开关（对齐 E1「全程零网络请求」红线）。
10. **（YYC3 增补）只增量、不破绿池**：对 UnifiedContext / FamilyMemoryEngine / MCPContextManager 的改造一律增量兼容，既有行为默认不变，25,242/0 红线不可破。

---

## 6. 总体架构

### 6.1 分层架构图

```text
┌──────────────────────────────────────────────┐
│                接入层                        │
│  TS SDK（家族主语言）| HTTP API | MCP | Proxy │
├──────────────────────────────────────────────┤
│             上下文资产层                     │
│  ContextFS：记忆 / 知识 / 技能 / 会话 / 文档  │
├──────────────────────────────────────────────┤
│             记忆与索引层                     │
│  MemoryCore | VectorIndex | BM25 | GraphCore │
│  TemporalGraph | StreamIndex | SummaryIndex  │
├──────────────────────────────────────────────┤
│             检索编排层                       │
│  QueryPlanner | HybridRecall | RRF | Rerank  │
│  LayerLoader | LLM Scheduler                 │
├──────────────────────────────────────────────┤
│             治理与可观测层                   │
│  多租户 | ABAC | 审计 | 版本 | 留存 | 指标   │
├──────────────────────────────────────────────┤
│             存储层                           │
│  对象存储 | KV | 向量库 | 图数据库 | 文档库   │
└──────────────────────────────────────────────┘
```

### 6.2 核心模块与 YYC3 现有工程件映射（v0.2 关键新增）

| ACDB 模块 | 职责 | 参考项目 | YYC3 现有工程件（演进起点） | 演进关系 |
| --- | --- | --- | --- | --- |
| ContextFS | 目录树、文件、资产、版本、审计 | OpenViking | `unified-context.ts`（七段+版本+归档）+ `yyc3-storage.ts`（IndexedDB v5） | 七段 → 目录树化；内存态 → 持久化；`archive()` 快照 → `/events` 归档资产 |
| MemoryCore | 事实提取、增量写入、去重、冲突解决 | Mem0 | `family-memory-engine.ts`（E1：去重提权、200 上限、`extractor` 注入位） | 规则抽取 → 语义抽取（换注入实现，调用方零改动）；容量上限 → 分层留存 |
| TemporalGraph | 双时态、有效期、矛盾检测、历史追溯 | Zep / Graphiti | `ContextVersion`（变更历史）+ `EventHistoryEntry`（24h 重复升级判定） | 版本号 → 双时态（valid_from/valid_to）；重复升级 → 矛盾检测 |
| GraphCore | 实体关系、本体、多跳推理 | Cognee | `OpsEvent.links` + `evidence`（关联链路雏形） | links → 实体边；证据 → 节点属性 |
| StreamIndex | 增量流式索引、低延迟检索 | Hindsight | `MCPContextManager`（追加+截断+token 估算） | 截断保留策略 → 增量索引 + L0 摘要压缩 |
| RuntimeScheduler | LLM 自主读写、换页、归档 | Letta | `ClosedLoopOrchestrator` + meta-oracle（L3 总指挥） | 六阶段闭环 → LLM 自主调度（模板驱动 → 计划自主化） |
| Governance | 多租户、ABAC、审计、留存 | TencentDB Agent Memory | `role-registry.ts` + `tool-gateway.ts` + `lib/rbac/` + `human-approval.ts` | 已有 L0-L3/白名单/审计/人机三级/熔断；扩展 tenant 维度与目录级 ABAC |
| Observability | 决策账本、调用链、指标、Studio | OpenViking / Zep | `decision_trace` + `tool_calls` + `LoopReport` | 账本已有 → 加 Web Studio（FamilyMemoryPanel 扩展为 ACDB 面板）与指标看板 |
| SkillStore | 技能沉淀与复用 | TencentDB / OpenViking | `scenario-templates.ts`（静态场景模板 + 效果校验） | 模板 → 从闭环报告中提炼技能（成功校验 = 可沉淀信号） |

---

## 7. 核心数据模型

### 7.1 统一资产模型

```json
{
  "id": "mem_01H...",
  "type": "fact | episode | knowledge | skill | document",
  "scope": {
    "tenant": "yyc3-family",
    "workspace": "ai-family",
    "agent": "meta-oracle",
    "user": "u_123"
  },
  "path": "/memory/user/preferences/typescript.md",
  "content": "用户偏好 TypeScript，优先使用严格模式。",
  "layer": "L1",
  "valid_from": "2026-05-01T00:00:00Z",
  "valid_to": null,
  "ingested_at": "2026-10-01T10:00:00Z",
  "source": "conversation",
  "confidence": 0.92,
  "entities": [
    { "name": "TypeScript", "type": "language" },
    { "name": "严格模式", "type": "preference" }
  ],
  "relations": [
    { "from": "用户", "type": "偏好", "to": "TypeScript" }
  ],
  "version": 3,
  "commit_id": "cmt_abc"
}
```

### 7.2 与现有类型对齐（v0.2 新增）

| ACDB 字段/概念 | 现有类型（文件） | 对齐说明 |
| --- | --- | --- |
| `scope.agent` | `RoleProfile.agentId`（role-registry.ts） | 直接复用八成员 agentId |
| `scope.user` | `FamilyMemoryRecord.ownerId`（family-memory-engine.ts） | `"user"` 或家人 member id |
| `type=fact/preference/routine` | `MemoryKind`（同上） | E1 三类记忆即 ACDB fact 子类 |
| `version / commit_id` | `ContextVersion{version, at, mutatedBy}`（orchestration-types.ts） | 七段版本 → 资产级 commit |
| `path` 七段树 | `ContextSegment` 七键（同上） | `event_info→/events/{id}/event.md`、`role_contexts→/events/{id}/roles/{agentId}.md`、`decision_trace→/events/{id}/decisions.md`、`tool_calls→/events/{id}/tool-calls.md`、`result_data→/events/{id}/result.md`…… |
| `source` | `OpsEventSource` 五类（event-bus） | conversation 场景补充第六类或映射 human-command |
| 去重指纹 | `OpsEvent.fingerprint`（type+source+links） | 事件级去重 → 资产级指纹（scope+path+content-hash） |
| `entities/relations` | `OpsEvent.links / evidence` | 图谱输入源 |
| 高危审计 | `ToolCallRecord.approvalToken / denialReason` | 资产写入操作同样走 tool-gateway 审计 |
| 风险/人机 | `DecisionRecord.riskLevel / approvalLevel / requireHumanTakeover` | 技能沉淀与跨事件写回的审批依据 |

### 7.3 关键概念

- **ContextFS**：所有资产以路径组织，如 `/memory`、`/knowledge`、`/skills`、`/events`、`/documents`。
- **双时态**：事件发生时间（valid_from/valid_to）+ 摄入时间（ingested_at），支持历史版本。
- **分层**：L0 摘要、L1 关键事实、L2 全文、L3 原始归档。
- **Commit / Rollback**：支持快照、回滚、审计（升级自 UnifiedContext.commit）。
- **Skill**：可从对话或任务中提炼的可复用业务能力（scenario-templates 的资产化形态）。

---

## 8. 分层加载策略

| 层级 | 内容 | 用途 | Token 策略 | 对应现状件 |
| --- | --- | --- | --- | --- |
| L0 | 目录摘要、路由标签 | 快速判断相关性 | 极低 | MCPContextManager 的 system 保留位 / role-registry 元信息 |
| L1 | 关键事实、偏好、结论 | 默认注入 | 低 | FamilyMemoryEngine 记忆注入 / task_context 状态摘要 |
| L2 | 文件全文、知识正文 | 需要细节时加载 | 中 | local-knowledge-base / business_context 全量 |
| L3 | 原始事件、历史归档 | 审计、追溯、深查 | 高，按需 | UnifiedContext.archive() 快照 / LoopReport / decision_trace |

目标：相比全量注入，token 节省 60% ~ 90%（现状"4096 截断"是硬裁剪，L0-L3 是语义保真的软分层）。

---

## 9. 检索编排流程

推荐流程：

```text
用户请求 / OpsEvent
  → QueryPlanner 解析意图、目录、时间、实体
  → 目录限定召回 ContextFS（如先限定 /memory/user 或 /events/{id}）
  → 并行召回 Vector / BM25 / Graph / Temporal / Stream
  → RRF 融合
  → 时序过滤与矛盾消解
  → LLM 重排或自主调度（meta-oracle）
  → LayerLoader 按 L0-L3 组装上下文
  → 注入 Agent（八成员 think 阶段）
```

与闭环六阶段的结合点：`intake` 阶段事件指纹查询（是否历史相似事件）、`decompose` 阶段 L1 偏好/惯例注入、`decide` 阶段历史决策轨迹召回（同类型事件上次怎么处置）、`verify-archive` 阶段资产沉淀与技能提炼——**ACDB 让六阶段每一环都能"记得上次"**。

检索模式：

| 模式 | 说明 |
| --- | --- |
| 目录限定语义检索 | 先限定 `/memory/user` 等路径，再向量召回 |
| 混合检索 | BM25 + 向量 + RRF |
| 图遍历 | 实体关系扩展、多跳推理 |
| 时序检索 | 按有效期、历史版本、摄入时间过滤 |
| LLM 主动调度 | Agent 自主决定 recall/forget/archive（RuntimeScheduler） |
| 流式索引 | 增量写入，低延迟可见 |

---

## 10. API 草案

### 10.1 TypeScript SDK（项目主语言 · 首发实现）

```ts
// src/app/lib/acdb/index.ts —— 方法 camelCase，对齐家族代码风格
import { ContextDB } from "@/app/lib/acdb";

const ctx = new ContextDB({
  tenant: "yyc3-family",     // 家族工作区
  workspace: "ai-family",    // 应用
  agent: "meta-oracle",      // 八成员 agentId（role-registry 唯一事实源）
  user: "user",              // ownerId（对齐 FamilyMemoryEngine）
});

// 写入记忆（E1 extractor 语义抽取的同位升级）
ctx.remember({
  content: "用户偏好 TypeScript 严格模式",
  type: "fact",
  layer: "L1",
  path: "/memory/user/preferences/typescript.md",
});

// 召回
const result = ctx.recall({
  query: "用户偏好什么语言？",
  layers: ["L0", "L1"],
  topK: 5,
});

// 文件式操作
ctx.writeFile("/knowledge/api/auth.md", "鉴权使用 OAuth2...");
ctx.listTree("/memory/user");

// 混合检索
ctx.search({
  query: "鉴权流程",
  path: "/knowledge/api",
  mode: "hybrid",
  filters: { validAt: "2026-10-01" },
});

// 版本与回滚（升级自 UnifiedContext.commit）
const commit = ctx.commit({ message: "更新用户偏好" });
ctx.rollback(commit.id);

// 技能沉淀（scenario-templates 资产化）
ctx.upsertSkill({
  name: "code_review",
  content: "审查代码时优先检查类型安全、边界条件、错误处理。",
});
```

### 10.2 Python SDK（生态侧 · 后置）

```python
from yyc3_acdb import ContextDB

ctx = ContextDB(tenant="yyc3-family", workspace="ai-family",
                agent="meta-oracle", user="u_123")
ctx.remember(content="用户偏好 TypeScript 严格模式", type="fact",
             layer="L1", path="/memory/user/preferences/typescript.md")
result = ctx.recall(query="用户偏好什么语言？", layers=["L0", "L1"], top_k=5)
```

### 10.3 核心接口清单

| 接口 | 说明 |
| --- | --- |
| `remember` | 写入事实、情景、知识 |
| `recall` | 按查询召回上下文（分层感知） |
| `search` | 混合检索，支持路径、时间、类型过滤 |
| `writeFile` / `readFile` | 文件系统式操作 |
| `listTree` | 浏览目录树 |
| `update` / `forget` | 更新、删除、失效（遗忘可溯源，对齐 E1 source 字段） |
| `commit` / `rollback` | 版本与回滚 |
| `snapshot` | 快照 |
| `upsertSkill` | 技能沉淀 |
| `auditLog` | 审计查询（接 `tool_calls` 审计流） |

---

## 11. 性能与基准目标

参考行业公开基准，自研目标建议：

| 指标 | 目标 |
| --- | --- |
| LoCoMo 记忆准确率 | 90% |
| LongMemEval 准确率 | 90% |
| 典型召回延迟 | < 300ms，p95 |
| 目录命中延迟 | < 500ms |
| Token 节省率 | 60% ~ 90% |
| 图谱规模 | 百万级节点/边 |
| 多租户 | 租户/工作区/Agent/用户四级 |
| 可用性 | 99.9%+ |
| 可观测性 | 决策账本、调用链、审计日志、指标 |

**（v0.2 增补）YYC3 工程验收基线**（每次迭代硬门槛，对齐家族范式）：

| 验收项 | 标准 |
| --- | --- |
| tsc | 0 错误 |
| vitest | 全绿（新增模块用例密度对齐编排层 66 用例/10 文件） |
| build | OK |
| dev 3220 冒烟 | HTTP 200 |
| 网络请求 | 默认路径全程零外发（本地优先红线） |
| 绿池 | 十应用 25,242/0 不可破；ai-family 全量维持 2,910/0 只增不减 |

注意：不同项目测试模型、场景、数据集不同，基准数值仅供相对参考。

---

## 12. 工程化与生态兼容

部署方式：本地（首发形态：浏览器内 IndexedDB，本地优先）→ Docker → Kubernetes → SaaS → BYOC / 私有化。

Agent 生态：LangChain、LlamaIndex、LangGraph、CrewAI、Claude Code、Codex、Cursor、MCP、零代码 Proxy 接入。**家族内部接入顺序**：ai-family SDK 直连（首发）→ `mcp-bridge` 挂载 MCP 工具（第二阶段）→ gateway 统一通道（跨应用，第三阶段）。

SDK：TypeScript / JavaScript（首发，家族主语言）、Python、Go、Java、REST / HTTP API。

可观测性：决策账本（decision_trace 扩展）、Web Studio（FamilyMemoryPanel 升级为 ACDB 面板：目录树浏览 + 版本 diff + 审计流）、调用日志、审计日志、内存状态监控、图可视化、指标监控。

---

## 13. 安全与合规

- **多租户隔离**：租户 / 工作区 / Agent / 用户（scope 四级）。
- **权限模型**：ABAC，支持目录级、资产级、操作级——**继承 role-registry L0-L3 分级与 tool-gateway 白名单鉴权，高危写操作（批量 forget / rollback / skill 发布）沿用 approvalToken 二次鉴权**。
- **审计**：读写、检索、更新、回滚全链路记录（扩展 `tool_calls` 审计流）。
- **版本与留存**：快照、历史版本、TTL、留存策略（E1 的 200 条淘汰 → 按 weight/lastSeenAt/layer 分级留存）。
- **加密**：传输加密、静态加密、密钥管理（`crypto-vault.ts` 可复用）。
- **本地优先**：家庭隐私数据（偏好、生日、日程）默认不出本机；云端同步为显式 opt-in。
- **协议合规**：自研主项目 Apache 2.0；依赖优先 Apache 2.0 / MIT；谨慎引入 AGPLv3 代码，避免商用衍生合规风险。

---

## 14. 选型映射：自研模块参考

| 核心需求 | 自研模块 | 优先参考 | 次选 |
| --- | --- | --- | --- |
| 统一管理代码/知识/技能，可视化可审计 | ContextFS | OpenViking | Cognee |
| 快速接入，最低成本增加用户记忆 | MemoryCore | Mem0 | Hindsight |
| 事实有时效性，需要历史版本追溯 | TemporalGraph | Zep / Graphiti | Cognee |
| 构建长生命周期自主 Agent | RuntimeScheduler | Letta | Mem0 + 自定义调度 |
| 多源企业数据，需要关系推理 | GraphCore | Cognee | Zep |
| 高并发低延迟，纯开源无协议限制 | StreamIndex | Hindsight | Mem0 |
| 团队级协作，技能沉淀与资产化 | Governance / SkillStore | TencentDB Agent Memory | OpenViking |

---

## 15. 自研路线图（衔接 YYC3 E 系列）

> 立项建议：作为 ai-family 下一演进项 **E5**（ACDB 上下文/记忆系统），按下列四档拆分为 E5a-E5d 子项，每子项独立走「八要素规划 → 代码落地 → 闭环验证 → 审核报告落地标记」闭环，逐档守住 §11 验收基线。

### MVP（建议 E5a · 复用度最高档）

- ContextFS 目录树（七段 → 路径化）
- **持久化落 IndexedDB**（`yyc3_ai_family` v5→v6，新增 `acdb_*` object stores；顺带完成 MCPContextManager 注释中"Phase 2E 迁移 IndexedDB"的欠账）
- 向量检索 + BM25（本地优先：内嵌轻量索引，无外部服务依赖）
- L0/L1/L2 分层加载
- TypeScript SDK + 基础审计日志
- FamilyChat / FamilyMemoryPanel 首个消费方接入

### V1（E5b）

- 事实提取与增量写入：`extractor` 注入位接语义抽取（LLM/本地小模型，规则式保留为兜底）
- 双时态图谱（valid_from/to + 矛盾检测雏形）
- 多租户与 ABAC 细化（tenant 维度 + 目录级策略）
- Commit / Rollback（资产级版本）
- Web Studio 基础可视化（ACDB 面板）

### V2（E5c）

- 图推理与本体生成（entities/relations 从 OpsEvent.links 起步）
- 技能沉淀 SkillStore（闭环成功校验 → 技能提炼）
- 自进化：去重、合并、冲突解决、时效更新
- 混合检索 + RRF + LLM 重排
- MCP / Proxy 接入（mcp-bridge 挂载）

### V3（E5d 及以后）

- LLM 自主内存调度（RuntimeScheduler：六阶段模板驱动 → meta-oracle 自主计划）
- 多 Agent 协作与资产共享（comic-drama 工作记忆接入；`@yyc3/acdb` 共享包立项）
- 企业级留存、合规、审计强化
- 百万级图谱与高并发低延迟
- 生态插件市场

---

## 16. 结论

自研版 AI Agent 上下文/记忆系统不应押注单一范式，而应构建：

**以 ContextFS 为统一入口，MemoryCore、TemporalGraph、GraphCore、StreamIndex 可插拔，RuntimeScheduler 负责自主调度，Governance 负责企业治理的上下文数据库（ACDB）。**

结合 YYC3 现状的分层判断：

- **短期落地（E5a/MVP）**：优先做文件系统化 + IndexedDB 持久化 + 分层加载 + 混合检索——把七段上下文与 E1 记忆从"内存态/localStorage"升级为持久资产。
- **中期竞争力（E5b/E5c）**：补时序图谱、图推理、自进化、多租户——治理骨架已行业领先，补齐记忆内核即可对齐 TencentDB Agent Memory 路线。
- **长期壁垒（E5d+）**：统一上下文资产、企业级治理、多 Agent 协作（十应用家族共享 `@yyc3/acdb`）、生态兼容。
- **最终目标**：从"记忆插件"升级为"Agent 基础设施"——让 AI Family 的八位家人真正**记得这个家庭的每一天**，并让每次闭环处置都成为可复用的家族资产。

---

## 附录 A：现有工程件路径索引（分析依据）

| 工程件 | 路径（相对 `apps/yyc3-ai-family/`） |
| --- | --- |
| Agent 类型 / 基类 / 编排器 | `src/app/lib/agent/{agent-types,agent-base,agent-orchestrator}.ts` |
| 八成员实现 | `src/app/lib/agent/agents/{meta-oracle,sentinel,prophet,thinker,master,bolero,navigator,creative}-agent.ts` |
| 闭环编排层（9 文件） | `src/app/lib/agent/orchestration/{closed-loop-orchestrator,unified-context,event-bus,role-registry,tool-gateway,human-approval,resilience,scenario-templates,orchestration-types}.ts` |
| MCP 层 | `src/app/lib/mcp/{mcp-server,mcp-bridge,mcp-context,mcp-tools-builtin,mcp-types}.ts` |
| RBAC | `src/app/lib/rbac/{engine,schema,index}.ts`、`src/app/store/slices/rbac-slice.ts` |
| E1 记忆引擎 | `src/app/lib/family-memory-engine.ts`（方案：`docs/YYC3-AI-Family-演进实施/E1-家人长期记忆-实施方案.md`） |
| E3 触发器引擎 | `src/app/lib/family-automation-engine.ts` |
| 统一本地存储 | `src/app/lib/yyc3-storage.ts`（IndexedDB `yyc3_ai_family` v5） |
| 云端数据层 | `src/database/`（ConnectionManager/ConnectionPool/QueryCache/SlowQueryMonitor 等） |
| 知识库雏形 | `src/app/lib/{local-knowledge-base,hotel-knowledge-base}.ts` |
| 记忆面板 / 对话 | `src/app/modules/ai-family/components/{FamilyMemoryPanel,FamilyChat}.tsx` |
| 编排层测试（66 用例） | `src/app/__tests__/lib/orchestration-*.test.ts` |
| 应用拆分报告 | `SPLIT-REPORT.md`（appId、端口、命名空间） |
| 家族定位与审核 | `../../docs/YYC3-应用拆分-提示词闭环/审核报告/YYC3-审核报告-ai-family.md` |

（完）
