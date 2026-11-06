<!--
@file: CHANGELOG.md
@description: yyc3-gateway（YYC³ Gateway · 0379-World 控制台）变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [gateway], [changelog]
@trace_id: YYC3-gateway-changelog-20261007-001
-->

# 变更日志 · yyc3-gateway

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

## [1.1.0] — 2026-10-07 · 可视化面板仪表盘化 + 真源对齐

### ✨ 新增

- **总览页仪表盘化**（monitor Dashboard 视觉范式，trace YYC3-TRIAPP-AUDIT-20261007-001 §六-P1 延伸）：告警横幅（红=上游回退/黄=降级样例）+ 状态条（实时/样例徽标·TTFT·QPS·吞吐·数据基准注记）+ KPI 统计卡行 ×6（QPS/TTFT/在线路由/今日 tokens/成功率/24h 回滚，带环比徽标）+ 推理吞吐趋势双区图（recharts，5s 采样累积近 48 点）+ 上游负载分布环形（recharts）+ 时钟压缩为身份元素（响应式 viewBox）
- **真实数据层 `lib/model-assets.ts`**（三真源对齐，禁止编造）：模型资产七条（DeepSeek-V4-Flash 149G/GLM-5.3-Flash 306G/Qwen3.8-Flash-Next 131 分片/Qwen3-Embedding-8B/Qwen3-Reranker-8B/Kimi-K2.6 555G/DeepSeek-V4-Pro 806G，含 NAS/Max 真实路径，du 实测口径 = YYC3-MODELS-HUB.html）+ 设备-模型-API 三方矩阵六条 + 对外端点矩阵（X-API-Key 鉴权 · chat+models 现役 · embeddings/rerank/asr/ocr P2）+ A2A Agent 编队八位（:25600-07 + 治理 :25700 · 心跳 90s · 三闸门 402/403/429）
- 样例快照拓扑对齐真实（0379-World API 衔接文档 2026-09-03 实测基准）：备用位=NAS Ollama 本地池 :11434（非虚构排队位）、embed/rerank=恢复中（黄）、Shadow=GLM-5.3-Flash 轮换位、治理=A2A :25700
- AI 浮窗状态报告/路由诊断词表同步真实拓扑
- 测试：+2 用例（仪表盘八件断言 / 真实拓扑六断言），全量 3367/0

### 🔧 变更

- 上游池时钟由 520px 固定尺寸改为响应式 viewBox（maxWidth 340，仪表盘右栏）
- 时钟三徽标迁入时钟卡头/卡尾（KPI 行接管全局指标语义）

## [1.0.0] — 2026-10-07 · 独立运营首发（远程三仓工程第 1 应用）

### 🎉 里程碑

**yyc3-gateway 从家族 `yyc3-monitor` 克隆裁剪为 YYC3-0379-World 的本地控制面应用**（远程三仓·独立应用工程首个落地）。

### ✨ 新增

- 应用身份：`yyc3-gateway` v1.0.0 / appId `com.yyc3.app.gateway` / dev 3227 / 生产 3627 / 存储 `yyc3:gateway:*`
- **上游池时钟核心页**（AI-Family 时钟布局语义置换）：12 刻度表盘 × 六上游位 × 主用指针 × 中央 QPS/时钟
- `/traffic` P0 三件套 + token 预算水位线；`/canary` 事件时间线（只读）；`/models` `/playground` `/embeddings` `/knowledge` 正身页
- 对接层：`/api/gw/*` 反代（vite + deploy/server.mjs 双通道）+ `lib/gateway-api.ts` 三级降级链 + `X-YYC3-Upstream` 契约透传
- AI 浮窗「Gateway 枢机」：10 命令 + 5 预设 + 网关域 Mock 词表，配置抽离 `ai-assistant-config.ts`
- RBAC 域化：13 路由 × 14 命令（八角色家族矩阵，canary:switch/registry:write 归 high）

### 🔧 承袭

- 家族 H0：provider 第四内置预设「YYC³ Gateway (0379-World)」（七应用同步分发）
- 浮窗底座/登录/RBAC/i18n/PWA/deploy 形态：完全源码复用自七应用家族

### 📊 验收

全量 3302 测试 / 0 失败 · tsc 0 · build 成功 · dev 3227=200 · 生产 3627=200（launchd 常驻）。详见 SPLIT-REPORT.md。
