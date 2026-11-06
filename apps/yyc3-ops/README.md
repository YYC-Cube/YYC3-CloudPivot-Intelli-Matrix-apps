<!--
@file: README.md
@description: yyc3-ops 项目自述文件 —— 运维管理与服务闭环
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ops], [readme]
@trace_id: YYC3-ops-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# yyc3-ops · 运维管理

### YYC³ CloudPivot Intelli-Matrix 家族 · 运维中枢与服务闭环平台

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
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-ops** 是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的独立运营应用：
> 运维操作中心、本地/宿主机文件管理、数据库管理与连接配置、服务闭环、报表导出、
> 连接测试与连接监控 —— 一站式运维工具链，深度集成 Electron 宿主机能力（FILE/DB/SYSTEM IPC）。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*云枢矩阵 · 智联万物*

</div>

---

## 📑 目录

- [✨ 功能特性](#-功能特性)
- [🚀 快速开始](#-快速开始)
- [📜 脚本一览](#-脚本一览)
- [📁 目录结构](#-目录结构)
- [🧠 三大通用能力](#-三大通用能力)
- [🖥️ Electron 能力](#️-electron-能力)
- [🤝 贡献指南](#-贡献指南)
- [🔒 安全政策](#-安全政策)
- [📄 许可证](#-许可证)

---

## ✨ 功能特性

| 域 | 路由 | 说明 |
|----|------|------|
| 操作中枢 | `/operations` 操作中心 | 快捷运维操作与模板 |
| 文件体系 | `/files` 本地文件 · `/host-files` 宿主机文件 | 浏览器沙箱 + Electron 宿主机双模 |
| 数据体系 | `/database` 数据库管理 · `/db-connections` 连接配置 · `/connection-monitor` 连接监控 | 多类型连接（postgresql/mysql/sqlite/redis/mongodb） |
| 服务闭环 | `/loop` 服务闭环 · `/connection-test` 连接测试 | 服务生命周期管理 |
| 报表导出 | `/reports` 报表导出 · `/export-center` 导出中心 | 运维报表与配置导出 |
| 系统管理 | `/users` `/settings` `/theme` `/audit` `/storage` `/env-config` | 用户/设置/主题/审计/存储/环境变量 |

**核心亮点**：零依赖部署服务器（deploy/server.mjs，:3622）、数据库备份/恢复/迁移 IPC、
运维智能浮窗（必带项，10 条运维命令 + 5 条预案预设）、操作审计链、双语 i18n、PWA 离线。

## 🚀 快速开始

```bash
# 环境要求：Node ≥ 20 / pnpm ≥ 9
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器 → http://localhost:3222
pnpm test:ci          # 运行全部单元测试
pnpm build            # 生产构建
pnpm electron:dev     # Electron 桌面端开发模式
```

**默认账户**（Mock 认证）：`admin@cloudpivot.local` / `admin2026` · `dev@cloudpivot.local` / `dev2026` ·
或 **Ghost 模式** 免密进入（`VITE_ENABLE_GHOST_MODE=true`）。

## 📜 脚本一览

| 命令 | 说明 |
|------|------|
| `pnpm dev` | Vite 开发服务器（端口 3222） |
| `pnpm build` | 类型检查 + 生产构建 |
| `pnpm electron:dev` / `build:mac` / `build:win` / `build:linux` | 桌面端开发 / 三平台打包 |
| `pnpm test` / `test:ci` / `test:coverage` | Vitest 单测 / CI 模式 / 覆盖率 |
| `node deploy/server.mjs` | 零依赖生产部署（:3622，Ollama 反代 + SPA 回退） |

## 📁 目录结构

```
yyc3-ops/
├── src/
│   ├── main.tsx                  # 入口
│   └── app/
│       ├── App.tsx / routes.tsx  # 认证 + 运维域路由
│       ├── modules/
│       │   ├── ops/              # 运维域全量（操作/文件/数据库/闭环/导出/连接）
│       │   ├── admin/            # 设置/用户/审计/存储/环境变量
│       │   ├── dev/              # 仅保留主题定制器
│       │   └── shared/           # Layout / Login / AIAssistant / CommandPalette
│       ├── database/             # DatabaseAdapter/ConnectionManager 抽象层
│       ├── components/ui/  store/  lib/  hooks/  types/  i18n/
│       └── __tests__/
├── electron/                     # main / preload / ipc-handlers（FILE/DB/SYSTEM IPC）
├── deploy/                       # server.mjs(:3622) / nginx / launchd
├── public/                       # 品牌资产 + 运维截图
└── LICENSE … SPLIT-REPORT.md     # 社区四件套 + 验收报告
```

## 🧠 三大通用能力

1. **登录页** —— YYC³ YanYuCloud 深色渐变 + Ghost Mode，副标题「运维中枢」，`yyc3:ops:session`
   独立命名空间，双角色 + 幽灵免密，8 小时会话；
2. **AI 浮窗（每项目必带项）** —— 运维智能助理：服务健康总览 / 数据库连接诊断 / 备份执行 /
   磁盘空间分析 / 日志检索 / 配置比对 / 服务重启建议 / 容量预警 / 变更记录 / 巡检报告，
   预设：日巡检报告 / 故障应急预案 / 备份策略 / 清理方案 / 上线检查单；
3. **系统管理** —— 最小集（用户/设置/主题）+ 运维增强（操作审计/存储管理/环境变量），
   SystemSettings 保留 network/cluster/websocket/storage/env 全运维分区，命名空间 `yyc3:ops:*`。

## 🖥️ Electron 能力

`FILE_*` 宿主机文件、`DB_EXECUTE/QUERY/BACKUP/RESTORE/MIGRATE` 数据库运维、
`SYSTEM_CPU/MEMORY/DISK/NETWORK` 系统指标、托盘 + 自动更新；浏览器模式下宿主机功能自动降级提示。

---

## 🤝 贡献指南

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) —— 提交规范 `{type}: {description}`，
PR 前请跑 `pnpm type-check && pnpm test:ci`。

## 📜 行为准则

参与本项目即代表同意 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

## 🔒 安全政策

漏洞请勿公开 issue，按 [SECURITY.md](./SECURITY.md) 上报 **admin@0379.email**；
数据库连接凭证仅存本地命名空间。

## 📄 许可证

[MIT License](./LICENSE) · Copyright © 2026 YanYuCloudCube Team

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
