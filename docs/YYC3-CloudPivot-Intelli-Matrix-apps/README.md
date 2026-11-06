---
file: README.md
title: YYC³ CloudPivot-Intelli-Matrix 深度技术分析拆分架构指南 · 总导航
description: YYC³ CloudPivot-Intelli-Matrix-apps 拆分架构指南目录 — 源码参考、四份核心拆分文档与十应用深度技术分析 Readme 的总入口
author: YYC³ Team <admin@0379.email>
version: v1.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, cloud-intelli-matrix, navigation, architecture, split]
category: architecture
language: zh-CN
audience: architects,developers
complexity: intermediate
---

# YYC³ CloudPivot-Intelli-Matrix 深度技术分析拆分架构指南 · 总导航

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、本指南是什么

本目录（`docs/YYC3-CloudPivot-Intelli-Matrix-apps/`）是单体源项目 `YYC3-CloudPivot-Intelli-Matrix` 拆分为十应用家族（`apps/`）的**深度技术分析拆分架构指南**，由三部分构成：

1. **源码参考**（`YYC3-CPIM-项目架构-源码参考/`）：源项目真实代码架构 tree + 74 张真实导航截图 + 数据架构说明文档——一切拆分结论的事实源；
2. **核心拆分文档族**（五份）：总纲与应用清单 SSOT 存于本目录根；AI Family 模块级、脚手架级两份专项指导存于 `YYC3-AI-Family/`；
3. **Packages 共享包体系指导**（本目录根）：packages 共享层必要性分析与 P0–P5 实施路线；
4. **十四应用位深度 Readme**（本目录十四个 `<应用>/` 子目录）：十个已落地应用的分析 Readme + 四个规划位的占位分析 Readme，覆盖定位、工程事实、核心资产、源码映射、依赖关系、遗留问题与验收对照。

## 二、核心拆分文档族（阅读顺序）

