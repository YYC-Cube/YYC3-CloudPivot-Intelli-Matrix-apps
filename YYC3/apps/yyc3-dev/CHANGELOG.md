<!--
@file: CHANGELOG.md
@description: yyc3-dev（YYC³ IDE）变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [dev], [changelog]
@trace_id: YYC3-dev-changelog-20261006-001
-->

# 变更日志 · yyc3-dev（YYC³ IDE）

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

---

## [1.0.0] — 2026-10-06 · 独立运营首发（拆分工程第 4 个应用）

### 🎉 里程碑

**yyc3-dev 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**，
品牌名 **YYC³ IDE**（AI-Native 开发者工作站）。

### ✨ 新增

- 独立身份：`yyc3-ide` v1.0.0 · appId `com.yyc3.app.ide` · 端口 3223/3623
- 品牌资产：顶图/插图/全端 Logo + 开发工具截图（7 张）
- 社区四件套 + 品牌化 README（含注册商标声明 + 演进路线链接）
- AI 浮窗 IDE 化（必带项）：10 条开发命令（编码/测试/重构/终端/Git 五分类）+ 5 条预设（组件生成/正则编写/SQL 转换/代码解释/单元测试）
- 演进实施文档（趋势调研驱动）：E1 记忆 → E2 Agent 闭环 → E3 MCP → E4 WASM/CLI

### 🔧 适配

- 路由收敛至工作站 7 条 + 管理组 4 条（/ide 默认首页）
- 命名空间 `yyc3:dev:*`（41 文件，含 IDE 布局/终端高度键）
- useYYC3Head / theme-presets DEFAULT_BRANDING / Login / index.html 全链路 YYC³ IDE 品牌
- CommandCategory 类型 → 开发域五分类（ui-types + types.test 同步）

### ➖ 裁剪

- `modules/monitor|ops|ai-family|business|ai/**`（→ 对应拆分应用）
- 根级 `ide/`（129 条目）：三分类判定**零生产引用**（活跃 IDE 为 modules/dev/ide 自足壳），随源项目归档保留；
  其中 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService 列为 E2 回收回移件
- family/hotel 死代码 lib 9 个 + useAISuggestion hook + follow-up/ai-suggestion slices
- 对应域测试约 56+ 批次

### 🛠 修复（拆分过程发现并修复）

- 恢复被迭代删除误伤的 dev 核心文件（IDEPanel/IDELayout/AIChatPanel/global-store/full-backup），
  并确认 AIChatPanel→useBigModelSDK→sdk-session-slice 真实依赖链（全部保留）
- 基线遗留：CLITerminal 测试 mock 路径错误（指向不存在的 src/app/hooks/useTerminal）修正为
  modules/dev/hooks/useTerminal；IDEStatusBar tsx→"TSX" 断言错配修正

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
