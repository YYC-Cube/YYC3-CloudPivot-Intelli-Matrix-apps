<!--
@file: README.md
@description: yyc3-ai-assistant 项目自述文件 —— 智能助理（浮窗正身化）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-assistant], [readme]
@trace_id: YYC3-ai-assistant-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# yyc3-ai-assistant · 智能助理

### YYC³ CloudPivot Intelli-Matrix 家族 · 对话主界面与多模型底座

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
[![Ollama](https://img.shields.io/badge/local-Ollama-635BFF?style=flat-square)]()
[![WebGPU](https://img.shields.io/badge/browser-WebGPU-orange?style=flat-square)]()

[![Tests](https://img.shields.io/badge/tests-vitest%20%E2%9C%85-brightgreen?style=flat-square)]()
[![Coverage](https://img.shields.io/badge/coverage-guarded-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)]()
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-ai-assistant** 是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的**收官应用**：
> 原全局 AI 浮窗（AIAssistant.tsx）的**正身化**——全屏智能对话（真实 BigModel SDK 流式通道）、
> 命令中心、Prompt 库（本地 CRUD 持久化）、模型提供方管理、AI 连接诊断，
> 底座 = 智谱 BigModel · DeepSeek · 本地 Ollama · 浏览器 WebGPU 四通道。
> 原浮窗保留为全局轻量唤起（⌘J）——"浮窗是快捷方式，本页是正身"。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*云枢矩阵 · 智联万物*

</div>

---

## ✨ 功能特性

| 路由 | 说明 |
|------|------|
| `/chat`（默认） | 智能对话主界面：SDKChatPanel 全屏形态，流式输出，模型已配置即真连 |
| `/commands` | 命令中心：10 条助理命令（会话/模型/连接/提示词四分类），路由联动 |
| `/prompts` | Prompt 库：5 预设 + 自定义 CRUD（localStorage 持久化），一键应用至对话 |
| `/models` | 模型提供方：Provider 增删改 + 能力矩阵 |
| `/ai-diagnosis` | AI 诊断：四类连接自检（AI/Ollama/WS/DB） |
| `/sdk-chat` | SDK 对话（独立面板形态，无 key 自动降级 Mock） |
| `/users` `/settings` `/theme` | 系统管理最小集（设置含模型默认值） |

**底座引擎**：`provider-slice`（Provider 注册）· `inference-engine`（Ollama + WebGPU 双后端）·
`connection-test-engine`（连接自检）· `zhipu-ai-service` · `useBigModelSDK`（chat-stream/image-gen/tts/stt/video-gen）·
`ai-service-manager`（队列/缓存/延迟统计）。

## 🚀 快速开始

```bash
pnpm install && pnpm dev   # → http://localhost:3226
pnpm test:ci && pnpm build
```

**默认账户**（Mock）：`admin@cloudpivot.local` / `admin2026` · Ghost 免密。
**接真模型**：设置/模型提供方 → 配置智谱/DeepSeek key 或本地 Ollama（`http://localhost:11434`）。

## 🧠 三大通用能力（本应用 = 定义者）

1. **登录页** —— YYC³ AI Assistant 品牌 + `yyc3:ai-assistant:session`；
2. **AI 浮窗（每项目必带项的本体）** —— 本应用将浮窗能力正身化为五页；原浮窗保留 ⌘J 全局唤起，
   预设与命令中心共享配置（`ai-assistant-config.ts`）；
3. **系统管理** —— 最小集，设置页含模型默认值管理。

## 🔒 安全

apiKey 仅存本地（输入框遮蔽显示 `sk-xxxx`），不上传任何远端；隐私模式命令可停用会话历史。

---

## 🤝 贡献 / 📜 行为准则 / 🔒 安全 / 📄 许可

[CONTRIBUTING.md](./CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [SECURITY.md](./SECURITY.md)（admin@0379.email）· [MIT License](./LICENSE)

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
