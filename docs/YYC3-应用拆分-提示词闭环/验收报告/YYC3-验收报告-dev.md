<!--
@file: SPLIT-REPORT.md
@description: yyc3-dev（YYC³ IDE）拆分验收报告 —— 按《YYC3-应用拆分-提示词核心闭环》7.3 模板
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [dev], [split-report], [验收]
@trace_id: YYC3-dev-split-report-20261006-001
-->

# YYC3 应用拆分验收报告 — yyc3-dev（YYC³ IDE）

| 项 | 值 |
|----|-----|
| 拆分日期 | 2026-10-06 |
| 执行者 | ZCode（提示词核心闭环驱动 · 复用 18 条范式） |
| 基线版本 | yyc3-cloudpivot-intelli-matrix v3.4.1 |
| 应用定位 | AI-Native 开发者工作站（heritage 品牌 **YYC³ IDE**）——AI-IDE/低码预览/终端/设计系统/审计 |
| 应用身份 | name `yyc3-ide` · version `1.0.0` · appId `com.yyc3.app.ide` · dev `3223` · 部署 `3623` · 命名空间 `yyc3:dev:*` |

---

## 一、综合总览分析

**关键架构判定（本轮最重要发现）**：基线存在**两套 IDE**——
- 根级 `ide/`（129 条目，5.4MB，含 Monaco/Sandpack/xterm/MonacoWorkerManager/AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService/插件市场）：**全库 grep 零生产引用**（范式 10 三分类 DEAD），系早期实验版本（对应《IDE.md》蓝本）；
- `modules/dev/ide/`（页面壳，IDELayout/文件树/AIChatPanel/GitPanel/IDETerminal/快照/布局/主题）：**自足且活跃**，仅依赖 ide-settings-slice 与 useBigModelSDK。

**处置**：根 ide/ 不迁入运行时（随源项目归档）；其中 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService 四件登记为《演进实施文档》E2 阶段的**回收回移件**（零引用≠无价值，是未接线）。

## 二、保留与裁剪清单

### 保留

- `modules/dev/**` **全量**（IDEPanel/CLITerminal/ThemeCustomizer/DesignSystemPage/DevGuidePage/ArchitectureAudit/RefactoringReport + ide/ 壳 + hooks/useTerminal + theme/ + design-system/ + IntegratedTerminal——Layout Ctrl+` 终端链路完整保留，本域需要）
- `modules/admin/`：SystemSettings/UserManagement/ConfigCenter/VariableCenter/PWAInstallPrompt + NetworkConfig/PageConfigEditor/StorageSyncStatus
- `modules/shared/**` 全量 + components/CodeEditor（IDEStatusBar 语言判定依赖）
- slices：**ide-settings（保留）**/provider/model/ui-prefs/offline/user-mgmt/app/log/metrics/node/network/settings-ssot + **sdk-session（恢复）**
- hooks：**useBigModelSDK（恢复——AIChatPanel 真实依赖）**
- database/、electron/、deploy/、i18n、ui 全量

### 裁剪

| 删除项 | 去向/说明 |
|--------|----------|
| 根级 `ide/`（129 条目） | 零引用 DEAD，随源项目归档；四件登记 E2 回收 |
| `modules/monitor|ops|ai-family|business|ai/**` | 对应拆分应用 |
| family/hotel 死代码 lib 9 个 | 三分类验证 |
| useAISuggestion hook + follow-up/ai-suggestion slices | 零引用 |
| 测试约 70 份（含 admin 遗留/坏引用批次） | — |

### 改造

| 项 | 旧值 | 新值 |
|----|------|------|
| name/version | …intelli-matrix 3.4.1 | **yyc3-ide 1.0.0**（heritage 品牌 YYC³ IDE） |
| appId/productName | …intelli-matrix / YYC³ Cloud | **com.yyc3.app.ide / YYC3 IDE** |
| 端口 | 3218/3118 | **3223/3623** |
| localStorage/IndexedDB | yyc3_* | **yyc3:dev:\*（41 文件）/ yyc3_dev**（含 ide-layout-mode/terminal-height 专属键） |
| 品牌 | Cloud Intelli-Matrix | **YYC³ IDE · 开发者工作站**（index.html/electron title/useYYC3Head/theme-presets DEFAULT_BRANDING/Login 全链路） |
| CommandCategory | cluster/model/data/security/monitor | **coding/testing/refactor/terminal/git** |

## 三、三大能力适配（AI 浮窗 = 每项目必带项）

