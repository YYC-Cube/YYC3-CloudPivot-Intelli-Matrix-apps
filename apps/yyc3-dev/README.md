<!--
@file: README.md
@description: yyc3-dev（YYC³ IDE）项目自述文件 —— 开发者工作站
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [dev], [ide], [readme]
@trace_id: YYC3-dev-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# YYC³ IDE · 开发者工作站

### AI 集成开发环境 · 多联式低码实时预览 · 多模型本地推理

**YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标**

[![Version](https://img.shields.io/badge/version-1.0.0-00d4ff?style=flat-square)]()
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-339933?style=flat-square&logo=node.js&logoColor=white)]()
[![pnpm](https://img.shields.io/badge/pnpm-%E2%89%A59-F69220?style=flat-square&logo=pnpm&logoColor=white)]()

[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)]()
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)]()
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)]()
[![Electron](https://img.shields.io/badge/Electron-41-47848F?style=flat-square&logo=electron&logoColor=white)]()
[![Monaco](https://img.shields.io/badge/editor-Monaco-006BAC?style=flat-square&logo=visualstudiocode&logoColor=white)]()
[![Sandpack](https://img.shields.io/badge/preview-Sandpack-151515?style=flat-square)]()

[![Tests](https://img.shields.io/badge/tests-vitest%20%E2%9C%85-brightgreen?style=flat-square)]()
[![Coverage](https://img.shields.io/badge/coverage-guarded-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)]()
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-dev**（品牌名 **YYC³ IDE**）是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的独立运营应用：
> AI-IDE 工作台（多 Tab 编辑 / 文件树 / Git / 多 Agent 对话 / 实时预览 / 终端）、CLI 终端、
> 设计系统、主题定制、架构审计与重构分析 —— 开发者的本地优先智能工作站。
> 演进路线见 [《YYC3-IDE-演进实施文档》](../../docs/YYC3-IDE-演进实施/YYC3-IDE-演进实施文档.md)。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*言启象限 · 语枢未来*

</div>

---

## 📑 目录

- [✨ 功能特性](#-功能特性)
- [🚀 快速开始](#-快速开始)
- [🧠 三大通用能力](#-三大通用能力)
- [🤖 AI 能力底座](#-ai-能力底座)
- [📁 目录结构](#-目录结构)
- [🧭 演进路线](#-演进路线)
- [🤝 贡献指南](#-贡献指南)
- [📄 许可证](#-许可证)

---

## ✨ 功能特性

| 域 | 路由 | 说明 |
|----|------|------|
| AI-IDE | `/ide`（默认） | Monaco 多 Tab 编辑 · 文件树 · GitPanel · AIChatPanel · IDEStatusBar · 快照/布局/主题体系 |
| 终端 | `/terminal` | CLI 终端（命令注册表 + 补全 + 历史）+ Ctrl+` 集成终端 |
| 设计 | `/design-system` · `/theme` | 设计系统页 + OKLCH 主题定制器（ColorPicker/ColorSwatch/theme-presets） |
| 工程 | `/dev-guide` · `/architecture` · `/refactoring` | 开发指南 · 架构审计 · 重构分析 |
| 管理 | `/users` `/settings` `/config-center` `/variables` | 用户/设置/配置中心/变量中心（开发者增强项） |

## 🚀 快速开始

```bash
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器 → http://localhost:3223
pnpm test:ci          # 运行全部单元测试
pnpm build            # 生产构建
pnpm electron:dev     # Electron 桌面端开发模式
```

**默认账户**（Mock 认证）：`admin@cloudpivot.local` / `admin2026` · `dev@cloudpivot.local` / `dev2026` · 或 **Ghost 模式** 免密进入。

## 🧠 三大通用能力

1. **登录页** —— YYC³ IDE 品牌 + Ghost Mode，`yyc3:dev:session` 独立命名空间，双角色 + 幽灵免密；
2. **AI 浮窗（每项目必带项）** —— 开发智能助理：代码审查 / 生成测试 / 重构建议 / 终端命令解释 /
   依赖分析 / 预览启动 / Git 变更摘要 / 插件推荐 / 性能剖析 / 主题切换（分类：编码/测试/重构/终端/Git），
   预设：组件生成 / 正则编写 / SQL 转换 / 代码解释 / 单元测试；
3. **系统管理** —— 最小集 + 开发者增强（配置中心 / 变量中心），命名空间 `yyc3:dev:*`。

## 🤖 AI 能力底座

四通道推理（`provider-slice` + `inference-engine`）：**智谱 BigModel · DeepSeek · 本地 Ollama ·
浏览器 WebGPU（web-llm）**，配连接测试引擎（`connection-test-engine`）与 AI 服务队列管理。
IDE 对话面板（AIChatPanel）走 BigModel SDK 流式通道。

## 📁 目录结构

```
yyc3-dev/
├── src/app/
│   ├── modules/dev/            # 工作站全量：IDEPanel/CLITerminal/ThemeCustomizer/
│   │   │                       # DesignSystemPage/DevGuidePage/ArchitectureAudit/RefactoringReport
│   │   ├── ide/                # AI-IDE 壳（IDELayout/文件树/AIChatPanel/GitPanel/Terminal/快照）
│   │   ├── hooks/              # useTerminal 等域内 hooks
│   │   └── theme/              # 主题引擎（OKLCH 色彩工具/预设）
│   ├── modules/admin/          # 设置/用户/配置中心/变量中心
│   ├── components/CodeEditor.tsx（语言判定）+ ui/（shadcn 47 件）
│   └── store/slices/           # ide-settings / provider / model / ui-prefs / settings-ssot…
├── electron/  deploy/  public/ # 桌面端(:3223)/部署(:3623)/品牌资产
└── LICENSE … SPLIT-REPORT.md   # 社区四件套 + 验收报告
```

## 🧭 演进路线

`E1 记忆与规则 → E2 Agent 自治闭环（规划→多文件→终端→自愈）→ E3 MCP 工具层 → E4 WASM 沙箱 + CLI`
详见 [《YYC3-IDE-演进实施文档》](../../docs/YYC3-IDE-演进实施/YYC3-IDE-演进实施文档.md)。

---

## 🤝 贡献指南

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) —— 提交规范 `{type}: {description}`，PR 前跑 `pnpm type-check && pnpm test:ci`。

## 📜 行为准则

参与本项目即代表同意 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

## 🔒 安全政策

漏洞按 [SECURITY.md](./SECURITY.md) 上报 **admin@0379.email**；apiKey 仅存本地。

## 📄 许可证

[MIT License](./LICENSE) · Copyright © 2026 YanYuCloudCube Team

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
