---
file: YYC3-Admin-Readme.md
title: YYC³ Admin 深度技术分析拆分架构 Readme
description: YYC³ Admin 系统管理应用 — 用户/RBAC/审计/安全/配置中心的深度技术分析、源码映射与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, admin, system-management, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: intermediate
---

# YYC³ Admin 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-admin` 承接源项目「系统管理」一级导航全域：用户管理、RBAC、统一设置、安全监控、操作审计、配置中心、变量中心、环境变量、数据编辑、PWA 管理、存储配置。它是规划名单中「yyc3-system-management」应用位的**实际承担者**（该规划位由此应用覆盖，不再重复建设）。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-admin` v1.0.0 · dev **3224** / 生产 **3624**（plist `com.yyc3.dashboard` 模板名） |
| 规模 | src 595 文件（207 tsx + 388 ts）· 组件文件 53 |
| 路由 | `/` · unified-settings · users · settings · audit · security · config-center · variables · env-config · data-editor · performance · pwa · storage · theme · rbac |
| 部署 | server.mjs（278 行零依赖 Node 静态 + Ollama 反代）+ nginx.conf（listen 3624）+ launchd plist |

## 三、目录结构（实测）

```
yyc3-admin/src/app/modules/
├── admin/        # ★ 核心：22 组件（UserManagement · SystemSettings · UnifiedSettingsPanel ·
│                 #   OperationAudit · SecurityMonitor · ConfigCenter · VariableCenter ·
│                 #   EnvConfigEditor · DataEditorPanel · RbacCenter · StorageManager ·
│                 #   PerformanceMonitor · PWA 系列 · NetworkConfig …）
├── shared/       # Layout/Sidebar/TopBar/Login/CommandPalette 等 19 个（模板层）
├── dev/          # ThemeCustomizer
└── modules/      # ⚠ 嵌套残留（admin/dev/monitor/ops/shared 二次嵌套，待清理）
```

## 四、核心资产

- **RBAC 权限中心**（RbacCenter）：家族内最完整的角色-权限模型实现，可上浮为核心权限服务的参照实现；
- **配置/变量双中心**（ConfigCenter + VariableCenter）：源项目 `config/page-config.ts`（PAGE_REGISTRY 页面注册表）与 `variable-center.ts` 的消费端，配置驱动原则的样板；
- **统一设置面板**（UnifiedSettingsPanel / SystemSettings）：十一项系统设定（通用/安全/存储/集群/模型/AI-LLM/PWA 离线/WebSocket/通知/环境变量/高级）的宿主；
- **数据编辑器**（DataEditorPanel/Tables）：直连 src/database 引擎的数据管理界面。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| admin 22 组件 | `src/app/components/`：SystemSettings、UnifiedSettingsPanel、UserManagement、ConfigCenter、VariableCenter、EnvConfigEditor、PageConfigEditor、SecurityMonitor、OperationAudit、PerformanceMonitor、PWAInstallPrompt、PWAStatusPanel、StorageConfigPanel、NetworkConfig、DataEditorPanel(Tables)、ThemeCustomizer、Login 等 |
| 状态 | `store/slices/`：user-mgmt、settings-ssot、ui-prefs、app |
| 配置 | `config/page-config.ts`、`config/variable-center.ts`、`config/design-system.ts` |
| 服务 | `services/storageManager.ts`、`lib/config-validator.ts`、`lib/yyc3-storage.ts` |

## 六、依赖关系与拆分要点

- **依赖核心**：ui 原子、AppShell、useSettingsStore/usePersistedState、storageManager、env-config——本应用是核心层「非业务设置能力」的最大消费方；
- **被依赖（模板层）**：`modules/shared` 的 19 个布局/通用组件与 `modules/admin` 一起构成了其他九应用的模板底座；workspace 化后 admin 模块保留本应用私有，shared 层上浮 `@yyc3/core`；
- **跨应用一致性**：每个应用都带一份「瘦身 admin」支撑页（settings/users/rbac/theme）——统一以「admin 域核心组件 + 各应用配置裁剪」收敛，禁止继续复制。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 系统管理域最完整实现（含 RbacCenter），可直接作为 system-management 域的权威源 |
| 2 | `modules/modules` 嵌套残留 | ✅ 已清零（2026-11-07：60 文件/904K 零引用死簇删除，commit db6b7ba；tsc/测试/build 三绿复验） |
| 3 | plist 规范 | ⏳ `com.yyc3.dashboard` 模板名 + 旧机器路径（`/Users/yanyu/Cloudpivotintellimatrix`），待统一为 `com.yyc3.app.admin(.server).plist` 并参数化 |
| 4 | 模板副本收敛 | ⏳ shared/admin 副本待 workspace 化后改为包引用 |

## 八、验收对照

- ✅ 功能回归：对照导航截图「一级导航-系统管理」20 张（系统设置 9 张：统一设置/用户管理/安全监控/操作审计/性能监控/数据管理/环境变量/PWA 管理/系统管理 + 二级「系统设定」11 项）逐页一致；
- ⏳ 性能基准与 plist 统一随阶段 4/5 验收。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.1.0 | 2026-11-07 | modules/modules 死簇清零同步（db6b7ba：60 文件/904K 零引用删除） | YYC³ Team |
| v2.0.1 | 2026-11-07 | 自查整改：第八节截图数校准为 20 张（补系统设置-环境变量、系统设置-系统管理，实测） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：工程事实、目录结构、核心资产、源码映射与遗留问题 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版占位 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
