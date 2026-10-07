<!--
@file: CHANGELOG.md
@description: yyc3-gateway（YYC³ Gateway · 0379-World 控制台）变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [gateway], [changelog]
@trace_id: YYC3-gateway-changelog-20261007-001
-->

# 变更日志 · yyc3-gateway

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org)。

## [1.0.0] — 2026-10-07 · 独立运营首发（远程三仓工程第 1 应用）

### 🎉 里程碑

**yyc3-gateway 从家族 `yyc3-monitor` 克隆裁剪为 YYC3-0379-World 的本地控制面应用**（远程三仓·独立应用工程首个落地）。

### ✨ 新增

- 应用身份：`yyc3-gateway` v1.0.0 / appId `com.yyc3.app.gateway` / dev 3227 / 生产 3627 / 存储 `yyc3:gateway:*`
- **上游池时钟核心页**（AI-Family 时钟布局语义置换）：12 刻度表盘 × 六上游位 × 主用指针 × 中央 QPS/时钟
- `/traffic` P0 三件套 + token 预算水位线；`/canary` 事件时间线（只读）；`/models` `/playground` `/embeddings` `/knowledge` 正身页
- 对接层：`/api/gw/*` 反代（vite + deploy/server.mjs 双通道）+ `lib/gateway-api.ts` 三级降级链 + `X-YYC3-Upstream` 契约透传
- AI 浮窗「Gateway 枢机」：10 命令 + 5 预设 + 网关域 Mock 词表，配置抽离 `ai-assistant-config.ts`
- RBAC 域化：13 路由 × 14 命令（八角色家族矩阵，canary:switch/registry:write 归 high）

### 🔧 承袭

- 家族 H0：provider 第四内置预设「YYC³ Gateway (0379-World)」（七应用同步分发）
- 浮窗底座/登录/RBAC/i18n/PWA/deploy 形态：完全源码复用自七应用家族

### 📊 验收

全量 3302 测试 / 0 失败 · tsc 0 · build 成功 · dev 3227=200 · 生产 3627=200（launchd 常驻）。详见 SPLIT-REPORT.md。
