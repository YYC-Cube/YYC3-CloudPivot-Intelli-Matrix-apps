---
@file: E4-PWA深化与移动壳-实施方案.md
@description: yyc3-ai-family E4 演进项落地实施方案 —— PWA 深化（manifest 品牌化 + SW 离线缓存）+ Capacitor 移动壳配置位
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-family], [E4], [演进], [pwa], [capacitor]
@trace_id: YYC3-aifamily-e4-pwa-20261006-001
---

# yyc3-ai-family · E4 PWA 深化与移动壳 · 落地实施方案

> **衔接链**：[终审审核报告](../YYC3-应用拆分-提示词闭环/审核报告/YYC3-审核报告-ai-family.md)演进建议 E4（序列末项）
> → 本方案 → 代码落地 → 闭环验证 → 审核报告标记。
> 前置：E1/E2/E3 ✅。对标溯源：HA 2026.1 移动端重设计 + PWA 最佳实践（网络优先导航/缓存优先静态资源）。

---

## 一、八要素规划

### ① 角色定位
你是资深 PWA/混合应用工程师，精通 Service Worker 生命周期管理与 Capacitor 混合壳工程化。

### ② 背景注入
- 既有：manifest.json（基线品牌未换）、index.html 图标/manifest 链接齐、PWAInstallPrompt 组件、useYYC3Head theme-color；**无 Service Worker**（不可离线）；yyc3-icons 五端图标齐（E4 资产位已备）；
- 部署：静态服务器 :3620（SPA 回退已有）。

### ③ 任务目标
① manifest AI Family 品牌化；② Service Worker 离线缓存（导航网络优先回退缓存 / 哈希资源缓存优先 / API 与跨域直连）生产注册；③ Capacitor 移动壳**配置位**（JSON 配置 + 落地手册，iOS/Android 平台按需 `cap add`）。

### ④ 范围约束
- **做**：manifest 品牌化 / `public/sw.js`（版本化缓存 + 三策略路由）/ main.tsx 生产注册 / `capacitor.config.json` / PWA 资产测试；
- **不做**：@capacitor/* 依赖安装与 ios/android 平台编译（需 Xcode/Android SDK，落地手册进文档）；推送（usePushNotifications 已有）；后台同步。
- **禁**：SW 缓存 `/api/` 与跨域请求（Ollama 反代不可被缓存污染）；开发模式注册 SW（防 dev 缓存污染）；破坏绿池。

### ⑤ 执行步骤
P1 manifest 品牌化 → P2 sw.js 三策略 → P3 main.tsx PROD 注册 → P4 capacitor.config.json → P5 PWA 资产测试 → P6 闭环 + 回写。

### ⑥ 输出契约
manifest.json（品牌化）· public/sw.js · main.tsx 增量 · capacitor.config.json · `__tests__/pwa-assets.test.ts` · 本文档。

### ⑦ 验收标准
✅ manifest 名称/描述为 AI Family 品牌，图标文件磁盘存在；
✅ sw.js 构建后进入 dist，版本化缓存名，含 `/api/` 与跨域 bypass；
✅ 注册仅 PROD（代码路径断言）；
✅ capacitor.config.json 就位（appId/webDir 正确）；
✅ tsc 0 / 全量 vitest 绿 / build OK / dev 3220。

### ⑧ 反馈迭代
不过 → 修复 → 复测 → §四记录。

---

## 二、技术设计

```
main.tsx (PROD) ──register──► sw.js
  install：预缓存 /  + /index.html + /manifest.json → skipWaiting
  activate：清理旧版本缓存 → clients.claim
  fetch 路由：
    navigate → 网络优先，失败回缓存 index.html（离线可用）
    /assets/*（哈希）→ 缓存优先
    其余同源 GET → stale-while-revalidate
    /api/* 与跨域 → 直连 bypass
Capacitor（配置位）：capacitor.config.json { appId: com.yyc3.app.ai-family, webDir: dist }
  落地手册：pnpm add -D @capacitor/cli @capacitor/core → npx cap add ios|android → cap sync
```

## 三、工作量

manifest+SW 0.5 天 · 注册+Capacitor 配置 0.5 天 · 测试与闭环 0.5 天。

## 四、落地记录 ✅（2026-10-06）

| 项 | 结果 |
|----|------|
| manifest 品牌化 | ✅ 「YYC³ AI Family · 八魂归一的家庭智能中枢」/ short_name "AI Family"（单测断言）|
| SW 三策略 | ✅ `public/sw.js`（版本化缓存 yyc3-ai-family-v1；导航网络优先回退 index.html；/assets 缓存优先；其余 SWR；/api 与跨域 bypass）|
| 生产注册 | ✅ main.tsx 仅 PROD 注册（`import.meta.env.PROD` + capability 守卫，失败静默不阻断）|
| Capacitor 配置位 | ✅ `capacitor.config.json`（appId com.yyc3.app.ai-family / webDir dist / androidScheme https）；落地手册：`pnpm add -D @capacitor/cli @capacitor/core` → `npx cap add ios|android` → `npx cap sync` |
| 资产测试 | ✅ 新增 5 项全绿（manifest 品牌+图标磁盘存在+SW 策略+bypass+capacitor）|
| 回归影响 | 全量结果见审核报告回填 |

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
