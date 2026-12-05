---
file: docs/CHANGELOG.md
title: YYC³ 十应用家族 — 变更日志
description: 全仓变更摘要（Keep-a-Changelog 风格，自 git 史沉淀；逐 commit 明细以 git log 为真值）
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-12-05
updated: 2026-12-05
status: stable
tags: [changelog, history]
category: changelog
language: zh-CN
audience: developers,operators
complexity: basic
---

# 变更日志（CHANGELOG）

> **_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
> ***Words Initiate Quadrants, Language Serves as Core for the Future***
> 万象归元于云枢 ｜ 深栈智启新纪元
> ***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***

---

> 本文件为**摘要版**（自 git 史沉淀，116 commits 逐版明细以 `git log` 为真值）。仓级无 npm 发布版本；README 徽章版本 = 根 package.json monorepo 版本。

## 2026-12-05

### Security — U4 供应链治理三批次收官
- **批次③（#11）**：electron 41→42 **跨 major** 升级 ×10 应用；8 个签名告警全消；electron-builder 打包冒烟 10/10 通过。
- **批次②（#10）**：Dependabot 余量消偿——36 包同 major patched 升级（10 app overrides + lock 刷新）。
- **批次①（#9）**：30 critical 三包多清单告警全清（10 app overrides + lock 刷新）。

### Docs
- README 徽章体系四组制 / Mermaid 架构总览 / docs/ SSOT 类目补全 / 本 CHANGELOG 建立（PR：docs/readme-badges-20261205）。
- 徽章可达性修正：私有仓下 shields 动态徽章（CI 状态 / last-commit / license）不渲染，CI 改静态真链 workflow `ci-apps.yml`（不伪造状态），license 改静态 MIT（API 实测 spdx_id），移除 last-commit 动态徽章；转公开后可恢复 live 徽章。

## 2026-11-27 → 2026-11-29

### CI
- **#8** concurrency 根治：group 用 run_id 永不互踩，关闭 cancel-in-progress（self-hosted 单并发物理串行）。
- **#7** Dependabot patch/minor 分组 + 自动合并 workflow。
- **#6** 共享包 tsc timeout 10→20min（self-hosted 冷环境实测超 10min）。
- **#5** runs-on 迁 **self-hosted**（yyc3-22 M4 Max）。
- **#4** 十应用 pnpm-lock 同步补齐——`@yyc3/ui ^2.0.2` 锚定 2.0.2（apps#3 CI 矩阵专项）。

## 2026-11-07 → 2026-11-11（代码治理战役 S1–S12）

### Packages（P1–P3 共享包治理）
- **P1**：workspace 骨架落地（Shape-2：根只纳 packages/*，十应用 lock 独立防 454 包漂移）。
- **P2 Stage-A**：`@yyc3/shared` + `@yyc3/database` 首批落地；sdk-types 移入裁决篮（CI 抓获本地假绿）。
- **P2 Stage-B**：十应用全量 `link:` 桥接双包（每应用删 38 复制件，CI 全绿）。
- **P3**：裁决篮工厂实现 + 九应用六壳迁移；`@yyc3/ui` 落地 + 十应用 49 原子切换——净删 **57,185 行**，十应用终验 CI 12/12。

### CI / 门禁（S1–S6 基建）
- 新增 `ci-apps.yml` 十应用 PR 门禁 matrix（P1-2）；setup-node 缓存指向 `apps/*/pnpm-lock.yaml`。
- 类型门禁升级：build 前置全量 `tsc --noEmit`（P1-4 · 类型债 770→0 全闭环）。
- pnpm 字段迁移 package.json → pnpm-workspace.yaml ×10；pnpm 10→12 对齐（钉版 12.14.0）。
- 供应链冷却裁决：minimumReleaseAge=600 + 双包回钉 + 裸名 override 全规格强制（es-toolkit / react-resizable-panels 事故沉淀）。
- `check-drift.mjs` 漂移巡检 CI 化并适配迁移完成态。

### 测试
- RbacPolicyPage 时间敏感断言修复 ×3 应用（P2-6）；gateway KnowledgeBase / canary / ModelRegistry 竞态断言入 waitFor 收敛。
- sharp 受控升级 0.34.5→0.35.5（libvips CVE 高危窗口处置）。

## 2026-11-05 → 2026-11-06

### Refactor / Repo
- **目录扁平化**：`YYC3/*` → 仓库根；仓库更名 `YYC3-APPS` → `YYC3-CloudPivot-Intelli-Matrix-apps`。
- 拆分文档工程入库；下线 deploy-pages 门户流水线（Hub 站外接管裁决）。
- launchd 装载脚本默认根改仓库根自动探测（P1-3）。
- gateway 删除路由不可达 ai-family 模板死副本（34 错清零）。
- README 按团队标规重制（v2.0.0：顶图 + 徽章体系 + 可视化交互体系设计）。

## 2026-10-07 → 2026-10-29

### 建仓与保全
- 初版快照入仓：十应用 + 文档 + 资产（远端 404 期间以 yyc3-77 → yyc3-22 同步包保全全史，SHA256 校验齐备）。
- yyc3-22 同步档案与 launchd 适配脚本；开发者文档矩阵（根总览 + 十应用 DEVELOPERS ×10）。
- 开发者文档五件套补齐（docs-kit v1.0，文化设计保留）；gateway AI 智能三页移植 + DH manifest 真连桥。

---

<div align="center">

**_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
***Words Initiate Quadrants, Language Serves as Core for the Future***
万象归元于云枢 | 深栈智启新纪元
***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***
**Copyright © YanYuCloudCube Team — Since 2026**

</div>
