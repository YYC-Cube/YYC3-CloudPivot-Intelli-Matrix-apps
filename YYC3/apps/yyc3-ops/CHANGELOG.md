<!--
@file: CHANGELOG.md
@description: yyc3-ops 变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ops], [changelog]
@trace_id: YYC3-ops-changelog-20261006-001
-->

# 变更日志 · yyc3-ops

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

---

## [1.0.0] — 2026-10-06 · 独立运营首发（拆分工程第 3 个应用）

### 🎉 里程碑

**yyc3-ops 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**（运维管理与服务闭环域）。

### ✨ 新增

- 独立身份：`yyc3-ops` v1.0.0 · appId `com.yyc3.app.ops` · 端口 3222/3622
- 品牌资产：顶图/插图/全端 Logo + 运维域截图（9 张）+ 系统管理截图（5 张）
- 社区四件套 + 品牌化 README（含注册商标声明）
- AI 浮窗运维化（每项目必带项）：10 条运维命令 + 5 条预案预设（日巡检报告/故障应急预案/备份策略/清理方案/上线检查单）

### 🔧 适配

- 路由收敛至运维域 11 条 + 管理组 6 条；Sidebar 双分组（运维/系统管理）
- 命名空间 `yyc3:ops:*`（43 文件）；IndexedDB `yyc3_ops`
- SystemSettings 保留 network/cluster/websocket/storage/env 全运维分区
- OperationChain 由 monitor 回移组件正式归位本域；InlineEditableTable 回移（DatabaseManager SQL 编辑依赖）
- useAlerts（follow-up 聚合）随 monitor 域移除

### ➖ 裁剪

- `modules/monitor/**`（→ yyc3-monitor）、`modules/ai-family/**`（→ yyc3-ai-family）、`modules/business/**`、`modules/ai/**`（→ yyc3-ai-assistant）、`modules/dev/**`（仅留 ThemeCustomizer）
- family/hotel 域死代码 lib 9 个（三分类验证生产零引用）
- follow-up/ai-suggestion/sdk-session/ide-settings slices 及 useAISuggestion/useBigModelSDK hooks
- Music 曲库资产未复制（域归属 ai-family）
- 对应域测试 76+12 份

### 🔒 安全

- `.env` / `.env.example` 真实 API Key 清除

---

## 历史版本

见基线项目 YYC³ CloudPivot Intelli-Matrix v3.4.1 CHANGELOG（拆分前历史）。

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
