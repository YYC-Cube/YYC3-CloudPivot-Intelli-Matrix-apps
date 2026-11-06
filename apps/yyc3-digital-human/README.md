<!--
@file: README.md
@description: yyc3-digital-human（YYC³ Digital Human · MiniMax-H3 工作台）项目自述文件
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [digital-human], [readme]
@trace_id: YYC3-dh-readme-20261007-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Digital Human" width="100%"/>

# YYC³ Digital Human · MiniMax-H3 工作台

### 数字人/视频生成 · M4 本地生产线控制面

**YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标**

[![Version](https://img.shields.io/badge/version-1.0.0-00d4ff?style=flat-square)]()
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)]()
[![Tests](https://img.shields.io/badge/tests-702%20passing-brightgreen?style=flat-square)](./SPLIT-REPORT.md)
[![Upstream](https://img.shields.io/badge/上游-YYC3--MiniMax--H3%20h3.yyc3.top-8b5cf6?style=flat-square)]()

</div>

---

## 项目定位

`yyc3-digital-human` 是 **YYC3-MiniMax-H3**（MiniMax-H3 数字人/视频生成模型 M4 Max 128GB MPS 本地生产线）的**控制面应用**——从家族 `yyc3-music` 克隆裁剪而来（完全源码复用，宿主保留策略），只读消费产线 manifest，不复制远端推理代码。远端仓保持唯一真源。

## 核心页面

- **产线时钟（`/`）**：AI-Family 时钟布局语义置换——八站点环布（批量生成→口型评分→人工精评→报告分析→Seed 回写→资产入库→成片导出→引擎维护），指针=当前批次所处站点，中央=当日批次进度+实时时钟。
- **批次浏览器（`/batches`）**：manifest 批次卡墙；**口型评分台（`/scores`）**：SyncNet 离线口径；**精评工作台（`/review`）**：五档制快评；**Seed 库（`/seeds`）**；**提示词工坊（`/prompts`）**；**引擎健康（`/engine`）**；**成片导出位（`/deliverables`）**。

## 三级降级链

manifest 真连（`/api/dh/*` 预留位）→ 内置样例（12 批次，模拟徽标如实显示）→ 报错。UI 永不白屏、绝不伪装在线。

## 对接真源

| 项 | 值 |
|----|----|
| 远端仓 | `YYC-Cube/YYC3-MiniMax-H3`（v2.5.0，91 提交活跃） |
| 产线 | M4 Max 128GB（MPS）· vendor/DiffSynth-Studio · manifest.json 单一事实源 |
| 数据桥 | `lib/manifest-bridge.ts`（`DH_MANIFEST_URL` 可配） |
| 边界 | 仅对接数字人主仓；漫剧子仓 `YYC3-Comic-minimax-h3` 经漫剧主仓编排，不直连 |

## 快速开始

```bash
pnpm i && pnpm dev        # http://localhost:3228
pnpm build && node deploy/server.mjs   # 生产 3628
pnpm test                 # vitest 全量
```

## AI 浮窗（有脑必备）

DH 工友：10 命令（批次状态总览/口型评分解读/Seed 推荐/生成排期/失败批次根因/提示词模板优化/显存预估/成片导出/精评任务清单/引擎巡检）+ 5 预设（晨间产线简报/批次复盘/提示词工作坊/产能周报/一致性诊断）。

## 演进路线

E1 manifest 数据桥全打通 → E2 精评闭环 UI → E3 批次自动化（ai-family E3 触发器范式）→ E4 插件生态位。
