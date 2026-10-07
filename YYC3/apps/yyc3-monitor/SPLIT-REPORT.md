<!--
@file: SPLIT-REPORT.md
@description: yyc3-monitor 拆分验收报告 —— 按《YYC3-应用拆分-提示词核心闭环》7.3 模板
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [monitor], [split-report], [验收]
@trace_id: YYC3-monitor-split-report-20261006-001
-->

# YYC3 应用拆分验收报告 — yyc3-monitor（YYC3-CloudPivot-Intelli-Matrix）

| 项 | 值 |
|----|-----|
| 拆分日期 | 2026-10-06 |
| 执行者 | ZCode（提示词核心闭环驱动 · 复用 ai-family 样板 12 条范式） |
| 基线版本 | yyc3-cloudpivot-intelli-matrix v3.4.1（`YYC3-CloudPivot Intelli-Matrix`） |
| 应用定位 | **旗舰监控应用**——承袭原项目"数据看盘"核心与注册商标全称 YYC3-CloudPivot-Intelli-Matrix（YanYuCloudCube®） |
| 应用身份 | name `yyc3-cloudpivot-intelli-matrix`（heritage）· version `1.0.0` · appId `com.yyc3.cloud.intelli-matrix`（heritage）· productName `YYC3 CloudPivot Intelli-Matrix` · dev `3221` · 部署 `3621` |

---

## 一、综合总览分析（拆分前架构映射）

| 监控域路由 | 源组件（modules/monitor/） | 状态依赖 | 判定 |
|-----------|--------------------------|---------|------|
| `/` 数据监控 | DataMonitoring | node/metrics/app/log slices + useWebSocketData | ✅ 保留（默认首页） |
| `/patrol` | PatrolDashboard | follow-up-slice | ✅ |
| `/alerts` | AlertRulesPanel | ui-prefs（阈值） | ✅ |
| `/follow-up` `/follow-up-manager` | FollowUpPanel / FollowUpManager / FollowUpCard / FollowUpDrawer | follow-up-slice | ✅ |
| `/ai` | AISuggestionPanel | ai-suggestion-slice | ✅（剥离 AI Family Tab） |
| `/sdk-chat` | SDKChatPanel | sdk-session-slice + provider-slice | ✅ |
| `/connection-monitor` | ops/ConnectionMonitorPanel | db-conn-slice + database/ConnectionManager | ✅ 单文件回移 |
| 跟进链可视化 | ops/OperationChain（FollowUpCard/Drawer 依赖） | types/ChainEvent | ✅ 单文件回移 |

**回移原则**：跨域依赖若被保留域直接使用，按"最小文件回移"处理（ConnectionMonitorPanel、OperationChain），
并在目录注释中标注归属演进（ops 域其余组件归 yyc3-ops）。

## 二、保留与裁剪清单

### 保留

- `modules/monitor/**` 全量（23 文件）+ `modules/shared/**` + `modules/admin/`（SystemSettings/UserManagement/PerformanceMonitor/PWAInstallPrompt/NetworkConfig/PageConfigEditor/StorageSyncStatus）
- `modules/dev/` 仅 ThemeCustomizer + theme/；`modules/ops/` 仅 ConnectionMonitorPanel + OperationChain
- store slices：node/metrics/app/log/network/follow-up/model/provider/ai-suggestion/sdk-session/ui-prefs/offline/user-mgmt/db-conn/settings-ssot
- components/ui 全量、lib/hooks/services 按依赖、i18n 双语、database/ 抽象层、electron/、deploy/
- public：Music 曲库**一并裁剪**（音乐属 ai-family/music 域）——见问题 3

### 裁剪（→ 去向）

| 删除项 | 去向 |
|--------|------|
| `modules/ai-family/**`（含 store/types/lib） | yyc3-ai-family |
| `modules/ops/**` 其余（OperationCenter/文件/数据库/服务闭环/导出） | yyc3-ops |
| `modules/business/**` | 后续业务应用 |
| `modules/ai/**`（ModelProviderPanel/AIDiagnostics） | yyc3-ai-assistant |
| `modules/dev/**` 其余（IDE/终端/设计系统/审计） | yyc3-dev |
| family 域死代码 lib：ai-family-intelligence / family-ai-service / FamilyMusicThemes / FamilyPersonalizedRecommender / LyricsGenerator / MultiTurnDialogManager / VoiceProfileManager（三分类验证：6 DEAD + 1 链式） | — |
| hotel 链：hotel-bridge / ai-family-hotel-manager / ai-family-hotel.types（zhipu 依赖 types 已回移） | — |
| Music-Mp3(115MB) + D-Music(19MB) | yyc3-ai-family 已持有 |
| 对应域测试 69 + admin 遗留 10 + hotel 2 份 | — |

### 改造

| 项 | 旧值 | 新值 |
|----|------|------|
| package name | yyc3-cloudpivot-intelli-matrix (3.4.1) | 同名 **v1.0.0**（heritage 承袭）+ repository 指向 YYC3-Cloud-Intelli-Matrix |
| 端口 | 3218 / 3118 | **3221 / 3621**（vite / electron:dev / deploy 三处同步） |
| localStorage | `yyc3_session` 等 15 键 | **`yyc3:monitor:*`**（41 文件） |
| IndexedDB / Channel | yyc3_matrix / yyc3_storage_sync | **yyc3_monitor / yyc3_monitor_storage_sync** |
| index.html / Electron title | Cloud Intelli-Matrix | **YYC³ CloudPivot Intelli-Matrix · 监控中心** |
| env | ZHIPU_API_KEY 真实值 | 清除（本地配置） |

## 三、三大能力适配（AI 浮窗 = 每项目必带项）

