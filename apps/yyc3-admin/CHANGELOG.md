<!--
@file: CHANGELOG.md
@description: yyc3-admin 变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [admin], [changelog]
@trace_id: YYC3-admin-changelog-20261006-001
-->

# 变更日志 · yyc3-admin

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

---

## [1.0.0] — 2026-10-06 · 独立运营首发（拆分工程第 5 个应用）

### 🎉 里程碑

**yyc3-admin 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**——系统管理域**全量持有者**。

### ✨ 新增

- 独立身份：`yyc3-admin` v1.0.0 · appId `com.yyc3.app.admin` · 端口 3224/3624
- 品牌资产：顶图/插图/全端 Logo + 系统管理截图（9 张）+ 二级系统设定截图（11 张）
- 社区四件套 + 品牌化 README（含注册商标声明）
- AI 浮窗治理化（必带项）：10 条治理命令（系统/安全/配置/审计/数据五分类）+ 5 条预案（周度审计报告/权限矩阵/安全基线检查/容量规划/变更审批单）

### 🔧 适配

- 路由 = admin 全量 12 条（默认 → `/unified-settings`）+ 404；Sidebar 单组 13 项
- SystemSettings **12 分区全量保留**（仅移除 designSystem——该页面属 yyc3-dev）
- SecurityMonitor 全链路（useSecurityMonitor/security-audit/penetration-tester）
- 命名空间 `yyc3:admin:*`（41 文件）
- CommandCategory → 治理域五分类

### ➖ 裁剪

- `modules/monitor|ops|ai-family|business|ai/**`（→ 对应拆分应用）
- family/hotel 死代码 lib（同前三轮验证集合）+ useAISuggestion/useBigModelSDK（生产零引用）+ follow-up/ai-suggestion/sdk-session/ide-settings slices
- DataEditorPanel export Tab（ConfigExportCenter 属 ops）、StorageConfigPanel 数据库区块（DatabaseConnectionPanel 属 ops）
- global-store useAlerts（follow-up 聚合）；UnifiedSettingsPanel 的 alerts.followUps 计数归零
- 对应域测试裁剪

### 🔒 安全

- `.env` / `.env.example` 真实 API Key 清除

---

## 历史版本

见基线项目 YYC³ CloudPivot Intelli-Matrix v3.4.1 CHANGELOG。

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
