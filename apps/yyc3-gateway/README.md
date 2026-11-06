<!--
@file: README.md
@description: yyc3-gateway（YYC³ Gateway · 0379-World 控制台）项目自述文件
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [gateway], [readme]
@trace_id: YYC3-gateway-readme-20261007-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Gateway" width="100%"/>

# YYC³ Gateway · 0379-World 控制台

### 全链路 AI 模型网关 · 统一管控台

**YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标**

[![Version](https://img.shields.io/badge/version-1.0.0-00d4ff?style=flat-square)]()
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-339933?style=flat-square&logo=node.js&logoColor=white)]()
[![pnpm](https://img.shields.io/badge/pnpm-%E2%89%A59-F69220?style=flat-square&logo=pnpm&logoColor=white)]()

[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)]()
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)]()
[![Tests](https://img.shields.io/badge/tests-3302%20passing-brightgreen?style=flat-square)](./SPLIT-REPORT.md)

[![Upstream](https://img.shields.io/badge/上游-YYC3--0379--World%20api.0379.world-8b5cf6?style=flat-square)]()

</div>

---

## 项目定位

`yyc3-gateway` 是 **YYC3-0379-World**（FastAPI 全链路 AI 模型网关）的**本地控制面应用**——从 YYC³ 七应用家族 `yyc3-monitor` 克隆裁剪而来（完全源码复用），只读消费远端网关 API，不复制、不重写远端业务后端。远端仓保持唯一真源。

## 核心页面

- **上游池时钟（`/`）**：AI-Family 时钟布局的语义置换——12 刻度表盘 × 六个上游位（主用/备用/向量/重排/Shadow/治理），指针指向当前主用上游，绿黄红=健康态，中央实时 QPS+时钟。
- **流量观测（`/traffic`）**：P0 三件套（backend_requests / TTFT / rollback）+ token 预算水位线（>80% 黄线）。
- **灰度看板（`/canary`）**：Canary/Shadow 事件时间线（只读；切换需 `rbac:canary:switch`，留 E2）。
- **模型注册表（`/models`）/ 对话调试台（`/playground`）/ 向量实验室（`/embeddings`）/ RAG 知识库（`/knowledge`）**。

## 三级降级链

真连（`/api/gw/*` 同源反代）→ 样例快照（模拟徽标如实显示）→ Mock。网关不可达时全站可浏览，绝不白屏、绝不伪装在线。

## 对接真源

| 项 | 值 |
|----|----|
| 远端仓 | `YYC-Cube/YYC3-0379-World`（v2.3.0 生产级） |
| 生产域名 | `api.0379.world`（OpenAI 兼容 chat/embeddings/rerank） |
| 本地反代 | dev `vite proxy /api/gw`（`GW_ORIGIN` 可配）；prod `deploy/server.mjs`（`GW_HOST/GW_PORT` 默认 127.0.0.1:8000） |
| 契约 | 响应头 `X-YYC3-Upstream` 透传 |

## 快速开始

```bash
pnpm i && pnpm dev        # http://localhost:3227
pnpm build && node deploy/server.mjs   # 生产 3627
pnpm test                 # vitest 全量
```

## AI 浮窗（有脑必备）

Gateway 枢机：10 命令（网关状态总览/模型路由诊断/配额用量报告/灰度切换预检/知识库问答/向量冒烟/重排调优建议/上游健康巡检/日志检索/告警静默）+ 5 预设（晨间网关简报/故障复盘/容量规划/新模型接入评估/运维周报）。配置抽离于 `src/app/modules/shared/ai-assistant-config.ts`。

## 演进路线

E1 Registry 管控页 → E2 Canary 切换台（半自动 UI）→ E3 配额/调用方看板 → E4 MCP 市场页。详见 `docs/YYC3-远程三仓-独立应用建议/`。
