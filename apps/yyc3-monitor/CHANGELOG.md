<!--
@file: CHANGELOG.md
@description: yyc3-monitor（YYC3-CloudPivot-Intelli-Matrix）变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [monitor], [changelog]
@trace_id: YYC3-monitor-changelog-20261006-001
-->

# 变更日志 · yyc3-monitor（YYC3-CloudPivot-Intelli-Matrix）

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

---

## [1.0.0] — 2026-10-06 · 独立运营首发（拆分工程第 2 个应用）

### 🎉 里程碑

**yyc3-monitor 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**，
承袭注册商标全称 **YYC3-CloudPivot-Intelli-Matrix**（YanYuCloudCube®）与"数据看盘"核心定位。

### ✨ 新增

- 独立身份：`yyc3-cloudpivot-intelli-matrix` v1.0.0 · appId `com.yyc3.cloud.intelli-matrix`（承袭）· 端口 3221/3621
- 品牌资产：顶图/插图/全端 Logo/监控域截图（5 张）+ 系统管理截图（4 张）
- 社区四件套 + 品牌化 README（含注册商标声明）
- AI 浮窗监控化（每项目必带项）：10 条监控命令 + 5 条看盘预设（晨间看盘简报/告警复盘/容量规划/周报生成/异常诊断）

### 🔧 适配

- 路由收敛至监控域 8 条 + 管理组 4 条；Sidebar 三分组（监控/AI/系统管理）
- 命名空间 `yyc3:monitor:*`（41 文件）；IndexedDB `yyc3_monitor`
- SystemSettings 保留网络/集群/WebSocket 监控核心分区（刷新默认 5s），剔除 env/designSystem
- AISuggestionPanel 剥离 AI Family Tab（移交 yyc3-ai-family）

### ➖ 裁剪

- `modules/ai-family/**`（→ yyc3-ai-family）、`modules/ops/**`（→ yyc3-ops，仅回移 ConnectionMonitorPanel + OperationChain 两个被监控域依赖的组件）、`modules/business/**`、`modules/ai/**`（→ yyc3-ai-assistant）、`modules/dev/**`（仅留 ThemeCustomizer）
- family 域死代码 lib 7 个 + hotel 链 3 个（生产零引用验证）
- 对应域测试约 79 份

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
