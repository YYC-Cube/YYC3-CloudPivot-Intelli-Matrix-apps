---
file: YYC3-Cloud-Intelli-Matrix-拆分APPS.md
title: YYC³ Cloud Intelli-Matrix 拆分 APPS 应用清单
description: YYC³ Cloud Intelli-Matrix 由单体源项目拆分为独立应用的完整名单、落地状态、端口规划与源模块承接关系
author: YYC³ Team <admin@0379.email>
version: v2.2.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, cloud-intelli-matrix, apps, split, monorepo]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Cloud Intelli-Matrix 拆分 APPS 应用清单

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、清单来源与现状总览

本清单源自单体源项目 `YYC3-CloudPivot-Intelli-Matrix`（React 19.2 + TypeScript 5.9 + Vite 8 + Electron 41，dev 端口 3218）的应用化拆分规划，共 **14 个应用位**。

截至 2026-11-07 的落地状态：

- **已落地 10 个**：`apps/` 目录下的实际应用，均已在「七应用家族」（2026-10-06 验收）与「三新应用」（2026-10-07 构建）两个阶段完成，当前为「十应用家族」格局；
- **规划未落地 4 个**：仅存在于规划名单，仓库内（含全量检索）无对应目录、无 package.json 引用，其业务当前由已落地应用分担（详见第三节）。

> 命名纪律：目录名 / 包名 / 端口注册一律使用 ASCII 小写 `yyc3-*`；文档正文与标题使用品牌形式 `YYC³`。十应用 dev 端口占用 `3220–3229`，生产端口（launchd 常驻）占用 `3620–3629`。

## 二、应用清单总表（14 位）

| # | 应用名 | 状态 | dev / 生产端口 | 业务定位 | 承接源项目模块 |
| ---- | -------- | ------ | ---------------- | ---------- | ---------------- |
| 1 | yyc3-admin | ✅ 已落地 | 3224 / 3624 | 系统管理控制台（用户/RBAC/审计/安全/配置中心/变量中心/PWA/存储） | 系统管理 |
| 2 | yyc3-ai-assistant | ✅ 已落地 | 3226 / 3626 | AI 助手（对话/RAG/提示词库/命令中心/模型供应商管理） | AI智能（对话与模型管理子域） |
| 3 | yyc3-ai-intelligence | ⏳ 规划未落地 | — | AI 智能中枢（AI 决策/AI 诊断/智能体编排） | 业务分散于 yyc3-gateway、yyc3-ai-assistant、yyc3-digital-human |
| 4 | yyc3-ai-family | ✅ 已落地 | 3220 / 3620 | AI Family（8 角色时钟环/音乐空间/文娱/成长/通讯/语音 Whisper 本地推理） | AI Family + 智慧酒店（FamilyHotel 子页） |
| 5 | yyc3-comic-drama | ✅ 已落地 | 3229 / 3629 | 言启象限漫剧工场（北极星→分镜→闸门→一致性→成本→交付 六阶段管线，薄骨架） | 新业务（复用 ai-family 八家人人格同源） |
| 6 | yyc3-dev | ✅ 已落地 | 3223 / 3623 | YYC³ IDE 开发工具（内嵌 IDE/终端/架构审计/重构分析/设计系统/Agent CLI） | 开发工具 |
| 7 | yyc3-digital-human | ✅ 已落地 | 3228 / 3628 | MiniMax-H3 数字人工作台（生产线/口型/批量/种子库/评审） | 新业务（复用 music 与 AI 能力） |
| 8 | yyc3-system-management | ⏳ 规划未落地 | — | 系统管理独立应用 | 已由 yyc3-admin 完整承担 |
| 9 | yyc3-communication | ⏳ 规划未落地 | — | 通讯基站独立应用（连接配置/通信管理） | 源码仅为 `CommStationPanel.tsx`（249 行），散存于 yyc3-music、yyc3-digital-human 的 `modules/business/` |
| 10 | yyc3-gateway | ✅ 已落地 | 3227 / 3627 | 0379-World AI 网关控制台（模型注册/流量/灰度/Playground/Embedding/知识库/MCP 市场） | AI智能（网关与模型注册子域）+ 监控（Prometheus 页） |
| 11 | yyc3-monitor | ✅ 已落地 | 3221 / 3621 | 监控中心（数据监控/巡查/告警规则/一键跟进/协同管理） | 监控中心 |
| 12 | yyc3-music | ✅ 已落地 | 3225 / 3625 | 音乐空间独立应用（情感音乐/黑胶播放器/歌词生成/语音点歌/曲库扫描/Subsonic 兼容层） | AI Family 音乐子域 |
| 13 | yyc3-ops | ✅ 已落地 | 3222 / 3622 | 运维管理（操作中心/服务闭环/文件/宿主机文件/数据库管理/连接配置/Docker/报表导出） | 运维管理 |
| 14 | yyc3-ui | ⏳ 规划未落地 | — | 共享 UI 组件库包 | 以各应用内 `components/ui/`（shadcn/Radix 原子组件）与 `modules/shared/` 复制形态存在，尚无 `@yyc3/*` 共享包 |

## 三、规划未落地的 4 个应用说明

