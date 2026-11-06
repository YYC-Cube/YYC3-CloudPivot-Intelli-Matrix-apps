<!--
@file: README.md
@description: yyc3-ai-family 项目自述文件 —— 八魂归一的家庭智能中枢
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-family], [readme]
@trace_id: YYC3-ai-family-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# yyc3-ai-family · AI 家庭

### 八魂归一，云枢乃成 —— 八位 AI 家人陪伴的家庭智能中枢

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
[![Coverage](https://img.shields.io/badge/coverage%20%E2%89%A580%25-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)]()
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web%20%C2%B7%20Mobile-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-ai-family** 是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的独立运营应用：
> 以八位 AI 家人（言启·千行 / 语枢·万物 / 预见·先知 / 千里·伯乐 / 元启·天枢 / 智云·守护 / 格物·宗师 / 创想·灵韵）为核心的
> 家庭生活域——家族首页、Family 中心、日程规划、交流分享、学习成长、音乐空间、文娱活动、
> 家人热线、语音系统、数据中心、模型设置、智慧酒店、多端集群，18 个子页一站式家庭智能中枢。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*八魂归一 · 云枢乃成*

</div>

---

## 📑 目录

- [✨ 功能特性](#-功能特性)
- [🚀 快速开始](#-快速开始)
- [📜 脚本一览](#-脚本一览)
- [📁 目录结构](#-目录结构)
- [🧠 三大通用能力](#-三大通用能力)
- [🎨 设计语言](#-设计语言)
- [🌐 国际化](#-国际化)
- [📦 桌面端](#-桌面端)
- [🤝 贡献指南](#-贡献指南)
- [🔒 安全政策](#-安全政策)
- [📄 许可证](#-许可证)

---

## ✨ 功能特性

| 域 | 子页 | 说明 |
|----|------|------|
| 家庭中枢 | `home` 家族首页 / `center` Family中心 | 钟表轮盘式八位家人总览与唤起 |
| 规划成长 | `planning` 家族规划 / `learn` 学习成长 / `growth` 共同成长 | 家庭日程、学习计划、成长轨迹 |
| 沟通交流 | `chat` 交流中心 / `comm` 通讯中心 / `phone` 家人热线 / `share` 分享空间 | 家人对话、通讯与分享 |
| 文娱创作 | `music` 音乐空间 / `fun` 文娱中心 / `activities` 活动中心 | 家庭曲库、文娱推荐、活动策划 |
| 智能底座 | `models` 模型设置 / `voice` 语音系统 / `data` 数据中心 | 家人模型分配、语音配置、数据中枢 |
| 场景扩展 | `settings` Family设置 / `hotel` 智慧酒店 / `cluster` 通信基站 | 家庭 UI 偏好与场景延伸 |
| 系统管理 | `/users` `/settings` `/theme` `/storage` `/data-editor` | 用户 / 设置 / 主题 / 存储 / 数据管理 |

**核心亮点**：八位家人情感可视化（EmotionRipple / EmotionVisualizer）、本地音乐曲库（D-Music）、
AI 浮窗家庭副驾（家庭日报 / 学习规划 / 活动策划 / 情感分析 / 旅行计划五大预设）、
Ghost 免密模式、双语 i18n、PWA 离线、Electron 三平台桌面端。

## 🚀 快速开始

```bash
# 环境要求：Node ≥ 20 / pnpm ≥ 9
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器 → http://localhost:3220
pnpm test:ci          # 运行全部单元测试
pnpm build            # 生产构建
pnpm electron:dev     # Electron 桌面端开发模式
```

**默认账户**（Mock 认证）：`admin@cloudpivot.local` / `admin2026` · `dev@cloudpivot.local` / `dev2026` ·
或点击 **Ghost 模式** 免密进入（`VITE_ENABLE_GHOST_MODE=true`）。

## 📜 脚本一览

| 命令 | 说明 |
|------|------|
| `pnpm dev` | Vite 开发服务器（端口 3220） |
| `pnpm build` | 类型检查 + 生产构建 |
| `pnpm electron:dev` / `build:mac` / `build:win` / `build:linux` | 桌面端开发 / 三平台打包 |
| `pnpm test` / `test:ci` / `test:coverage` | Vitest 单测 / CI 模式 / 覆盖率 |
| `pnpm test:e2e` | Playwright 端到端测试 |
| `pnpm type-check` / `lint` | TypeScript 检查 / ESLint |
| `pnpm check-headers` / `check:testid` | 文件标头 / testid 规范检查 |

## 📁 目录结构

```
yyc3-ai-family/
├── src/
│   ├── main.tsx                  # 入口
│   └── app/
│       ├── App.tsx / routes.tsx  # 认证 + 路由（AI 家庭域 + 系统管理组）
│       ├── modules/
│       │   ├── ai-family/        # AI 家庭域（18 子页 + 3 专属 slices）
│       │   ├── admin/            # 系统管理（设置/用户/存储/数据管理）
│       │   ├── dev/              # 仅保留主题定制器
│       │   └── shared/           # Layout / Login / AIAssistant / CommandPalette
│       ├── components/ui/        # shadcn 基础组件（47 件）
│       ├── store/  slices/       # Zustand 统一状态
│       ├── lib/                  # 服务层（认证/推理/存储/连接测试）
│       ├── hooks/  types/  i18n/ # 双语 zh-CN / en-US
│       └── __tests__/            # 单元测试 + e2e
├── electron/                     # 主进程 / preload / IPC
├── deploy/                       # 零依赖静态服务器 / nginx
├── public/                       # yyc3-icons 全端 Logo / 顶图 / 插图 / 曲库
├── LICENSE  CODE_OF_CONDUCT.md  CONTRIBUTING.md  SECURITY.md
└── SPLIT-REPORT.md               # 拆分验收报告
```

## 🧠 三大通用能力

1. **登录页** —— 深色渐变 + Ghost Mode 动画，`yyc3:ai-family:session` 独立命名空间，
   admin / developer 双角色 + 幽灵免密，8 小时会话；
2. **AI 浮窗** —— 右下角可拖拽悬浮球（⌘J），五 Tab（对话/命令/提示词/设置/总览），
   10 条家庭专属命令 + 5 条家庭 Prompt 预设，底座支持智谱 / DeepSeek / Ollama / WebGPU；
3. **系统管理** —— 设置（9 分区精简版）/ 用户管理 / 主题定制 / 存储管理 / 数据管理，
   状态存储命名空间 `yyc3:ai-family:*`。

## 🎨 设计语言

深空蓝黑底（`#040814`）+ 科技青（`#00d4ff`）+ 生命绿（`#00ff88`）HUD 风格；
GlassCard 玻璃拟态、EmotionRipple 情感涟漪、钟表轮盘家人总览；双主题（THEME_MODERN / THEME_ANCIENT）。

## 🌐 国际化

自研 i18n（Context + `yyc3:ai-family:locale` 持久化），`src/app/i18n/{zh-CN,en-US}.ts` 全量词条，
顶栏一键切换。

## 📦 桌面端

Electron 41：Mac（dmg · hiddenInset 标题栏 · 托盘 · 自动更新）/ Win（nsis）/ Linux（AppImage · deb）。
appId：`com.yyc3.app.ai-family`，图标取自 `public/yyc3-icons/`。

---

## 🤝 贡献指南

欢迎参与！请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) —— 提交规范 `{type}: {description}`（feat/fix/docs/test/refactor/chore），
PR 前请跑 `pnpm type-check && pnpm test:ci`。

## 📜 行为准则

参与本项目即代表同意 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)（贡献者公约 v2.0）。

## 🔒 安全政策

漏洞请勿公开 issue，按 [SECURITY.md](./SECURITY.md) 私信 **admin@0379.email**；
apiKey 仅存本地（明文遮蔽显示），请勿提交任何密钥。

## 📄 许可证

[MIT License](./LICENSE) · Copyright © 2026 YanYuCloudCube Team

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³ AI Family · 八魂归一 · © 2026 YanYuCloudCube

联系：admin@0379.email · 遵循 [LICENSE](./LICENSE) 与 [行为准则](./CODE_OF_CONDUCT.md)

</div>
