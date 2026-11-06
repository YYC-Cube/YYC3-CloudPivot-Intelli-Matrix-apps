---
file: YYC3-Ops-Readme.md
title: YYC³ Ops 深度技术分析拆分架构 Readme
description: YYC³ Ops 运维管理应用 — 操作中心/服务闭环/文件/数据库管理/Docker/报表导出的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, ops, docker, database, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: advanced
---

# YYC³ Ops 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-ops` 承接源项目「运维管理」一级导航全域：操作中心、服务闭环、文件管理、宿主机文件、数据库管理、连接配置/测试、报表导出、Docker 管理。是十应用中**体量最大**（src 604 文件）的应用，覆盖「操作 → 闭环 → 报表」的运维处置链。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-ops` · dev **3222** / 生产 **3622** |
| 规模 | src 604 文件（246 tsx + 358 ts，全仓第一）· 组件文件 77 |
| 路由 | `/` · operations · files · host-files · database · db-connections · loop · reports · export-center · connection-test · connection-monitor · docker + settings/users/theme/audit/storage/env-config/rbac |
| 独有库 | `lib/docker-observer.ts`（Docker 观测） |
| 冗余 | ✅ 已清零（2026-11-07：ai-family 副本 49 文件 + modules/modules 60 文件零引用删除，commit db6b7ba） |

## 三、目录结构（实测）

```
yyc3-ops/src/app/modules/
├── ops/          # ★ 20 文件：OperationCenter · OperationChain · OperationLogStream ·
│                #   OperationTemplate · OperationCategory · LoopStageCard · ServiceLoopPanel ·
│                #   DockerPanel · FileBrowser · HostFileManager · LocalFileManager ·
│                #   DatabaseManager · DatabaseConnectionPanel · ConnectionMonitorPanel ·
│                #   ServiceConnectionTest · ConfigExportCenter · ReportGenerator ·
│                #   ReportExporter · LogViewer
├── ai-family/    # ⚠ 完整 AIFamilyPage 副本（待移除）
├── admin/ · shared/
└── modules/      # ⚠ 嵌套残留（待清理）
```

## 四、核心资产

- **操作中心体系**（Operation 五件套 + useOperationCenter + operation-types）：操作模板、分类、链路、日志流——运维操作的工单化；
- **服务闭环**（ServiceLoopPanel + LoopStageCard + useServiceLoop + service-loop-types）：从告警跟进（monitor）到处置闭环的落地端；
- **文件双栈**（FileBrowser + HostFileManager + LocalFileManager + useHostFileSystem/useLocalFileSystem）：经 Electron IPC（file:* 通道）操作宿主机与本地文件——ipc-types 契约的最大消费方；
- **数据库管理**（DatabaseManager + DatabaseConnectionPanel + db-conn slice）：直连 src/database 引擎的连接池/查询缓存管理台；
- **Docker 观测**（DockerPanel + docker-observer）：容器状态面板；
- **报表导出**（ReportGenerator/ReportExporter + useReportExporter + report-export-types）。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| 操作与闭环 | `components/`：OperationCenter/Chain/Category/Template/LogStream、ServiceLoopPanel、LoopStageCard、ConfigExportCenter、ReportGenerator/Exporter、LogViewer |
| 文件管理 | `FileBrowser.tsx`、`HostFileManager.tsx`、`LocalFileManager.tsx`、`hooks/useHostFileSystem.ts`、`useLocalFileSystem.tsx`、`types/host-fs-types.ts`、`filesystem-types.ts` |
| 数据库 | `DatabaseManager.tsx`、`DatabaseConnectionPanel.tsx`、`ServiceConnectionTest.tsx`、`ConnectionMonitorPanel.tsx` + `src/database/` 引擎 |
| 状态 | `store/slices/`：fs、db-conn、log、offline |
| 运维库 | `lib/disaster-recovery.ts`（数据备份）、`full-backup.ts`、`deployment-manager.ts`、`security-audit.ts`（审计侧支撑） |

## 六、依赖关系与拆分要点

- **依赖核心**：Electron IPC 契约（src/shared/ipc-types）、src/database 引擎、ui 原子、useWebSocketData；
- **与 monitor**：服务闭环消费监控跟进（follow-up），两侧共享 followup/service-loop 类型（须上浮核心类型包）；OperationChain/ConnectionMonitorPanel 两应用同源组件，收敛后各自保留路由入口；
- **剥离项**：✅ 已完成（2026-11-07 · db6b7ba）——完整 ai-family 副本与 `modules/modules` 嵌套残留均已按零引用死簇删除。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 运维处置链自洽（操作/文件/数据库/Docker/报表），体量最大 |
| 2 | ai-family 副本 | ✅ 已移除（2026-11-07 · db6b7ba，零引用死簇 49 文件） |
| 3 | `modules/modules` 嵌套 | ✅ 已清零（2026-11-07 · db6b7ba，60 文件） |
| 4 | 跨域类型共享 | ⏳ followup/service-loop 类型与 monitor 双头维护，待上浮 |
| 5 | plist 规范 | ⏳ `com.yyc3.dashboard` 模板名待统一 |

## 八、验收对照

- ✅ 功能回归：对照导航截图「一级导航-运维管理」9 张（数据库管理/操作中心/宿主机文件/文件管理/连接测试/报表导出/连接配置/服务闭环/数据备份）逐页一致；
- ✅ 七应用阶段终审验收通过（审核报告 yyc3-ops 篇）；
- ⏳ Electron IPC 文件操作在桌面端的全量回归随阶段 5 复测。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.1.0 | 2026-11-07 | 冗余清零同步（db6b7ba：ai-family 副本 49 文件 + modules/modules 60 文件零引用删除） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：运维处置链资产分析、最大冗余定位与剥离清单 | YYC³ Team |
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