1. **yyc3-ai-intelligence**：AI 智能能力当前按子域就近拆入三个已落地应用——模型注册/灰度/Playground 入 yyc3-gateway，对话/RAG/诊断入 yyc3-ai-assistant，数字人生成管线入 yyc3-digital-human。若未来独立成应用，需先做子域回抽，避免与 gateway/aiconsole 职责重叠。
2. **yyc3-system-management**：系统管理域（用户、RBAC、审计、安全、配置中心、变量中心、PWA、存储）已由 yyc3-admin 完整承接并验收，**无重复建设必要**；该应用位保留为占位名，建议在下一版规划中正式除名或改作它用。
3. **yyc3-communication**：通讯基站是源项目中最自包含的业务（`CommStationPanel.tsx`，5g/4g/wifi/mesh 基站管理与信号监控），当前以复制方式存在于 music 与 digital-human 两个应用的 `modules/business/` 中。独立成应用前应先完成该组件的核心化抽离，终结复制漂移。
4. **yyc3-ui**：共享 UI 库是消除十应用「复制粘贴共享」结构性问题的关键基础设施（当前 `Layout.tsx`、`HotelDashboard.tsx` 等核心组件在多应用间逐字节复制并已开始漂移）。建议以 pnpm workspace + `@yyc3/ui` 形态落地，收敛 `components/ui/`、`modules/shared/`、`src/database/`、`electron/`、`deploy/` 五类重复资产。

## 四、与仓库目录及指南子文件夹的对应

- 已落地 10 应用实际目录：`apps/yyc3-admin`、`apps/yyc3-ai-assistant`、`apps/yyc3-ai-family`、`apps/yyc3-comic-drama`、`apps/yyc3-dev`、`apps/yyc3-digital-human`、`apps/yyc3-gateway`、`apps/yyc3-monitor`、`apps/yyc3-music`、`apps/yyc3-ops`（逐一对应本清单第 1、2、4、5、6、7、10、11、12、13 位）。
- 单体源项目保留于仓库根 `YYC3-CloudPivot-Intelli-Matrix/`，作为拆分溯源与回归对照基线。

**14 应用位 ↔ 指南子文件夹 ↔ Readme 对照**（指南目录：`docs/YYC3-CloudPivot-Intelli-Matrix-apps/`；2026-11-07 审核后 14/14 全覆盖）：

| # | 应用位 | 指南子文件夹 | Readme | 性质 |
| ---- | -------- | -------------- | -------- | ------ |
| 1 | yyc3-admin | `YYC3-Admin/` | YYC3-Admin-Readme.md | 已落地 |
| 2 | yyc3-ai-assistant | `YYC3-AI-Assistant/` | YYC3-AI-Assistant-Readme.md | 已落地 |
| 3 | yyc3-ai-intelligence | `YYC3-AI-Intelligence/` | YYC3-AI-Intelligence-Readme.md | 规划位占位分析（2026-11-07 补建） |
| 4 | yyc3-ai-family | `YYC3-AI-Family/` | YYC3-AI-Family-Readme.md | 已落地（另含两份 AI Family 专项指导文档） |
| 5 | yyc3-comic-drama | `YYC3-Comic-Drama/` | YYC3-Comic-Drama-Readme.md | 已落地 |
| 6 | yyc3-dev | `YYC3-dev/` | YYC3-dev-Readme.md | 已落地 |
| 7 | yyc3-digital-human | `YYC3-Digital-Human/` | YYC3-Digital-Human-Readme.md | 已落地 |
| 8 | yyc3-system-management | `YYC3-System-Management/` | YYC3-System-Management-Readme.md | 规划位占位分析（除名候选，admin 已承担） |
| 9 | yyc3-communication | `YYC3-Communication/` | YYC3-Communication-Readme.md | 规划位占位分析（2026-11-07 补建） |
| 10 | yyc3-gateway | `YYC3-Gateway/` | YYC3-Gateway-Readme.md | 已落地 |
| 11 | yyc3-monitor | `YYC3-Monitor/` | YYC3-Monitor-Readme.md | 已落地 |
| 12 | yyc3-music | `YYC3-Music/` | YYC3-Music-Readme.md | 已落地 |
| 13 | yyc3-ops | `YYC3-Ops/` | YYC3-Ops-Readme.md | 已落地 |
| 14 | yyc3-ui | `YYC3-UI/` | YYC3-UI-Readme.md | 规划位占位分析（唯一非应用型，落地形态 = packages/ui） |

**非应用位目录与全局文件**：指南内另有 `YYC3-CPIM-项目架构-源码参考/`（源项目代码架构 tree + 74 张导航截图 + 数据架构文档，事实源，不属于应用位）；指南根目录承载本清单（应用名单 SSOT）、《YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md》（总纲）、《YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md》（packages 分层分析）与 `README.md`（总导航）四个全局文档。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.2.0 | 2026-11-07 | P3 卫生批次：指南目录与 Readme 文件名大小写统一（YYC3-Ai-* → YYC3-AI-*，2 目录 + 2 文件 + 6 处引用；git 识别为 rename 零内容变更）· 修正 front matter 版本号与变更历史不同步缺陷（v2.0.0 → 本版） | YYC³ Team |
| v2.1.1 | 2026-11-07 | 自查整改：源码参考截图数校准 69→74（实测） | YYC³ Team |
| v2.1.0 | 2026-11-07 | 第四节升级为「14 位 ↔ 指南子文件夹 ↔ Readme」全量对照（4 个规划位文件夹补建后 14/14 覆盖）· 补充非应用位目录与全局文件说明 | YYC³ Team |
| v2.0.0 | 2026-11-07 | 修正 H1 拼写（Martrix→Intelli-Matrix）· 保留全部 14 应用位并标注落地状态 · 补充端口规划与源模块承接关系 · 对齐标头标尾规范 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版：14 应用名单 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