| 序 | 文档 | 层级 | 一句话职责 |
| ---- | ------ | ------ | ------------ |
| 1 | [YYC3-CP-IM-全局文档-代码架构.md](./YYC3-CPIM-项目架构-源码参考/YYC3-CP-IM-全局文档-代码架构.md) | 事实源 | 源项目代码架构 tree + 关键事实速览（技术栈/端口/store/时钟布局实测基线） |
| 2 | [YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md](./YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md) | **总纲** | 四层架构定义与依赖校验、标准目录、核心资产抽离清单、模块拆分方案、五阶段迁移路径、风险清单 |
| 3 | [YYC3-Cloud-Intelli-Matrix-拆分APPS.md](./YYC3-Cloud-Intelli-Matrix-拆分APPS.md) | 名单 | 14 应用位清单：10 已落地 + 4 规划未落地，端口与承接关系 SSOT，含子文件夹对照 |
| 4 | [YYC3-AI-Family-Agent模块拆分指导.md](./YYC3-AI-Family/YYC3-AI-Family-Agent模块拆分指导.md) | 模块级 | AI Family 36 文件全量映射、时钟布局抽离（AIFamilyPage → AgentClockLayout）、8 成员/18 子页实测 |
| 5 | [YYC3-AI-Family-Agent时钟布局项目脚手架模板-工程化复用方案.md](./YYC3-AI-Family/YYC3-AI-Family-Agent时钟布局项目脚手架模板-工程化复用方案.md) | 模板级 | 脚手架工程化配置（实测版本）、VITE_YYC3_* 环境体系、新项目创建八步流程 |
| 6 | [YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md](./YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md) | 包体系 | packages 共享层必要性（复制漂移实证）、@yyc3/* 九包分层、八工程坑位、P0–P5 实施路线 |
| 7 | [YYC3-Cloud-Intelli-Matrix-P0重复盘点与漂移证据报告.md](./YYC3-Cloud-Intelli-Matrix-P0重复盘点与漂移证据报告.md) | 路线证据 | Packages P0 交付（2026-11-07）：全仓 md5 盘点（704 组/3347 冗余副本）、gateway shared 漂移证据、三项所有者裁决、Q4/Q6/Q8 处置与 P1-P3 影响分析 |

## 三、十应用深度技术分析 Readme

| 应用（apps/） | Readme | dev/生产端口 | 业务域 | 状态速记 |
| --------------- | -------- | -------------- | -------- | ---------- |
| yyc3-ai-family | [YYC3-AI-Family-Readme.md](./YYC3-AI-Family/YYC3-AI-Family-Readme.md) | 3220 / 3620 | AI Family 全域 + 内嵌智慧酒店 | 完整应用 · 时钟布局权威源 |
| yyc3-monitor | [YYC3-Monitor-Readme.md](./YYC3-Monitor/YYC3-Monitor-Readme.md) | 3221 / 3621 | 监控中心 | 完整应用 · ✅ 包名已对齐（2026-11-07） |
| yyc3-ops | [YYC3-Ops-Readme.md](./YYC3-Ops/YYC3-Ops-Readme.md) | 3222 / 3622 | 运维管理 | 完整应用 · 体量最大 · ✅ 冗余副本已清零（2026-11-07） |
| yyc3-dev | [YYC3-dev-Readme.md](./YYC3-dev/YYC3-dev-Readme.md) | 3223 / 3623 | 开发工具（YYC³ IDE） | 完整应用 · ✅ 包名已对齐 yyc3-dev（2026-11-07） |
| yyc3-admin | [YYC3-Admin-Readme.md](./YYC3-Admin/YYC3-Admin-Readme.md) | 3224 / 3624 | 系统管理 | 完整应用 · 承担 system-management 规划位 |
| yyc3-music | [YYC3-Music-Readme.md](./YYC3-Music/YYC3-Music-Readme.md) | 3225 / 3625 | 音乐子域（Subsonic 兼容层） | 完整应用 · ⚠ 与 ai-family 复制同源待收敛 |
| yyc3-ai-assistant | [YYC3-AI-Assistant-Readme.md](./YYC3-AI-Assistant/YYC3-AI-Assistant-Readme.md) | 3226 / 3626 | AI 对话/RAG/提示词库 | 完整应用 · 家族最小 |
| yyc3-gateway | [YYC3-Gateway-Readme.md](./YYC3-Gateway/YYC3-Gateway-Readme.md) | 3227 / 3627 | AI 网关治理（0379-World） | 完整应用 · ⚠ shared 已漂移 · 后端在仓库外 |
| yyc3-digital-human | [YYC3-Digital-Human-Readme.md](./YYC3-Digital-Human/YYC3-Digital-Human-Readme.md) | 3228 / 3628 | 数字人生成管线 | 完整应用 · ⚠ business 副本污染待剥离 |
| yyc3-comic-drama | [YYC3-Comic-Drama-Readme.md](./YYC3-Comic-Drama/YYC3-Comic-Drama-Readme.md) | 3229 / 3629 | 漫剧六阶段管线 | 薄骨架应用 · plist 规范范本 |

> 未落地的 4 个规划位去向说明见《拆分APPS》第三节；十应用共性问题（复制粘贴共享、包名、plist 路径）与解决路径见总纲第六节风险清单与阶段 4，packages 化路线见《Packages 共享包复用体系指导》。

### 规划位占位分析 Readme（4 个，apps/ 未落地）

| 规划位 | Readme | 结论速记 |
| -------- | -------- | ---------- |
| yyc3-ai-intelligence | [YYC3-AI-Intelligence-Readme.md](./YYC3-AI-Intelligence/YYC3-AI-Intelligence-Readme.md) | 业务由 gateway/ai-assistant/digital-human 三巨头分担；占位 + 回抽清单 |
| yyc3-system-management | [YYC3-System-Management-Readme.md](./YYC3-System-Management/YYC3-System-Management-Readme.md) | 已由 yyc3-admin 完整承担；除名候选 |
| yyc3-communication | [YYC3-Communication-Readme.md](./YYC3-Communication/YYC3-Communication-Readme.md) | 启动成本最低（CommStationPanel 自包含）；workspace 化后首个新应用试点候选 |
| yyc3-ui | [YYC3-UI-Readme.md](./YYC3-UI/YYC3-UI-Readme.md) | 唯一非应用型规划位；落地形态 = packages/@yyc3/ui（P3 阶段） |

## 四、使用约定

1. **事实优先**：任何拆分结论与本指南冲突时，以源码参考的实测基线为准并回修文档（文档版本号递增）；
2. **SSOT 分工**：应用名单看《拆分APPS》、架构规则看总纲、组件映射看《模块拆分指导》、工程配置看《脚手架方案》、共享包分层看《Packages 指导》、单应用细节看对应 Readme；
3. **命名纪律**：文档正文 `YYC³`、文件名/代码/路径 `YYC3`、目录/包名小写 `yyc3-*`、plist `com.yyc3.app.<name>(.server)`、端口 dev 322X / 生产 362X；
4. **协同规范**：AI 协作遵循《YYC3-团队通用-开发文档》入职与会话存档流程（本指南修订记录见各文档变更历史）。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.2.1 | 2026-11-07 | 自查整改：截图总数校准 69→74（实测 8 目录 73 张 + 根级 1 张） | YYC³ Team |
| v1.2.0 | 2026-11-07 | 四份全局文档自 docs/ 根归位本目录（AI Family 两份入 YYC3-AI-Family/）· 新增《Packages 共享包复用体系指导》· 补 4 个规划位占位分析 Readme（14/14 覆盖）· 全部相对链接随目录调整修正 | YYC³ Team |
| v1.1.0 | 2026-11-07 | 新建总导航：文档族阅读顺序、十应用 Readme 索引（含状态速记）、使用约定与命名纪律 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版目录占位 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