1. **登录页**：heritage 品牌 "YYC³ YanYuCloud / Cloud Intelli-Matrix · 数据看盘" **原样保留**（本应用即 YanYuCloud 看盘正身），命名空间独立 `yyc3:monitor:session`；
2. **AI 浮窗（必带项）**：人设"YanYuCloud 监控智能助理"；命令 10 条 = 总纲 6.2 规定集（实时状态总览/告警根因分析/巡查报告生成/告警规则建议/跟进工单摘要/历史趋势解读/异常检测开关/节点健康巡检/报表导出/静默期设置）；预设 5 条 = 晨间看盘简报/告警复盘/容量规划/周报生成/异常诊断；Mock 词表保留集群/部署/优化/安全/数据库领域（与监控语义天然吻合）；
3. **系统管理**：最小集（用户/设置/主题）+ 监控增强（性能监控 `/performance`）；SystemSettings 保留 network/cluster/websocket 核心分区（监控刚需），剔除 env/designSystem；刷新间隔默认 5s（settings-ssot DEFAULT_RUNTIME 已核实）。

## 四、量化指标实测表

| 维度 | 指标 | 阈值 | 实测 | 结果 |
|------|------|------|------|------|
| 类型 | `tsc --noEmit` | = 0 | **0**（含测试文件） | ✅ |
| 单测 | `vitest run` | 全绿 | **3661 通过 / 0 失败 / 12 跳过**（198 文件，终验 exit 0） | ✅ |
| 覆盖率 | statements | ≥ 58%（过渡） | **60.65%** | ✅ |
| 覆盖率 | lines | ≥ 58%（过渡） | **61.43%** | ✅ |
| 覆盖率 | functions | ≥ 58%（过渡） | **64.92%** | ✅ |
| 覆盖率 | branches | ≥ 45%（过渡） | **47.04%** | ✅ |
| 构建 | `pnpm build` | 成功 | **✓ built（1.11s，懒加载分包正常）** | ✅ |
| 引导 | `pnpm dev` | 3221 可访问 | HTTP 200 · 标题品牌化 | ✅ |
| 隔离 | 基线/兄弟应用引用 | = 0 | 0（grep 验证） | ✅ |
| 残留 | 旧命名空间 | = 0 | 0 | ✅ |
| 标准件 | 第九章检查单 | 6/6 | 齐备（README 含注册商标声明） | ✅ |

## 五、五命令验证记录

| 命令 | 状态 | 备注 |
|------|------|------|
| `pnpm install` | ✅ | 复用范式：预移除 @electron/rebuild + 继承 ai-family pnpm-workspace.yaml（onlyBuiltDependencies） |
| `pnpm dev` | ✅ | 3221 HTTP 200 |
| `pnpm build` | ✅ | 1.11s |
| `pnpm test:ci` | ✅ | 3661/0 |
| `pnpm electron:dev` | ⚠️ | 配置齐备（wait-on 3221），真机待图形环境 |

## 六、问题与修复

| # | 问题 | 根因 | 修复 | 复测 |
|---|------|------|------|------|
| 1 | pnpm install 被 blockExoticSubdeps 拦截 | 同样板范式 3 | 预防性移除 @electron/rebuild（P0 即处理） | ✅ |
| 2 | Sidebar 图标导入残留旧行致语法错误 | 图标块替换未含关闭行 | 去重 `} from "lucide-react";` + 补回 ChevronLeft/Right | ✅ |
| 3 | Music 曲库(134MB)误随复制进入 | 全量复制默认包含 | 删除（音乐资产归 ai-family；monitor 无引用） | ✅ |
| 4 | App.tsx/AISuggestionPanel/types/store 引用已删 ai-family | 家庭域深度耦合 | App 初始化链路移除；AISuggestionPanel 剥离 AI Family Tab；types/store 家庭导出清除 | ✅ |
| 5 | FollowUpCard/Drawer 依赖 ops/OperationChain | 跨域依赖（总览分析阶段预判） | 最小文件回移 ConnectionMonitorPanel + OperationChain | ✅ |
| 6 | zhipu-ai-service 依赖 ai-family-hotel.types | 链式依赖 | 回移该 types 文件（仅类型声明） | ✅ |
| 7 | AIAssistant 测试断言旧命令/预设/欢迎语 | 浮窗监控化 | 10 处命令名 + 5 处预设名 + 欢迎语 + 分类标签断言同步 | ✅ 29/29 |

## 七、遗留与建议

1. Electron 真机启动验证（同 ai-family 遗留 8）；
2. Playwright 四步冒烟（e2e 端口已同步 3221）；
3. 覆盖率 80% 专项（同总纲口径修订）；
4. `pnpm.overrides` 警告：package.json 中旧字段建议后续清理（已由 pnpm-workspace.yaml 接管）；
5. heritage 双名并存说明：目录名 `yyc3-monitor`（应用位）× 品牌名 `YYC3-CloudPivot-Intelli-Matrix`（注册商标）——建议在总纲附录 B 增补"heritage 命名"列，供后续应用参照（business 域若有旗舰可复制此模式）。

## 八、结论

### ✅ 通过验收

独立身份 ✅ / 隔离 0 引用 ✅ / 三大能力（登录/必带浮窗/系统管理）✅ / tsc 零错误 ✅ / 单测 3661 全绿 ✅ / 构建成功 ✅ / dev 3221 ✅ / 标准件 6/6 ✅

**yyc3-monitor 具备独立运营闭环资格。源项目归档前的运行时职责由本应用承袭（heritage 身份）。**

---

<div align="center">

**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物

YYC³® / YanYuCloudCube® 注册商标 · © 2026 YanYuCloudCube Team

</div>
