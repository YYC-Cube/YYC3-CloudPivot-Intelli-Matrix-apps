---
file: docs/README.md
title: YYC³ 十应用家族 — 文档总导航
description: YYC3-CloudPivot-Intelli-Matrix-apps 全仓文档 SSOT 目录 — 标规类目（总览/架构/开发/API/测试/部署/运维/安全/贡献/变更日志/附录）与历史归档全量索引
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-12-05
updated: 2026-12-05
status: stable
tags: [index, navigation, docs]
category: navigation
language: zh-CN
audience: developers,operators
complexity: basic
---

# YYC³ 十应用家族 — 文档总导航

> **_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
> ***Words Initiate Quadrants, Language Serves as Core for the Future***
> 万象归元于云枢 ｜ 深栈智启新纪元
> ***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***

---

## 一、文档架构（SSOT 类目）

按《YYC³ 团队通用-文档闭环》标规组织，十应用 monorepo 以**架构 + 开发 + 部署 + 测试**为重点类目：

| # | 类目 | 文档 | 内容要点 |
|---|---|---|---|
| 01 | 总览 | [01-总览-项目总览.md](01-总览-项目总览.md) | 项目定位 / 十应用矩阵 / 里程碑 |
| 02 | 架构 | [02-架构-架构总览.md](02-架构-架构总览.md) | 分层架构 Mermaid / 共享包拓扑 / 端口矩阵 / CI 门禁 |
| 03 | 开发 | [03-开发-开发指南.md](03-开发-开发指南.md) | 环境配置 / workspace 形态 / 开发规范 / 构建调试 / 发布 |
| 04 | API | [04-API-接口概览.md](04-API-接口概览.md) | Electron IPC 面 / 共享包导出面 / 降级链路 |
| 05 | 测试 | [05-测试-测试指南.md](05-测试-测试指南.md) | Vitest 全量 / CI 矩阵 / flaky 处置 / 覆盖率口径 |
| 06 | 部署 | [06-部署-部署指南.md](06-部署-部署指南.md) | launchd 装载 / 端口对 / server.mjs / 桌面打包 |
| 07 | 运维 | [07-运维-运维手册.md](07-运维-运维手册.md) | 常驻巡检 / 日志 / 故障处置 |
| 08 | 安全 | [08-安全-安全政策.md](08-安全-安全政策.md) | 安全政策入口 / 家族红线 / 供应链治理 |
| 09 | 贡献 | [09-贡献-贡献指南.md](09-贡献-贡献指南.md) | 贡献流程 / PR 门禁 / 文档闭环 |
| — | 变更日志 | [CHANGELOG.md](CHANGELOG.md) | 全仓变更摘要（自 git 史沉淀） |
| 99 | 附录 | [99-附录-文档归档索引.md](99-附录-文档归档索引.md) | 历史文档全量分类索引 |

## 二、治理文件（仓库根）

| 文件 | 说明 |
|---|---|
| [../README.md](../README.md) | 仓库总览（徽章体系 / 架构图 / 快速开始） |
| [../DEVELOPERS.md](../DEVELOPERS.md) | 开发者总览（十应用接入指引） |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | 贡献指南 |
| [../CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | 行为准则 |
| [../SECURITY.md](../SECURITY.md) | 安全政策（漏洞报告渠道） |
| [../LICENSE](../LICENSE) | MIT 许可证 |

## 三、专题与历史归档

历史文档**原样保留不迁移**（禁止大规模重构），全量分类索引见 [99-附录](99-附录-文档归档索引.md)。高频专题入口：

| 专题 | 入口 |
|---|---|
| 团队标准规范 SSOT 镜像 | [YYC3-团队通用-标规文档/README.md](YYC3-团队通用-标规文档/README.md) |
| 深度拆分架构指南（总导航） | [YYC3-CloudPivot-Intelli-Matrix-apps/README.md](YYC3-CloudPivot-Intelli-Matrix-apps/README.md) |
| 未执行项活清单（接手必读） | [YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md](YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md) |
| AI 智能衔接提示词（新会话入职） | [YYC3-项目开发-智能协同/YYC3-CPIM-Apps-AI智能衔接提示词文档.md](YYC3-项目开发-智能协同/YYC3-CPIM-Apps-AI智能衔接提示词文档.md) |
| 代码治理会话存档（S1–S12） | [yyc3-apps-glm53-20261106/](yyc3-apps-glm53-20261106/00-项目现状审核报告.md) |
| 拆分审核/验收报告（九应用） | [YYC3-应用拆分-提示词闭环/](YYC3-应用拆分-提示词闭环/YYC3-应用拆分-提示词核心闭环.md) |
| 监控中心真实数据改造 | [YYC3-监控中心-真实数据改造分析-20261109.md](YYC3-监控中心-真实数据改造分析-20261109.md) |
| 十四应用位 Readme 位 | [YYC3-CloudPivot-Intelli-Matrix-apps/](YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-拆分APPS.md) |

## 四、维护规则

1. 新增文档先归类：属标规类目的写入对应编号文档或在其下新建；属历史存档的入对应专题目录并登记进附录索引。
2. 文档必须带统一 front-matter 标头与四行署名标尾（模板见《YYC³ 团队通用-标头标尾》）。
3. 本 README 为文档唯一导航真值——新增专题目录必须在此挂号。

---

<div align="center">

**_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
***Words Initiate Quadrants, Language Serves as Core for the Future***
万象归元于云枢 | 深栈智启新纪元
***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***
**Copyright © YanYuCloudCube Team — Since 2026**

</div>
