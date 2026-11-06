<!--
@file: README.md
@description: yyc3-music 项目自述文件 —— 音乐空间
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [music], [readme]
@trace_id: YYC3-music-readme-20261006-001
-->

<div align="center">

<img src="./public/yyc3-matrix.png" alt="YYC³ Matrix" width="100%"/>

# yyc3-music · 音乐空间

### YYC³ CloudPivot Intelli-Matrix 家族 · 家庭音乐中枢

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
[![WebAudio](https://img.shields.io/badge/可视化-Web_Audio_API-ff6600?style=flat-square)]()

[![Tests](https://img.shields.io/badge/tests-vitest%20%E2%9C%85-brightgreen?style=flat-square)]()
[![Coverage](https://img.shields.io/badge/coverage-guarded-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)]()
[![Platform](https://img.shields.io/badge/platform-macOS%20%C2%B7%20Win%20%C2%B7%20Linux%20%C2%B7%20Web-lightgrey?style=flat-square)]()

**🏗️ 五高架构：** [![高可用](https://img.shields.io/badge/高可用-High_Availability-00ff88?style=flat-square)]() [![高性能](https://img.shields.io/badge/高性能-High_Performance-00d4ff?style=flat-square)]() [![高安全](https://img.shields.io/badge/高安全-High_Security-bf00ff?style=flat-square)]() [![高扩展](https://img.shields.io/badge/高扩展-High_Scalability-ffdd00?style=flat-square)]() [![高智能](https://img.shields.io/badge/高智能-High_Intelligence-ff69b4?style=flat-square)]()

</div>

> **yyc3-music** 是从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分出的独立运营应用
> （原 ai-family「音乐空间」子页的正身化）：家庭播放器、封面流（CoverFlow）、
> Web Audio 音频可视化、黑胶唱机（VinylPhotoPlayer）、智能歌单生成（SmartPlaylistGenerator）、
> AI 歌词实验室、语音控制（VoiceCommandParser + MusicEventBus），
> 本地曲库 D-Music + Music-Mp3（134MB 随应用分发）。

<div align="center">

<img src="./public/yyc3-family.png" alt="YYC³ Family" width="480"/>

*星夜漫游 · 亲子同听*

</div>

---

## ✨ 功能特性

| 路由 | 说明 |
|------|------|
| `/music`（默认）· `/playlist` | 音乐空间主页：播放器 + CoverFlow 封面流 + AudioVisualizer 可视化 + 黑胶唱机 + 智能歌单 |
| `/lyrics` | AI 歌词实验室：主题/风格生成（LyricsGenerator 引擎） |
| `/voice-control` | 语音控制台：自然语言点歌/切歌/音量（VoiceCommandParser） |
| `/users` `/settings` `/theme` `/storage` | 系统管理最小集 + 曲库存储增强 |

**引擎亮点**：useAudioEngine（Web Audio 播放引擎）、EmotionMusicBridge（情绪→音乐桥）、
MusicEventBus（播放指令总线）、SmartPlaylistGenerator（智能歌单）、AI 浮窗音乐助理（必带项）。

## 🚀 快速开始

```bash
pnpm install && pnpm dev   # → http://localhost:3225
pnpm test:ci && pnpm build
```

**默认账户**（Mock）：`admin@cloudpivot.local` / `admin2026` · Ghost 免密。

## 🧠 三大通用能力

1. **登录页** —— YYC³ Music 品牌 + Ghost Mode，`yyc3:music:session` 命名空间；
2. **AI 浮窗（必带项）** —— 音乐智能助理：每日歌单推荐/相似歌曲发现/歌词生成/mood 配乐/播放统计/
   音效预设/定时关闭/语音点歌/曲库备份/均衡器建议（六分类：歌单/发现/歌词/情绪/语音/数据），
   预设：写一首歌/生成歌单/歌词续写/场景配乐/音乐分析；
3. **系统管理** —— 最小集（用户/设置/主题）+ 曲库存储增强（/storage），命名空间 `yyc3:music:*`。

---

## 🤝 贡献 / 📜 行为准则 / 🔒 安全 / 📄 许可

[CONTRIBUTING.md](./CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [SECURITY.md](./SECURITY.md)（admin@0379.email）· [MIT License](./LICENSE)

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
