<!--
@file: CHANGELOG.md
@description: yyc3-ai-family 变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-family], [changelog]
@trace_id: YYC3-ai-family-changelog-20261006-001
-->

# 变更日志 · yyc3-ai-family

本项目的所有重要变更都记录在此文件中。
格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

---

## [1.0.0] — 2026-10-06 · 独立运营首发

### 🎉 里程碑

**yyc3-ai-family 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**（拆分工程首个样板应用）。

### ✨ 新增

- 独立应用身份：`yyc3-ai-family` v1.0.0 / appId `com.yyc3.app.ai-family` / 端口 3220
- 品牌资产：文档顶图 `public/yyc3-matrix.png`、插图 `public/yyc3-family.png`、
  全端 Logo `public/yyc3-icons/`（Android / iOS / macOS / watchOS / Web App）
- 社区四件套：LICENSE（MIT）· CODE_OF_CONDUCT.md · CONTRIBUTING.md · SECURITY.md
- 品牌化 README：顶图 + 三行徽章（版本/技术栈/质量）+ 插图 + 十二段式结构
- `public/screenshots/`：18 张 AI 家庭子页截图 + 3 张系统管理截图

### 🔧 适配

- **登录页**：品牌文案「YYC³ AI Family · 八魂归一」，会话命名空间 `yyc3:ai-family:session`
- **AI 浮窗**：家庭智能助理人设，10 条家庭命令（家人状态/唤起家人/日程规划/学习计划/文娱推荐/
  语音播报/家人热线/情感报告/数据备份/多端分布）+ 5 条家庭 Prompt 预设（家庭日报/学习规划/
  活动策划/情感分析/旅行计划）+ 家庭域 Mock 词表（八位家人真实姓名数据）
- **系统管理**：SystemSettings 精简至 9 分区（剔除 network/cluster/websocket/env 监控运维域分区），
  保留用户/设置/主题/存储/数据管理五页
- **存储命名空间**：全部 localStorage/IndexedDB/BroadcastChannel 键迁移至 `yyc3:ai-family:*`
- **命令面板**：⌘K 命令收敛至 19 个家庭路由 + 5 个系统管理路由

### ➖ 裁剪（移交其他拆分应用）

- `modules/monitor/**`（监控域 → yyc3-monitor）
- `modules/ops/**`（运维域 → yyc3-ops）
- `modules/ai/**`（AI 提供方域 → yyc3-ai-assistant）
- `modules/business/**`（业务扩展域）
- `modules/dev/**`（开发工具域 → yyc3-dev，本应用仅保留 ThemeCustomizer）
- 根级 `ide/` 子系统（→ yyc3-dev）、`docs/`、`workflows/`、`src/imports/`、`src/app/docs/`
- 同步裁剪 71 份对应域测试文件

### 🔒 安全

- `.env` 中的真实 API Key 已清除（留空待本地配置），符合 SECURITY 政策

---

## 历史版本

见基线项目 YYC³ CloudPivot Intelli-Matrix v3.4.1 及更早的 CHANGELOG（拆分前历史）。

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³ AI Family · 八魂归一 · © 2026 YanYuCloudCube

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
