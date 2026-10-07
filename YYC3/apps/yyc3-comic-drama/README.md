<!--
@file: README.md
@description: yyc3-comic-drama（YYC³ Comic Drama · 言启象限漫剧工场）项目自述文件
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [comic-drama], [readme]
@trace_id: YYC3-cd-readme-20261007-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Comic Drama" width="100%"/>

# YYC³ Comic Drama · 言启象限漫剧工场

### 八拟人 Agent · 工业化漫剧生产线控制面

**YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标**

[![Version](https://img.shields.io/badge/version-1.0.0-00d4ff?style=flat-square)]()
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)]()
[![Tests](https://img.shields.io/badge/tests-2907%20passing-brightgreen?style=flat-square)](./SPLIT-REPORT.md)
[![Upstream](https://img.shields.io/badge/上游-YYC3--AI--Family--Comic--Drama%20agent.yyc3.top-8b5cf6?style=flat-square)]()
[![North Star](https://img.shields.io/badge/北极星-90天3集·≤2元%2F集·一致性≥80%25-red?style=flat-square)]()

</div>

---

## 项目定位

`yyc3-comic-drama` 是 **YYC3-AI-Family-Comic-Drama**（8 拟人 Agent · ReAct-C 九步闭环 · 六阶段工业化漫剧生产系统）的**本地控制面驾驶舱**——从家族 `yyc3-ai-family` 克隆裁剪而来（完全源码复用；八位家人与八 Agent **人格同源**，钟表轮盘核心页原样承袭）。远端主仓（含 Next.js 控制端与四子仓）保持唯一真源，本应用不替代远端门户。

## 核心页面

- **八 Agent 工位轮盘（`/studio`）**：钟表布局原样承袭——八位 Agent 人格正名（含「知遇·伯乐」远端正名），指针=ReAct-C 当值 Agent，中央=项目时钟。
- **六阶段流水线（`/studio/pipeline`）**：小说→分镜→图像→视频→成片→运营；**门禁看板（`/studio/gates`）**：G0~G5 绿灯率；**分镜台/一致性实验室/成本台账/北极星看板/交付物库**。

## 三级降级链

编排 SSE 真连（E2）→ 快照轮询 → 内置样例（模拟徽标如实显示）；四子仓脚手架占位态诚实呈现，绝不伪装在线。

## 对接真源

| 项 | 值 |
|----|----|
| 远端主仓 | `YYC-Cube/YYC3-AI-Family-Comic-Drama`（v1.0.0，86 提交，G0~G4 过 / G5 进行中） |
| 四子仓 | Comic-0379-world（底座）/ ai-agent-archive（编排）/ ai-manju-studio（业务）/ minimax-h3（组件）——均脚手架占位 |
| 北极星 | 90 天 3 集 · ≤2 元/集 · 一致性 ≥80%（可行性 88.4/100） |
| 边界 | 品牌名禁用裸"AI Family"（与本地家人应用区分） |

## 快速开始

```bash
pnpm i && pnpm dev        # http://localhost:3229
pnpm build && node deploy/server.mjs   # 生产 3629
pnpm test                 # vitest 全量
```

## AI 浮窗（有脑必备）

八家人 Mock 词表直接继承（人格同名），浮窗 10 命令（制作进度总览/六阶段瓶颈分析/Agent 协同健康/门禁状态/单集成本核算/一致性抽检/分镜质量评审/交付清单/运营数据解读/北极星跟踪）+ 5 预设（晨间开工简报/单集复盘/周会汇报/风险预警/样片冲刺看板）。

## 演进路线

E1 制作总览驾驶舱 → E2 Agent 轨迹时间线（A2A SSE 回放）→ E3 成本与北极星量化闭环 → E4 交付物库与运营反哺环。
