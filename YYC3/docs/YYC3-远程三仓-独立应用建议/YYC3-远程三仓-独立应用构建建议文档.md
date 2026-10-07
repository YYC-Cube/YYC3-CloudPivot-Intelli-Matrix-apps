---
@file: YYC3-远程三仓-独立应用构建建议文档.md
@description: YYC³ 远程三仓（0379-World / MiniMax-H3 / AI-Family-Comic-Drama）复用本地七应用工程构建独立控制台应用的分析与设计建议
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: proposal
@tags: [远程三仓, 独立应用, 复用架构, 控制台, 0379-World, MiniMax-H3, Comic-Drama]
@trace_id: YYC3-REMOTE-REUSE-20261007-001
---

# YYC³ 远程三仓 · 复用七应用工程构建独立应用建议文档

> **YanYuCloudCube · YYC³ Family** —— 让远程生产系统拥有与本端同构的控制面，让每一次对接有据可验。
> 本文档是「远程三仓 → 三大独立控制台应用」构建工程的**建议方案权威来源**（Single Source of Proposal Truth）。
> 声明：YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标。

---

## 目录

- [一、背景与双端盘点](#一背景与双端盘点)
- [二、三条关键纽带（复用的核心理由）](#二三条关键纽带复用的核心理由)
- [三、总体设计](#三总体设计)
- [四、逐应用分析与设计](#四逐应用分析与设计)
- [五、横向复用清单（跨三应用）](#五横向复用清单跨三应用)
- [六、实施路径（P0-P6）](#六实施路径p0-p6)
- [七、验收闭环与量化标准](#七验收闭环与量化标准)
- [八、风险与边界](#八风险与边界)
- [九、附录](#九附录)

---

## 一、背景与双端盘点

### 1.1 本端：七应用工程已沉淀的可复用资产

`YYC3/apps/` 七应用（ai-family 3220 / monitor 3221 / ops 3222 / dev 3223 / admin 3224 / music 3225 / ai-assistant 3226）已完成拆分、终审、生产上线（3620-3626，launchd 常驻），全家族 **18,914 测试 / 0 失败、tsc 全 0、build 全过**。可直接复用的资产分四层：

| 层 | 资产 | 位置（已核验） | 复用方式 |
|----|------|---------------|---------|
| **工程骨架** | React 19 + Vite 8 + Tailwind 4 + Zustand + Hash 路由 + 懒加载分包 | 各应用 `src/app/` | 整仓克隆→裁剪→改身份（拆分工程 P0-P1 流程原样可用） |
| **通用能力件** | Mock 登录（`lib/supabaseClient.ts`）、AI 浮窗（`modules/shared/AIAssistant.tsx`）、RBAC（`lib/rbac/`，八角色×路由×命令矩阵）、i18n zh/en、PWA+SW、Capacitor 配置位 | 各应用 | 三大能力适配提示词（总纲第五章）直接套用 |
| **演进真实件** | RAG（ai-assistant `lib/rag/` 含 embedding-provider 升级位）、MCP 工具层（dev `lib/mcp/`）、Prometheus 适配器（monitor `lib/prometheus-adapter.ts`）、Docker 只读观测（ops `lib/docker-observer.ts`）、曲库扫描（music `lib/library-scanner.ts`）、家人记忆+语音管线（ai-family `lib/family-memory-engine.ts`、`lib/family-voice-engine.ts`、`workers/whisper-worker.ts`） | 各应用 lib/ | 作为**对接件**连接远程真实能力 |
| **方法论与标准件** | 提示词核心闭环八要素、附录 E 27+ 条范式、十项量化验收、第九章标准件（README 徽章/顶图/全端 Logo/社区四件套）、launchd 部署形态、`deploy/server.mjs` 反代先例（Ollama :11434 实测真连） | `YYC3/docs/YYC3-应用拆分-提示词闭环/` | 全量迁移到本轮工程 |

### 1.2 远端：三仓档案（来源：YYC-CUBE-HUB.html / YYC3-Cube-APP-HUB.html 远程概述 + 本地文档快照）

| 仓 | 定位 | 技术栈 | 成熟度 | 门户 |
|----|------|--------|--------|------|
| **YYC3-0379-World**（v2.3.0 stable） | 全链路 AI 模型网关与智能协同平台：OpenAI 兼容统一 API（chat/embeddings/rerank）、Model Registry、Canary/Shadow 热切换、MCP 工具生态、RAG 知识库、五高五标五化五维 | FastAPI + Python 3.11 + PostgreSQL 15 + Redis 7 + Docker；生产链路 ECS Traefik v3 → NAS 网关 :8000 → DGX 双机推理池 | **生产级**：api.0379.world 三能力全绿，400 pytest，CI 六 job，17 项自检 | api.0379.world |
| **YYC3-MiniMax-H3**（v2.5.0） | MiniMax-H3 数字人/视频生成模型的 M4 Max 128GB（MPS）本地生产线：batch_ref2va 批量生成 → SyncNet 口型评分 → 人工精评 → 分析 → Seed 回写五步闭环；manifest.json 单一事实源 | Python + PyTorch MPS + vendor/DiffSynth-Studio；可视化层规划 Ref2VA 管理面板（ECharts）+ Vite 6 工作台（React 19 / Hono BFF 单端口） | **流水线可用**：91 提交，CI+Pages 双流水线，22 篇指南 | h3.yyc3.top |
| **YYC3-AI-Family-Comic-Drama**（v1.0.0，即「AI Family·漫剧」，原英文名） | 工业化漫剧生产系统：8 位拟人 Agent 以 ReAct-C 九步闭环驱动「小说→分镜→图像→视频→成片→运营」六阶段全链路；北极星=90 天 3 集、≤2 元/集、一致性 ≥80%；可行性论证 88.4/100 | Python 3.11（Agent 编排）+ Next.js（控制端）+ FastAPI + Milvus 2.4.5 + Redis Stream A2A + ComfyUI/SDXL/Flux + MiniMax-H3/SyncNet 工具网关；硬件双 DGX Spark GB10（RoCE 互备）+ Mac M4 + NAS | **主仓活跃**（86 提交，G0~G4 门禁过、G5 进行中）；四个子模块仓（Comic-0379-world 底座层 / Comic-ai-agent-archive 编排层 / Comic-ai-manju-studio 业务层 / Comic-minimax-h3 能力组件层）为脚手架占位 | agent.yyc3.top |

> 命名澄清（防混淆，本轮最重要的一条边界）：
> ① 远端 **YYC3-AI-Family-Comic-Drama（漫剧生产系统）** ≠ 本端 `yyc3-ai-family` 应用（家人智能中枢）——二者是**八人格同源的两个域**（详见第二章）；文档与代码注释中一律用全称区分。
> ② 远端 **YYC3-MiniMax-H3（数字人生产线主仓）** ≠ **YYC3-Comic-minimax-h3（漫剧能力组件层子仓）**——前者是独立生产线，后者是漫剧四子仓之一；数字人工作台对接前者，漫剧工场经主仓编排间接使用后者。

### 1.3 问题的本质

三个远程仓的共同缺口不在业务后端（0379-World 已生产级、MiniMax-H3 流水线可用、漫剧主仓有完整编排规划），而在**面向人的统一控制面**：0379-World 缺少网关管控台 UI（治理全靠 API 与自检脚本），MiniMax-H3 的可视化层（面板+工作台）尚在"A 数据桥 → B 控制台 → C 插件生态"路线的推进中，漫剧六阶段生产缺少统一驾驶舱。而本端七应用恰好是**成熟的前端控制面工厂**——骨架、能力件、方法论、部署形态全部现成。

**因此本建议的核心主张：不重写远程业务后端，不 fork 远程代码；以"完全源码复用"克隆 YYC³ 前端骨架，为每仓构建一个独立控制台应用（控制面），通过已验证的对接通道连接远程真实能力，远程仓保持唯一真源。**

---

## 二、三条关键纽带（复用的核心理由）

### 纽带一：八位家人同源 —— ai-family 骨架即漫剧编排监控面

漫剧编排层的 8 位拟人 Agent：**元启·天枢（决策中枢）/ 言启·千行（意图路由）/ 语枢·万物（数据分析）/ 预见·先知（趋势预测）/ 创想·灵韵（创意润色）/ 格物·宗师（质量校验 ≥80）/ 智云·守护（安全审计）/ 知遇·伯乐（个性推荐）**——与本端 ai-family 首页钟表轮盘的八位家人（言启·千行 / 语枢·万物 / 预见·先知 / 千里·伯乐 / 元启·天枢 / 智云·守护 / 格物·宗师 / 创想·灵韵）**七个全同、一个近义**（千里·伯乐 ↔ 知遇·伯乐，落地时统一为远端正名）。

这意味着 ai-family 的八家人轮盘 UI、成员详情抽屉、记忆引擎、E3 自动化触发器**在语义上就是漫剧 Agent 编排的原生前端**：轮盘从"家人状态"切换为"Agent 工位状态"，抽屉从"家人记忆"切换为"Agent 上下文与任务"，E3 触发器范式直接承接 G0~G5 门禁自动化提醒。这是三仓中复用度最高、最惊艳的一条。

### 纽带二：OpenAI 兼容网关 —— 七应用 AI 浮窗的"Mock → 真连"通道

本端七应用的 provider 底座（`store/slices/provider-slice.ts` 智谱/DeepSeek/Ollama 三预设 + `inference-engine.ts` Ollama/WebGPU + `connection-test-engine.ts`）目前以 Ollama 反代为唯一真连通道（127.0.0.1:11434）。0379-World 提供 **OpenAI 兼容统一 API**（chat: deepseek-v4-flash / embeddings 1024 维 / rerank，响应头 `X-YYC3-Upstream` 契约）——在 provider-slice 新增第四预设「YYC³ Gateway (0379-World)」即可让**十个应用（7 旧 + 3 新）的 AI 浮窗全部真连同一网关**，一次对接、全家族受益。这同时激活 ai-assistant `lib/rag/embedding-provider.ts` 的云端升级位（预设已留好：接口形态同 OpenAI embeddings）。

### 纽带三：观测与运维件同构 —— 对接件无需新建

| 远端能力 | 本端现成对接件 | 对接方式 |
|---------|---------------|---------|
| 0379-World 的 prometheus-fastapi-instrumentator 指标 | monitor `lib/prometheus-adapter.ts`（Exposition 解析/toExposition 导出，`/prometheus` 页已上线） | 换 metrics URL 即用 |
| 0379-World 的 MCP 工具生态 | dev `lib/mcp/` 七件（url-guard 安全闸 + Inline/HTTP 双传输 + JSON-RPC + 内置 Server） | HTTP 传输直连网关 MCP 端点 |
| MiniMax-H3 的批次 manifest.json 单一事实源 | music `lib/library-scanner.ts`（清单扫描→报告卡范式） | 扫描器范式改造成批次扫描 |
| MiniMax-H3 的数字人语音链路 | ai-family E2 语音管线（WebSpeech + Whisper WebGPU 全离线） | TTS 供数字人配音候选、Whisper 供口型校对的转写侧 |
| 0379-World 部署形态（Traefik→网关→推理池） | `deploy/server.mjs` 反代先例 + launchd 常驻 + ops `lib/docker-observer.ts` | 反代目标从 Ollama 换为网关；容器观测复用 |

---

## 三、总体设计

### 3.1 设计原则（四条，全部承袭拆分工程既有纪律）

1. **完全源码复用，确保独立**：每应用从骨架模板整仓克隆→裁剪→改身份，不建运行时共享依赖（与七应用同构；跨应用策略同步走 RBAC schema 同构的导出/导入 JSON）。
2. **控制面不侵入真源**：新应用只读消费远程 API/文件，不复制远程业务代码；远程仓保持唯一真源，本地异常可整仓重建（家族故障恢复原则）。
3. **有门、有脑、有治、有证**：登录页 + AI 浮窗必带 + RBAC 门卫 + 测试/覆盖率门槛，四者一个不少（七应用合格线原样继承）。
4. **Mock 降级链先行**：远端不可达时降级样例数据+模拟徽标（先例：ops `/docker` 页"Electron 桥探测否则样例+模拟徽标"），控制台永不白屏。

### 3.2 应用位规划

| # | 目录名 | 品牌名（对外） | appId | dev 端口 | 生产端口 | 存储命名空间 | 骨架模板 | 承接远端仓 |
|---|--------|--------------|-------|---------|---------|-------------|---------|-----------|
| 8 | `yyc3-gateway` | **YYC³ Gateway · 0379-World 控制台** | com.yyc3.app.gateway | 3227 | 3627 | `yyc3:gateway:*` | monitor（观测型）+ admin 管控件 | YYC3-0379-World |
| 9 | `yyc3-digital-human` | **YYC³ Digital Human · MiniMax-H3 工作台** | com.yyc3.app.digital-human | 3228 | 3628 | `yyc3:digital-human:*` | music（媒体资产型）+ ops 观测件 | YYC3-MiniMax-H3 |
| 10 | `yyc3-comic-drama` | **YYC³ Comic Drama · 言启象限漫剧工场** | com.yyc3.app.comic-drama | 3229 | 3629 | `yyc3:comic-drama:*` | ai-family（八家人人格同源） | YYC3-AI-Family-Comic-Drama（含四子仓） |

端口 3227-3229 / 3627-3629 顺延现有段位；launchd plist 命名沿用 `com.yyc3.app.<name>.server.plist`；品牌视觉统一 YanYuCloud（禁止引入旧 CP-IM 命名）。

### 3.3 家族全景关系图

```mermaid
flowchart LR
    subgraph LOCAL["本端 YYC3/apps（React 19 控制面家族）"]
        subgraph EXISTING["既有七应用 3220-3226 / 3620-3626"]
            AF["yyc3-ai-family<br/>八家人·记忆·语音·自动化"]
            MO["yyc3-monitor<br/>prometheus-adapter"]
            AD["yyc3-admin<br/>RBAC 定义者"]
            AS["yyc3-ai-assistant<br/>RAG·embedding 升级位"]
            DV["yyc3-dev<br/>MCP 工具层·Agent"]
            OP["yyc3-ops<br/>docker-observer"]
            MU["yyc3-music<br/>library-scanner·播放器"]
        end
        subgraph NEW["本轮新增三应用 3227-3229 / 3627-3629"]
            GW["yyc3-gateway<br/>0379-World 控制台"]
            DH["yyc3-digital-human<br/>MiniMax-H3 工作台"]
            CD["yyc3-comic-drama<br/>漫剧工场"]
        end
    end
    subgraph REMOTE["远端 YYC-Cube 仓（唯一真源）"]
        W3["YYC3-0379-World<br/>API 网关 · api.0379.world"]
        H3["YYC3-MiniMax-H3<br/>数字人产线 · M4 MPS"]
        CDR["YYC3-AI-Family-Comic-Drama<br/>漫剧主仓 + 四子仓"]
    end
    GW -->|"OpenAI 兼容 API · Registry · metrics · MCP"| W3
    AS -.->|"embeddings 云端升级位"| W3
    DV -.->|"MCP HTTP 传输"| W3
    MO -.->|"Prometheus 抓取"| W3
    DH -->|"manifest.json · 批次产物"| H3
    AF -.->|"E2 语音 ↔ 配音/口型校对"| H3
    CD -->|"编排 SSE(A2A) · 门禁 G0-G5 · 六阶段"| CDR
    AF ==>|"八家人人格同源（纽带一）"| CD
    OP -.->|"容器/进程观测"| H3
```

---

## 四、逐应用分析与设计

> 每应用设计均按总纲第六章提示词结构展开：现状分析 → 保留/裁剪 → 路由规划 → AI 浮窗专属化 → 对接设计 → 验收追加项 → 演进路线。

### 4.1 yyc3-gateway ← YYC3-0379-World（第 8 应用）

**现状分析**：远端已是生产级网关，但管控全靠 API 与 `health-full.sh` 脚本；需要一个可视化控制台覆盖「总览 → 模型 → 流量 → 知识库 → 治理」五域。骨架选 monitor（观测同构，prometheus-adapter 现成）+ 回移 admin 的 ConfigGitCard（配置 Git 历史范式契合 Model Registry 变更审计）。

**路由规划（8 条）**：

| 路由 | 页面 | 数据源 | 降级 |
|------|------|--------|------|
| `/` | GatewayOverview 网关总览 | `/health-full` 17 项自检 + 上游状态（X-YYC3-Upstream） | 样例快照+模拟徽标 |
| `/models` | ModelRegistry 模型注册表 | Registry API（心跳 Token 只读展示） | 静态清单 |
| `/traffic` | TrafficMetrics 流量观测 | prometheus-adapter → backend_requests/TTFT/rollback 三指标 | 内置样例 Exposition |
| `/playground` | Playground 对话调试 | OpenAI 兼容 chat（deepseek-v4-flash） | 浮窗 Mock 内核 |
| `/embeddings` | EmbeddingLab 向量实验室 | embeddings 1024 维 + rerank 冒烟 | 本地哈希嵌入对照（复用 RAG 本地层） |
| `/knowledge` | KnowledgeBase RAG 知识库 | 网关 RAG API；本地兜底=ai-assistant lib/rag | IndexedDB 本地向量库 |
| `/canary` | CanaryBoard 灰度看板 | Canary/Shadow 状态只读（2min 失败≥5 自动回退事件流） | 事件样例 |
| `/settings` | 系统管理（9 分区精简版） | 本地 | — |

**AI 浮窗专属化**：10 命令（网关状态总览/模型路由诊断/配额用量报告/灰度切换预检/知识库问答/向量冒烟/重排调优建议/上游健康巡检/告警静默/日志检索）+ 5 预设（晨间网关简报/故障复盘/容量规划/新模型接入评估/运维周报）。

**对接设计**：`deploy/server.mjs` 扩展反代 `/api/gw/* → http://<NAS>:8000`（复用 Ollama 反代的按请求读盘+capability 守卫形态，公网则指向 api.0379.world）；provider-slice 增「YYC³ Gateway」预设（baseUrl OpenAI 兼容，模型默认 deepseek-v4-flash）——**此预设回移七应用属横向红利（见 5.3）**。

**验收追加项**：X-YYC3-Upstream 头透传断言；降级链三级测试（真连→样例→Mock）；Canary 事件流只读（UI 无切换写操作，写操作留 E2）。

**演进路线**：E1 Registry 管控页（心跳/纳管/防伪造状态可视化）→ E2 Canary 切换台（半自动热切换 UI，对接远端既有闭环）→ E3 配额与调用方看板 → E4 MCP 市场页（与 dev 工具层注册表互通）。

### 4.2 yyc3-digital-human ← YYC3-MiniMax-H3（第 9 应用）

**现状分析**：远端五步闭环流水线可用、manifest.json 单一事实源齐备，缺口正是其路线图的「A 数据桥 → B 控制台」段。骨架选 music（媒体资产浏览同构：曲库扫描→批次扫描、CoverFlow→成片墙、播放器→视频预览）+ ops 的进程/容器观测件（MPS 推理进程健康）。

**路由规划（8 条）**：

| 路由 | 页面 | 数据源 | 降级 |
|------|------|--------|------|
| `/` | ProductionLine 产线总览 | manifest.json（批次/状态/Seed 分布） | 内置样例 manifest |
| `/batches` | BatchExplorer 批次浏览器 | library-scanner 范式改造：扫描 output_batchXX（视频+评分+帧） | 内置 28 项样例（对齐 music 先例） |
| `/scores` | LipSyncBoard 口型评分台 | score_lipsync SyncNet 双后端评分 | 报告样例 |
| `/review` | ReviewStudio 人工精评工作台 | report_batchXX.md + 帧对比（复用 music 封面流交互） | — |
| `/seeds` | SeedVault Seed 库 | update_seed_list 最优回写记录 | 静态清单 |
| `/prompts` | PromptWorkshop 提示词工坊 | 提示词模板库（远端 docs/legacy 模板结构化） | CRUD 本地持久化（对齐 ai-assistant Prompt 库范式） |
| `/engine` | EngineHealth 引擎健康 | M4 MPS 显存/推理进程（docker-observer 范式只读） | 模拟徽标 |
| `/settings` | 系统管理 | 本地 | — |

**AI 浮窗专属化**：10 命令（批次状态总览/口型评分解读/Seed 推荐/生成排期/失败根因/提示词优化/显存预估/成片导出/精评清单/引擎巡检）+ 5 预设（晨间产线简报/批次复盘/提示词工作坊/产能周报/一致性诊断）。

**对接设计**：数据桥 V1 = 静态读取 manifest.json 与批次产物目录（本机同盘，`lib/` 文件桥即可）；V2 = Hono BFF SSE 实时回传（远端既有 Phase 2 规划，前端用 SSE 订阅，同漫剧工场通道形态）。**语音联动**：ai-family E2 管线 TTS 产出候选配音音频 → 数字人驱动输入；SyncNet 校验转写用 Whisper 本地层——件级复用不新建。

**验收追加项**：manifest 契约测试（schema 快照）；视频资产懒加载不进主包（对齐 whisper-worker 独立 chunk 先例）；大资产外部化（模型权重不进仓——远端既有策略，前端同样只引用产物）。

**演进路线**：E1 数据桥（manifest→看板全打通）→ E2 精评闭环 UI（评分→精评→Seed 回写状态机）→ E3 批次自动化（复用 ai-family E3 触发器引擎范式：时间/事件/阈值触发批量生成）→ E4 插件生态位（远端 C 阶段对齐：新模型管线插件注册）。

### 4.3 yyc3-comic-drama ← YYC3-AI-Family-Comic-Drama（第 10 应用 · 旗舰）

**现状分析**：漫剧主仓有完整四层架构与 G0~G5 门禁，控制端规划为 Next.js；四个子仓为脚手架占位。本应用的差异化定位：**用 ai-family 骨架提供"家人感"的统一驾驶舱**（纽带一），Next.js 控制端留作远端主仓自己的交付形态，二者不冲突（本应用是本地控制面，非门户替代）。骨架=ai-family 整体（轮盘/抽屉/记忆/语音/自动化/PWA 全套），是三应用中裁剪量最小、语义契合度最高的一版。

**路由规划（10 条）**：

| 路由 | 页面 | 数据源 | 与 ai-family 的关系 |
|------|------|--------|--------------------|
| `/` | WheelOfEight 八 Agent 工位轮盘 | 编排层状态（A2A 事件聚合） | 钟表轮盘直接改造：家人→Agent 工位（人格名统一为远端正名） |
| `/pipeline` | SixStagePipeline 六阶段流水线 | 小说→分镜→图像→视频→成片→运营 各段进度 | 新页 |
| `/agents/:id` | AgentDrawer Agent 详情 | 该 Agent 的 ReAct-C 九步轨迹、上下文、任务队列 | 家人抽屉改造（记忆→工作记忆） |
| `/gates` | GateBoard 门禁看板 | G0~G5 门禁状态与徽章（对齐远端 README 徽章口径） | 新页；E3 自动化提醒承接 |
| `/storyboard` | StoryboardDesk 分镜台 | 分镜产物（图/文/镜号） | 复用 GrowthMemory 相册交互范式 |
| `/consistency` | ConsistencyLab 一致性抽检 | 一致性 ≥80% 指标流 + 抽检对比 | 新页 |
| `/cost` | CostLedger 成本台账 | 单集 ≤2 元核算（生成调用/算力时长折算） | 新页 |
| `/northstar` | NorthStarDashboard 北极星看板 | 90 天 3 集里程碑 / 可行性 88.4 指标 | 新页（monitor 巡检看板范式） |
| `/deliverables` | DeliverableVault 成片库 | 样片/成片资产 | music 播放器件回移 |
| `/settings` | 系统管理 | 本地 | — |

**AI 浮窗专属化**：10 命令（制作进度总览/六阶段瓶颈分析/Agent 协同健康/门禁状态/单集成本核算/一致性抽检/分镜质量评审/交付清单/运营数据解读/北极星跟踪）+ 5 预设（晨间开工简报/单集复盘/周会汇报/风险预警/样片冲刺看板）。八家人 Mock 词表直接继承 ai-family（人格同名，零改造成本）。

**对接设计**：编排事件订阅 = SSE（Redis Stream A2A 的前端投影，与 digital-human V2 同通道形态；SSE 不可达时轮询快照→样例数据三级降级）；四子仓状态页（底座/编排/业务/组件层各一张只读卡，数据源为各仓 CI badge 与 manifest，脚手架期显示"占位"态——诚实呈现而非mock成真）；门禁自动化 = ai-family E3 触发器引擎范式（G 门禁状态变更→浮窗提醒→工单）。

**验收追加项**：人格名与远端编排层逐字一致断言；六阶段状态机测试；北极星指标口径与远端 README 徽章一致断言；脚手架子仓"占位态"不得伪装为在线态（防假绿，对齐范式"写后即验"精神）。

**演进路线**：E1 制作总览驾驶舱（轮盘+六阶段+门禁三页先行）→ E2 Agent 轨迹时间线（A2A SSE 全量回放）→ E3 成本与北极星量化闭环 → E4 交付物库与运营反哺环（S5→S1 数据反哺的可视化）。

---

## 五、横向复用清单（跨三应用）

### 5.1 骨架克隆映射（P0 一次性）

| 新应用 | 克隆源 | 裁剪要点 | 回移件 |
|--------|--------|---------|--------|
| yyc3-gateway | yyc3-monitor | 删 monitor 业务 8 路由，保留 Layout/登录/浮窗/RBAC/i18n/PWA/deploy | admin ConfigGitCard（Registry 审计）；ai-assistant lib/rag（知识库页兜底） |
| yyc3-digital-human | yyc3-music | 删音乐业务路由，保留播放器/CoverFlow/扫描器骨架 | ops lib/docker-observer（引擎健康页）；ai-assistant PromptLibraryPage 范式 |
| yyc3-comic-drama | yyc3-ai-family | 删酒店/通讯等无关子页，保留轮盘/抽屉/记忆/语音/自动化/SW/Capacitor | music 播放器件（成片库）；monitor 巡检看板范式（北极星页） |

> 裁剪纪律承袭附录 E 既有范式：rsync 排除锚定（范式 1 系）、大资产按域归属复制不误带（monitor 轮 134MB 曲库教训）、Mimosa hook 下测试文件必须 Read+Write 分发禁 cp、品牌涟漪三类清单（范式 26）。

### 5.2 三大能力适配（P2，逐应用）

- **登录页**：品牌「YYC³ <品牌名>」+ 命名空间 `yyc3:<app>:*`；Mock 身份边界照旧（生产档案 §四口径）。
- **AI 浮窗**：每应用 10 命令 + 5 预设（各应用专属集见第四章）；浮窗底座接 provider 新预设后默认走网关真连，不可达回落 Ollama → Mock（三级降级链，capability 守卫）。
- **系统管理**：统一精简为 9 分区/5 页（对齐 ai-family 先例）；RBAC 全量继承（八角色一致 + `AUTH_ROLE_MAP[""]→super-admin` fail-open + fallback=各应用首页级路由 + `/rbac` 导入页，i18n 键命名空间 `gw.* / dh.* / cd.*` 对齐 `prom.*` 先例）。

### 5.3 七应用横向红利（本轮的家族级增值，建议同步执行）

1. **provider 第四预设「YYC³ Gateway」**：写入七应用 provider-slice（与三新应用同构分发），全家族浮窗即刻具备网关真连能力——这是把"Mock 家族"升级为"真连家族"的最低成本路径。
2. **ai-assistant RAG 云端实测**：embedding-provider 的 OpenAI 兼容预设指向网关 embeddings，十文档基准从"词法哈希"升级为真语义嵌入的实测机会（阈值自动收紧逻辑已就位）。
3. **monitor `/prometheus` 页**：metrics 源增加网关上游，观测面从样例转真连。

### 5.4 标准件与部署（P5-P6，逐应用）

第九章标准件 6 项全量（README 三行徽章 + 顶图 yyc3-matrix.png + 插图 + 全端 Logo yyc3-icons + 社区四件套 + 检查单）；CHANGELOG/SPLIT-REPORT 模板沿用；部署 = `pnpm build && node deploy/server.mjs` + launchd plist（KeepAlive + RunAtLoad），上线后按生产档案 §四边界复核（0.0.0.0 反代认证、Mock 身份边界）。

---

## 六、实施路径（P0-P6）

对齐总纲第七章七阶段，每阶段出口即下一阶段闸门；执行序建议 **gateway → digital-human → comic-drama**（由易到难、由已生产级到脚手架占位，与远端成熟度同序）：

| 阶段 | 内容 | 出口标准 | 预估 |
|------|------|---------|------|
| P0 | 克隆+身份（目录/appId/端口 3227/3627/存储/品牌/标准件位） | dev HTTP 200 + 标题品牌正确 | 0.5 天 |
| P1 | 裁剪+回移（路由表替换、跨域件按 5.1 映射回移、隔离 grep=0） | tsc 0 + 保留测试全绿 | 1-2 天 |
| P2 | 三大能力适配（登录/浮窗命令集/RBAC 注册+数量断言同步/i18n） | 浮窗命令逐字一致断言 + rbac 测试过 | 1 天 |
| P3 | 对接层（反代/数据桥/SSE + 三级降级链 + 契约测试） | 降级链三级测试绿 | 2-3 天 |
| P4 | 正身页开发（各应用路由表全量落地） | 页面全可达 + 专属验收项过 | 3-5 天/应用 |
| P5 | 测试与量化（新增测试、覆盖率实测锁门槛、品牌残留 grep 清零） | 十项量化指标表填毕 | 1-2 天 |
| P6 | 验收报告 + launchd 上线 + 总纲附录 E 回写 | 生产 362x=200 + 报告归档 | 0.5 天 |

**里程碑排序建议**：先做 **5.3 横向红利第 1 项**（provider 第四预设，半天级）——它让后续三应用的浮窗从第一天生起就是真连的，也验证网关连通性，等于把 P3 的最大风险前置消化。

---

## 七、验收闭环与量化标准

继承十项量化验收（tsc 0 / vitest 0 失败 / build OK / dev 200 / 覆盖率实测向下取整锁门槛 / 隔离 grep=0 / 残留 grep=0 / 标准件 6-6 / 报告归档 / launchd 生产 200），追加三应用专属项：

| 应用 | 专属验收项 |
|------|-----------|
| gateway | X-YYC3-Upstream 透传断言；Canary 只读边界；17 项自检结果可视映射 |
| digital-human | manifest schema 快照契约；视频资产独立 chunk；模型权重零入库 |
| comic-drama | 人格名逐字一致；六阶段状态机测试；脚手架子仓占位态不伪装在线 |

**执行纪律**（承袭既有）：E 项落地前先八要素方案文档、落地后双向回写总纲附录 E；回归红线=既有 18,914 + 新增全绿；并发避让原则（多会话并行时锁门槛类操作互相避让）。

---

## 八、风险与边界

| # | 风险 | 对策 |
|---|------|------|
| 1 | 远端两子仓能力未就绪（漫剧四子仓脚手架占位） | 控制台先行：契约先行固化 + 样例数据 + 占位态诚实呈现；远端就绪后切真连（降级链已内置） |
| 2 | 算力/网络依赖（DGX 双机、M4 MPS、NAS、公网域名） | capability 探测 + 三级降级 + 超时熔断；控制台不承载推理，仅观测与调度 |
| 3 | 双 MiniMax 仓与双 AI-Family 域混淆 | §1.2 命名澄清条款写入两应用 README 与路由 meta；品牌名不使用裸"AI Family" |
| 4 | 远端 API 契约变更（0379-World 活跃迭代） | 契约测试快照 + X-YYC3-Upstream 版本头 + 降级链兜底；控制面只读优先 |
| 5 | 会话回收杀端口（历史事故） | launchd 常驻形态（已验证），禁止裸 nohup |
| 6 | 批量脚本写文件事故（范式 27 零字节） | 禁同语句混用读写、批量写后 `find -size 0` 扫描、deploy 文件纳入上线冒烟 |
| 7 | 数据安全（生产网关 Key、Token） | Key 一律 localStorage 惰性读取不进仓（对齐 embedding-provider 先例）；控制台写操作 RBAC 归 high 仅 super-admin |

**明确不做（边界）**：不为远程仓重写业务后端；不把远程仓代码 fork 进本地应用；不替代远端自有门户（agent.yyc3.top / h3.yyc3.top）；漫剧 Next.js 控制端仍归主仓演进。

---

## 九、附录

### 附录 A · 远程档案速查（评分手感参考）

| 仓 | 家族评分 | 活跃度 | 关键增量事实 |
|----|---------|--------|-------------|
| YYC3-0379-World | 71/100（B，#52） | 6 提交/22 天前（快照口径） | 生产实况远快于评分快照：10-05 治理+终审增量含 Canary 闭环/观测三件套/日志外送 |
| YYC3-MiniMax-H3 | 待评（新收录） | 91 提交/1 周内 | v2.5.0，可视化三步走路线文档齐备 |
| YYC3-AI-Family-Comic-Drama | 80/100（A，旗舰） | 86 提交/1 周内 | 行业基线 240 亿市场；G5 进行中 |

### 附录 B · 可复用资产索引（路径已核验，2026-10-07）

```
YYC3/apps/yyc3-admin/src/app/lib/rbac/                      # RBAC schema+engine（家族同构源）
YYC3/apps/yyc3-ai-assistant/src/app/lib/rag/                # RAG 四件套 + embedding-provider 升级位
YYC3/apps/yyc3-dev/src/app/lib/mcp/                         # MCP 七件（url-guard/传输/客户端/Server/审计环）
YYC3/apps/yyc3-ai-family/src/app/lib/family-memory-engine.ts
YYC3/apps/yyc3-ai-family/src/app/lib/family-voice-engine.ts
YYC3/apps/yyc3-ai-family/src/app/workers/whisper-worker.ts  # Whisper WebGPU 独立 chunk 先例
YYC3/apps/yyc3-monitor/src/app/lib/prometheus-adapter.ts
YYC3/apps/yyc3-ops/src/app/lib/docker-observer.ts
YYC3/apps/yyc3-music/src/app/lib/library-scanner.ts
YYC3/apps/*/deploy/server.mjs                               # 静态服务+反代（Ollama 先例）
~/Library/LaunchAgents/com.yyc3.app.*.server.plist          # launchd 常驻形态
YYC3/docs/YYC3-应用拆分-提示词闭环/                          # 总纲+附录E范式+审核/验收/部署档案
```

远程文档快照：`/Users/my/YYC3-GitHub/YYC-Cube/{YYC3-0379-World, YYC3-MiniMax-H3, YYC3-AI-Family-Comic-Drama}/README.md`（远程概述 HTML：工作区根 `YYC-CUBE-HUB.html`、`YYC3-Cube-APP-HUB.html` 及 `YYC3/docs/YYC3-团队资产-标准规范/YYC3-团队项目-远程概述/`）。

### 附录 C · 命名与端口规范

- 目录名：`yyc3-<语义名>`（gateway / digital-human / comic-drama）；appId：`com.yyc3.app.<语义名>`。
- 端口：dev 3227-3229、生产 3627-3629（顺延既有段；3218/3113/3118 为基线遗留不占用）。
- 存储：`yyc3:<app>:*`；i18n 键：`gw.* / dh.* / cd.*`；RBAC 路由注册数变更必须与 rbac-engine 测试断言同改（家族既有铁律）。

### 附录 D · 本轮对既有范式的直接引用

范式 25（浮窗正身化→三应用浮窗+正身页双形态）、范式 26（品牌涟漪三类清单）、范式 27（零字节铁律）、范式 28（审核→规划→落地三段衔接，本文档即"规划"段）、范式 29（执行前确认实况——本文档已完成双端实况勘察）。新增建议范式（本轮若执行，回写附录 E）：

> **30. 控制面/真源分离**：为外部生产系统构建前端控制台时，控制面只读消费真源 API/产物，不 fork 业务代码；降级链（真连→样例→Mock）与契约测试先行，使控制台可在真源未就绪期先行交付且不产生假绿。