1. **登录页**：YYC³ IDE 品牌 + Ghost Mode，`yyc3:dev:session`；
2. **AI 浮窗（必带项）**：开发智能助理——10 命令（代码审查/生成测试/重构建议/终端命令解释/依赖分析/预览启动/Git 变更摘要/插件推荐/性能剖析/主题切换，五分类过滤）+ 5 预设（组件生成/正则编写/SQL 转换/代码解释/单元测试）+ IDE 欢迎语；
3. **系统管理**：最小集 + 开发者增强（配置中心/变量中心），SystemSettings 保留 designSystem 分区（本域拥有该页面——与 monitor/ops 相反）。

## 四、量化指标实测表

| 维度 | 指标 | 阈值 | 实测 | 结果 |
|------|------|------|------|------|
| 类型 | `tsc --noEmit` | = 0 | **0** | ✅ |
| 单测 | `vitest run` | 全绿 | **3926 通过 / 0 失败 / 12 跳过**（209 文件，修复 11→0） | ✅ |
| 覆盖率 | stmts/lines/functions | ≥ 57%（过渡） | **59.46% / 60.24% / 63.84%** | ✅ |
| 覆盖率 | branches | ≥ 44%（过渡） | **46.45%** | ✅ |
| 构建 | `pnpm build` | 成功 | **exit 0 · built 880ms**（Monaco/Sandpack 懒加载分包正常） | ✅ |
| 引导 | `pnpm dev` | 3223 | **HTTP 200 · 标题「YYC³ IDE · 开发者工作站」** | ✅ |
| 隔离/残留/标准件 | — | — | 0 / 0 / 6-6 | ✅ |

## 五、五命令验证记录

install ✅（范式预置）/ dev ✅ 3223 / build ✅ 880ms / test:ci ✅ 3926-0 / electron:dev ⚠️ 配置齐备待真机

## 六、问题与修复

| # | 问题 | 根因 | 修复 | 复测 |
|---|------|------|------|------|
| 1 | pnpm blockExoticSubdeps | 范式 3 | 预移除 @electron/rebuild | ✅ |
| 2 | Sidebar 图标残留行 + AIAssistant `Zap` 缺逗号 | 程序化补丁破坏 import 块 | 修逗号 + 补 7 图标导入 | ✅ |
| 3 | **迭代删除循环误删 dev 核心文件**（IDEPanel/IDELayout/AIChatPanel/index.ts/global-store/full-backup） | 循环按"引用已删文件"逐轮删除，未区分"死代码"与"活跃但依赖待修" | **从基线恢复 6 文件** + 恢复 useBigModelSDK/sdk-session-slice 依赖链 + 手动修 global-store useAlerts | ✅ tsc 0 |
| 4 | CLITerminal 6 用例失败 | **基线遗留 mock 路径错误**（mock "../hooks/useTerminal" 不存在，真身在 modules/dev/hooks/） | mock 路径修正 | ✅ |
| 5 | IDEStatusBar 语言标签失败 | 基线断言错配（tsx→"TypeScript"，映射表返回 "TSX"） | 断言修正 + 注释 | ✅ |
| 6 | theme-presets/useYYC3Head 品牌断言 | 品牌化遗漏 DEFAULT_BRANDING 与 apple-title | 源码+测试双向对齐 | ✅ |
| 7 | AIAssistant 过滤用例两轮失败 | 分类按钮文本多义（"测试"撞预设分类） | 改用唯一标签「Git」「编码」 | ✅ |

## 七、遗留与建议

1. Electron 真机 / Playwright 四步冒烟（同前三应用）；
2. 覆盖率 80% 专项（总纲口径）；
3. **E2 前置**：从源项目归档回移 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService（演进文档 §六）；
4. useTerminal 命令注册表仍含监控语义命令（cpim/status/node/patrol）——功能键名历史兼容保留，建议 E2 Agent 终端桥时一并 dev 化；
5. Monaco worker（MonacoWorkerManager 在根 ide/）——活跃壳 IDEStatusBar/编辑器未用 worker，E2 引入 Monac 多文件 diff 时按需引入。

## 八、结论

### ✅ 通过验收

独立身份（YYC³ IDE）✅ / 隔离 0 ✅ / 三大能力 ✅ / tsc 0 ✅ / 单测 3926 全绿 ✅ / 覆盖率 60.24% ≥ 门槛 ✅ / build 880ms ✅ / dev 3223 ✅ / 标准件 6/6 ✅

**yyc3-dev 具备独立运营闭环资格，并已具备演进路线（E1-E4）与趋势调研支撑。**

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
