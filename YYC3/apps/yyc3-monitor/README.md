<!--
@file: README.md
@description: yyc3-monitor（YYC3-CloudPivot-Intelli-Matrix）项目自述文件 —— 监控中心·数据看盘
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [monitor], [readme]
@trace_id: YYC3-monitor-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# YYC3-CloudPivot-Intelli-Matrix · 监控中心

### 本地闭环多端推理矩阵 · 数据看盘系统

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
[![Zustand](https://img.shields.io/badge/state-Zustand%205-c28b0a?style=flat-square)]()

[![Tests](https://img.shields.io/badge/tests-vitest%20%E2%9C%85-brightgreen?style=flat-square)]()
[![Coverage](https://img.shields.io/badge/coverage-guarded-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)]()
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web%20%C2%B7%20Mobile-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-monitor**（注册商标全称：**YYC3-CloudPivot-Intelli-Matrix**）是从 YYC³ CloudPivot Intelli-Matrix
> v3.4.1 拆分出的**旗舰监控应用**，承袭原项目"数据看盘"核心定位：数据监控首屏、巡查模式、
> 告警规则、一键跟进、跟进管理、AI 决策建议、SDK 对话、连接监控，以及 WebSocket 实时数据推送。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*言启象限 · 语枢未来*

</div>

---

## 📑 目录

- [✨ 功能特性](#-功能特性)
- [🚀 快速开始](#-快速开始)
- [📜 脚本一览](#-脚本一览)
- [📁 目录结构](#-目录结构)
- [🧠 三大通用能力](#-三大通用能力)
- [🎨 设计语言](#-设计语言)
- [📦 桌面端](#-桌面端)
- [🤝 贡献指南](#-贡献指南)
- [🔒 安全政策](#-安全政策)
- [📄 许可证](#-许可证)

---

## ✨ 功能特性

| 域 | 路由 | 说明 |
|----|------|------|
| 监控中枢 | `/` 数据监控 | 首屏看盘：节点状态/QPS/延迟/GPU/吞吐实时仪表 |
| 巡查体系 | `/patrol` 巡查模式 | 定时巡查、巡查历史与报告 |
| 告警体系 | `/alerts` 告警规则 · `/follow-up` 一键跟进 · `/follow-up-manager` 跟进管理 | 规则配置、告警跟进闭环 |
| AI 增强 | `/ai` AI 决策建议 · `/sdk-chat` SDK 对话 | 建议分析与大模型对话 |
| 连接观测 | `/connection-monitor` 连接监控 | 数据库/服务连接健康 |
| 系统管理 | `/users` `/settings` `/theme` `/performance` | 用户/设置（含网络·集群·WebSocket 分区）/主题/性能 |

**核心亮点**：WebSocket 实时推送（断线重连+心跳）、模拟模式降级、告警阈值引擎、
跟进工单链（OperationChain）、监控智能浮窗（必带项，10 条监控命令 + 5 条看盘预设）、
双语 i18n、PWA 离线、Electron 三平台桌面端。

## 🚀 快速开始

```bash
# 环境要求：Node ≥ 20 / pnpm ≥ 9
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器 → http://localhost:3221
pnpm test:ci          # 运行全部单元测试
pnpm build            # 生产构建
pnpm electron:dev     # Electron 桌面端开发模式
```

**默认账户**（Mock 认证）：`admin@cloudpivot.local` / `admin2026` · `dev@cloudpivot.local` / `dev2026` ·
或 **Ghost 模式** 免密进入（`VITE_ENABLE_GHOST_MODE=true`）。

## 📜 脚本一览

| 命令 | 说明 |
|------|------|
| `pnpm dev` | Vite 开发服务器（端口 3221） |
| `pnpm build` | 类型检查 + 生产构建 |
| `pnpm electron:dev` / `build:mac` / `build:win` / `build:linux` | 桌面端开发 / 三平台打包 |
| `pnpm test` / `test:ci` / `test:coverage` | Vitest 单测 / CI 模式 / 覆盖率 |
| `pnpm type-check` / `lint` | TypeScript 检查 / ESLint |

## 📁 目录结构

```
yyc3-monitor/
├── src/
│   ├── main.tsx                  # 入口
│   └── app/
│       ├── App.tsx / routes.tsx  # 认证 + 监控域路由
│       ├── modules/
│       │   ├── monitor/          # 监控域（看盘/巡查/告警/跟进/AI建议/SDK对话）
│       │   ├── ops/              # 仅保留 ConnectionMonitorPanel + OperationChain
│       │   ├── admin/            # 设置/用户/性能/PWA
│       │   ├── dev/              # 仅保留主题定制器
│       │   └── shared/           # Layout / Login / AIAssistant / CommandPalette
│       ├── components/ui/        # shadcn 基础组件
│       ├── store/  slices/       # Zustand 统一状态（node/metrics/follow-up/sdk-session…）
│       ├── lib/  hooks/  types/  i18n/
│       └── __tests__/
├── electron/  deploy/  public/   # 桌面端 / 部署(:3621) / 品牌资产
└── LICENSE … SECURITY.md 等      # 社区四件套 + SPLIT-REPORT
```

## 🧠 三大通用能力

1. **登录页** —— YYC³ YanYuCloud 深色渐变 + Ghost Mode，`yyc3:monitor:session` 独立命名空间，
   admin/developer 双角色 + 幽灵免密，8 小时会话；
2. **AI 浮窗（每项目必带项）** —— 监控智能助理：实时状态总览 / 告警根因分析 / 巡查报告生成 /
   告警规则建议 / 跟进工单摘要 / 历史趋势解读 / 异常检测开关 / 节点健康巡检 / 报表导出 / 静默期设置，
   预设：晨间看盘简报 / 告警复盘 / 容量规划 / 周报生成 / 异常诊断；
3. **系统管理** —— 设置（保留网络/集群/WebSocket 监控核心分区，刷新间隔默认 5s）/ 用户 / 主题 / 性能，
   存储命名空间 `yyc3:monitor:*`。

## 🎨 设计语言

深空蓝黑底 + 科技青（`#00d4ff`）+ 生命绿（`#00ff88`）HUD 风格，GlassCard 玻璃拟态，仪表盘动效。

## 📦 桌面端

Electron 41，appId `com.yyc3.cloud.intelli-matrix`（承袭原项目身份），产品名
**YYC3 CloudPivot Intelli-Matrix**，图标取自 `public/yyc3-icons/`。

---

## 🤝 贡献指南

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) —— 提交规范 `{type}: {description}`，
PR 前请跑 `pnpm type-check && pnpm test:ci`。

## 📜 行为准则

参与本项目即代表同意 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

## 🔒 安全政策

漏洞请勿公开 issue，按 [SECURITY.md](./SECURITY.md) 上报 **admin@0379.email**。

## 📄 许可证

[MIT License](./LICENSE) · Copyright © 2026 YanYuCloudCube Team

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
