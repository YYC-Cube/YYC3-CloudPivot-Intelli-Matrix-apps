<!--
@file: README.md
@description: yyc3-admin 项目自述文件 —— 全量系统管理后台
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [admin], [readme]
@trace_id: YYC3-admin-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# yyc3-admin · 系统管理

### YYC³ CloudPivot Intelli-Matrix 家族 · 全量管理后台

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

> **yyc3-admin** 是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的**全量管理后台**：
> 统一设置（SSOT）、系统设置（12 分区全量）、用户管理（六角色体系）、操作审计、安全监控
> （security-audit + penetration-tester 全链路）、配置中心、变量中心、环境变量、数据管理、
> 性能监控、PWA 管理、存储管理 —— 系统管理域的唯一全量持有者。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*云枢矩阵 · 智联万物*

</div>

---

## ✨ 功能特性

| 组 | 路由 | 说明 |
|----|------|------|
| 设置中枢 | `/unified-settings`（默认）· `/settings` | SSOT 统一设置 + 12 分区系统设置（含改密/IP 白名单/GPU 阈值） |
| 身份治理 | `/users` `/audit` | 六角色用户管理 + 操作审计 |
| 安全治理 | `/security` | SecurityMonitor + security-audit + penetration-tester 全链路 |
| 配置治理 | `/config-center` `/variables` `/env-config` | 配置/变量/环境三中心 |
| 数据与性能 | `/data-editor` `/performance` `/storage` `/pwa` | 数据管理/性能监控/存储/PWA |
| 主题 | `/theme` | OKLCH 主题定制器 |

## 🚀 快速开始

```bash
pnpm install && pnpm dev   # → http://localhost:3224
pnpm test:ci && pnpm build # 测试 + 构建
```

**默认账户**（Mock）：`admin@cloudpivot.local` / `admin2026` · `dev@cloudpivot.local` / `dev2026` · Ghost 免密。

## 🧠 三大通用能力

1. **登录页** —— YYC³ Admin 品牌 + Ghost Mode，`yyc3:admin:session` 独立命名空间；
2. **AI 浮窗（每项目必带项）** —— 治理智能助理：系统健康总览 / 用户权限审计 / 安全扫描执行 /
   配置漂移检测 / 审计日志分析 / 性能瓶颈诊断 / 环境变量核对 / 存储清理建议 / 会话管理 / 合规报告
   （五分类：系统/安全/配置/审计/数据），预设：周度审计报告 / 权限矩阵 / 安全基线检查 / 容量规划 / 变更审批单；
3. **系统管理** —— **全量形态定义者**：本应用即"最小集/增强项"规范的全量参照（12 分区不精简）。

## 📦 桌面端

Electron 41 · appId `com.yyc3.app.admin` · 端口 3224/3624 · `public/yyc3-icons/` 五端图标。

---

## 🤝 贡献 / 📜 行为准则 / 🔒 安全 / 📄 许可

[CONTRIBUTING.md](./CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [SECURITY.md](./SECURITY.md)（上报 admin@0379.email）· [MIT License](./LICENSE)

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
