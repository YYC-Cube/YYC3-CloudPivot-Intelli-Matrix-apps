---
file: docs/04-API-接口概览.md
title: YYC³ 十应用家族 — API 接口概览
description: Electron IPC 通道面、共享包导出面、三级降级数据链路与外部端点约定
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-12-05
updated: 2026-12-05
status: stable
tags: [api, ipc, electron, packages]
category: api
language: zh-CN
audience: developers
complexity: intermediate
---

# 04 · API — 接口概览

> **_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
> ***Words Initiate Quadrants, Language Serves as Core for the Future***
> 万象归元于云枢 ｜ 深栈智启新纪元
> ***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***

---

> 本仓为控制面前端家族，无自建 REST 服务端；「API 面」由三部分构成：**Electron IPC 通道**、**共享包导出**、**外部端点消费**。

## 一、Electron IPC 通道（每应用同构）

注册入口：`electron/main.ts → registerAllIPCHandlers() + registerDatabaseHandlers()`

| 文件 | 职责 | 安全约定 |
|---|---|---|
| `electron/ipc-handlers.ts` | 窗口控制 / 系统集成 / 更新检查等通用通道 | preload contextBridge 白名单暴露，渲染进程零 node 权限 |
| `electron/database-handlers.ts` | 本地数据存取通道（走 @yyc3/database 数据访问层） | 同上；数据落 electron-store |
| `electron/permission-manager.ts` | 桌面权限（摄像头 / 麦克风等）申请仲裁 | 按需弹出，最小权限 |

调用链：渲染进程 → `preload.ts`（contextBridge）→ ipcMain.handle → 主进程模块。新增通道必须三处同步（main / preload / handler）并在本文档挂号。

## 二、共享包导出面

| 包 | 导出内容 | 消费方式 |
|---|---|---|
| `@yyc3/shared` | 家族统一类型、zod schema、工具函数（exports 字段分入口） | `link:../../packages/shared` |
| `@yyc3/database` | 数据访问层（依赖 shared 的 schema 校验） | `link:../../packages/database` |
| `@yyc3/ui` | 49 个原子组件（Radix + CVA + Tailwind，peer react 18\|19） | npm `^2.0.2` |

> ⚠️ 仓内 `packages/ui`（0.1.0 private）为 P2 迁移坑位，**尚未被应用消费**——动 UI 原子请以 npm 发布版 2.0.2 为真值源。

各包精确导出清单以 `packages/<pkg>/package.json` 的 `exports` 字段与源码为真值；本文档不复制清单防漂移。

## 三、外部端点消费（三级降级链）

家族红线第一条的数据链路约定：

```mermaid
flowchart LR
    ENV["VITE_YYC3_* 环境变量<br/>（缺失不影响运行）"] --> LIVE["真连<br/>（Supabase / Ollama / Subsonic 等）"]
    LIVE -->|失败/未配| DEGRADED["样例数据<br/>（UI 挂 degraded 徽标）"]
    DEGRADED -->|无样例| MOCK["Mock 数据"]
    MOCK --> NEVER["永不硬崩"]
```

- **Supabase**：ai-family / admin 等应用经 `@supabase/supabase-js`（Key 经控制台 UI 填入，不入库）。
- **Ollama**：gateway / digital-human / comic-drama 经 launchd 注入 `OLLAMA_HOST=127.0.0.1:11434`；gateway 另有 `GW_HOST/GW_PORT`（8000）本地网关端点。
- **Subsonic**：music 应用音乐库兼容层。
- 环境变量命名空间：仅 `VITE_YYC3_*` 被消费；`.env` 不入 git。

## 四、生产端口面

server.mjs 各应用静态托管 dist/：`http://<host>:362X`（gateway / digital-human / comic-drama 绑 `0.0.0.0`，其余默认回环）。完整端口矩阵见 [架构总览 §四](02-架构-架构总览.md#四端口矩阵与进程模型)。

---

<div align="center">

**_YYC³_**（YanYuCloudCube™ · 注册商标）｜ 言启象限 | 语枢未来
***Words Initiate Quadrants, Language Serves as Core for the Future***
万象归元于云枢 | 深栈智启新纪元
***All things converge in the cloud pivot; Deep stacks ignite a new era of intelligence***
**Copyright © YanYuCloudCube Team — Since 2026**

</div>
