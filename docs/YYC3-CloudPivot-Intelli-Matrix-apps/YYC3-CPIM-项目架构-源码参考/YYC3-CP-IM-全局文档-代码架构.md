# YYC3-CloudPivot-Intelli-Matrix-源码项目全局架构-导航截图

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 关键事实速览（2026-11-07 审计基线，拆分文档族的统一事实源）

本目录为单体源项目 `YYC3-CloudPivot-Intelli-Matrix`（仓库内路径 `YYC3-CloudPivot-Intelli-Matrix/`）的**源码参考**：下文 tree 为真实输出（71 directories, 950 files），配套真实导航截图 74 张（8 个一级导航目录 73 张 + 根级「全局AI浮窗.png」；实测 2026-11-07）。拆分相关文档引用源码结构时以本页与速览为准（注：下文 tree 为历史快照，与当前磁盘存在个别差异——如 AI-FAmily 目录当前实为 22 张 PNG 且无早期 tree 所列「音乐空间.png」总图，以磁盘实测为准）。

| 维度 | 实测事实 |
| ------ | ---------- |
| 身份 | package name `yyc3-cloudpivot-intelli-matrix` · v3.4.1 · dev 端口 3218 |
| 技术栈 | React ^19.2.5 · TypeScript ^5.9.3（严格）· Vite ^8.0.9 · Tailwind ^4.2.1（CSS-first）· react-router ^7.13/7.14（**HashRouter**）· Zustand ^5.0.12 · Electron ^41 · Motion ^12.34.5 · Radix UI · Vitest ^4.1.4 · Playwright · Supabase ^2.98 · @mlc-ai/web-llm |
| 入口 | `src/main.tsx`（src 根）→ `src/app/App.tsx`（AuthContext → I18nContext → RouterProvider）→ `src/app/routes.tsx`（40+ 平铺路由，lazy + withSuspense） |
| 布局 | `src/app/components/Layout.tsx` = Outlet + TopBar + Sidebar + BottomNav + **AIAssistant（全局 AI 浮窗，1210 行）** + CommandPalette + IntegratedTerminal |
| ★ 时钟 | **多 Agent 时钟布局本体 = `src/app/components/AIFamilyPage.tsx`（732 行）**：CLOCK_SLOTS 八槽位（0°–315° 每 45°，06:00–16:30）· ClockMember = UnifiedFamilyMember + angle + timeLabel · useClockMinutes 三针动效 · 10 秒发言轮换 · ResizeObserver 自适应。8 成员定义于 `src/app/components/ai-family/shared.ts`（FAMILY_MEMBERS / MEMBERS_MAP）；8 个 Agent 实现于 `src/app/lib/agent/agents/` |
| 状态 | Zustand 单一根 Store：`src/app/store/index.ts` + `slices/` 30 个（含 11 个 family-*）；`src/app/stores/` 为遗留（global-store persist、dashboard-stores legacy）；Context 仅 Auth/I18n |
| 服务 | `src/app/services/storageManager.ts`（722 行单例，桥接 `src/database/` 九文件引擎）；`src/app/lib/` 约 90 文件（agent、mcp、yyc3-core、酒店、音乐、安全、同步等） |
| 跨端 | `electron/`（main/preload/ipc-handlers/database-handlers/permission-manager）+ `src/shared/ipc-types.ts`（IPC 契约）；deploy/（server.mjs · nginx.conf · plist · start.sh） |
| i18n | `src/app/i18n/` zh-CN / en-US 各约 1400 行；TranslationKeys 类型自 zh-CN 推导 |
| 规范 | `.prettierrc`：分号 · 双引号 · 行宽 100；ESLint 10 依赖 + lint 脚本（根无 ESLint 配置文件）；precommit = check:testid → lint:fix → type-check；CI：lint → vitest（80% 覆盖率门槛）→ vite build |
| 构建 | base './' · 别名 @→src · manualChunks 10 分包（react/mui/radix/recharts/lucide/motion/date/router/supabase/vendor）· chunkSizeWarningLimit 600 · Ollama 代理 11434 |
| 注意 | `src/imports/` 为非代码素材堆放区；`database/` 根目录为空；package.json 引用的部分 scripts（check-headers.js 等）不存在；智慧酒店无独立目录——`HotelDashboard.tsx`（885 行，STAFF_FAMILY_MAP）+ `FamilyHotel.tsx` + `lib/hotel-bridge.ts`（FAMILY_TO_HOTEL_ROLE）+ `ai-family-hotel-manager.ts`（1251 行） |

---

## /Users/yanyu/YYC-Cube/personal/YYC3-CloudPivot-Intelli-Matrix-apps/docs/YYC3-CloudPivot-Intelli-Matrix-apps

### YYC3-CP-IM-项目架构-导航截图

.
├── 一级导航-通讯基站
│   ├── 前版本-通讯基站.png
│   └── 通讯基站.png
├── 一级导航-智慧酒店
│   ├── 前版本-智慧酒店.png
│   └── 智慧酒店.png
├── 一级导航-运维管理
│   ├── 运维管理-数据库管理.png
│   ├── 运维管理-操作中心.png
│   ├── 运维管理-宿主机文件.png
│   ├── 运维管理-文件管理.png
│   ├── 运维管理-连接测试.png
│   ├── 运维管理-报表导出.png
│   ├── 运维管理-连接配置.png
│   ├── 运维管理-服务闭环.png
│   └── 运维管理-数据备份.png
├── 一级导航-系统管理
│   ├── 二级导航-系统设定
│   │   ├── 高级设置.png
│   │   ├── 存储配置.png
│   │   ├── 集群配置.png
│   │   ├── 模型管理.png
│   │   ├── 安全设置.png
│   │   ├── 环境变量.png
│   │   ├── 通知配置.png
│   │   ├── 通用设置.png
│   │   ├── AI-LLM.png
│   │   ├── PWA离线.png
│   │   └── WebSocket.png
│   ├── 系统设置-性能-监控.png
│   ├── 系统设置-环境变量.png
│   ├── 系统设置-数据管理.png
│   ├── 系统设置-操作审计.png
│   ├── 系统设置-安全监控.png
│   ├── 系统设置-统一设置.png
│   ├── 系统设置-用户管理.png
│   ├── 系统设置-系统管理.png
│   └── 系统设置-PWA管理.png
├── 一级导航-开发工具
│   ├── 开发工具-终端.png
│   ├── 开发工具-主题定制.png
│   ├── 开发工具-架构审计.png
│   ├── 开发工具-重构分析.png
│   ├── 开发工具-开发指南.png
│   ├── 开发工具-设计系统.png
│   └── 开发工具-IDE.png
├── 一级导航-监控中心
│   ├── 监控中心-数据监控.png
│   ├── 监控中心-巡查模式.png
│   ├── 监控中心-告警规则.png
│   ├── 监控中心-一键跟进.png
│   └── 监控中心-协同管理.png
├── 一级导航-AI-智能
│   ├──  AI智能-AI诊断.png
│   ├── AI-决策
│   │   ├── AI辅助决策-对话.png
│   │   ├── AI辅助决策-Family.png
│   │   └── AI辅助决策.png
│   ├── AI智能-模型管理.png
│   └── AI智能-SDK对话.png
└── 一级导航-AI-FAmily
    ├── 音乐空间.png
    ├── 文娱中心.png
    ├── 通讯中心.png
    ├── 共同成长.png
    ├── 活动中心.png
    ├── 学习成长.png
    ├── 家人热线.png
    ├── 分享空间.png
    ├── 模型设置.png
    ├── 通信基站.png
    ├── 交流中心.png
    ├── 家族规划.png
    ├── 家族首页.png
    ├── 数据中心.png
    ├── 语音系统.png
    ├── AI-FAmily.png
    ├── Family中心.png
    └── Family设置.png

11 directories, 69 files

### 项目全局-文档代码架构

├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── database
├── default_shadcn_theme.css
├── deploy
│   ├── com.yyc3.dashboard.plist
│   ├── nginx.conf
│   ├── server.mjs
│   ├── setup-nginx.sh
│   └── start.sh
├── dist-electron
│   ├── electron
│   │   ├── database-handlers.js
│   │   ├── database-handlers.js.map
│   │   ├── ipc-handlers.js
│   │   ├── ipc-handlers.js.map
│   │   ├── main.js
│   │   ├── main.js.map
│   │   ├── permission-manager.js
│   │   ├── permission-manager.js.map
│   │   ├── preload.js
│   │   └── preload.js.map
│   └── src
│       └── shared
│           ├── ipc-types.js
│           └── ipc-types.js.map
├── docs
│   ├── API-DOCUMENTATION.md
│   ├── db-schema.sql
│   ├── README.md
│   ├── supabase
│   │   └── family-schema.sql
│   └── USAGE-EXAMPLES.md
├── electron
│   ├── database-handlers.ts
│   ├── ipc-handlers.ts
│   ├── main.js
│   ├── main.ts
│   ├── permission-manager.ts
│   ├── preload.ts
│   └── tsconfig.json
├── index.html
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── postcss.config.mjs
├── public
│   ├── 沫言-AI-Family.md
│   ├── 沫言-AI-Family.mp3
│   ├── 沫言-Family-AI-智慧工坊.md
│   ├── 沫言-Family-AI-智慧工坊.mp3
│   ├── 沫言-Family-AI.mp3
│   ├── D-Music
│   │   ├── D-98
│   │   │   ├── Music-1978.jpg
│   │   │   ├── Music-1979.jpg
│   │   │   ├── Music-1980.jpg
│   │   │   ├── Music-1981.jpg
│   │   │   ├── Music-1982.jpg
│   │   │   ├── Music-1983.jpg
│   │   │   ├── Music-1990.jpg
│   │   │   ├── Music-1991.jpg
│   │   │   ├── Music-1992.jpg
│   │   │   ├── Music-1993.jpg
│   │   │   ├── Music-1994.jpg
│   │   │   ├── Music-1995.jpg
│   │   │   ├── Music-1996.jpg
│   │   │   └── Music-1997.jpg
│   │   ├── D-98-Mp4
│   │   │   ├── Music-1989.mp4
│   │   │   ├── Music-1990.mp4
│   │   │   ├── Music-1991.mp4
│   │   │   ├── Music-1992.mp4
│   │   │   ├── Music-1993.mp4
│   │   │   ├── Music-1994.mp4
│   │   │   └── Music-1995.mp4
│   │   └── D-logo
│   │       ├── D-logo-31.png
│   │       ├── D-logo-32.png
│   │       ├── D-logo-33.png
│   │       ├── D-logo-34.png
│   │       ├── D-logo-35.png
│   │       ├── D-logo-37.png
│   │       ├── D-logo-38.png
│   │       ├── D-logo-49.png
│   │       ├── D-logo-51.png
│   │       ├── D-logo-52.png
│   │       ├── D-logo-53.png
│   │       ├── D-logo-54.png
│   │       ├── D-logo-55.png
│   │       ├── D-logo-57.png
│   │       ├── D-logo-59.png
│   │       ├── D-logo22.png
│   │       ├── D-logo23.png
│   │       └── D-logo26.png
│   ├── manifest.json
│   ├── Music-Mp3
│   │   ├── FAmily-AI
│   │   │   ├── 沫言-AI-Family.md
│   │   │   ├── 沫言-AI-Family.mp3
│   │   │   ├── 沫言-Family-AI-智慧工坊.md
│   │   │   ├── 沫言-Family-AI-智慧工坊.mp3
│   │   │   └── 沫言-Family-AI.mp3
│   │   ├── Music-A
│   │   │   ├── 沫言-往事如风.mp3
│   │   │   ├── 沫言-昨日的酒.mp3
│   │   │   ├── 沫言-不必完美.mp3
│   │   │   ├── 沫言-永远宝贝.mp3
│   │   │   ├── 沫言-你为何如此疲惫.mp3
│   │   │   ├── 沫言-渡船也是过客.mp3
│   │   │   └── 沫言-AI Family.mp3
│   │   ├── Music-B
│   │   │   ├── 沫语-浮生如渡.mp3
│   │   │   ├── 沫语-半生清醒.mp3
│   │   │   ├── 沫语-半世浮生.mp3
│   │   │   ├── 沫语-不负流年.mp3
│   │   │   ├── 沫语-半生风雨.mp3
│   │   │   ├── 沫语-浮生似梦.mp3
│   │   │   └── 沫语-半生云烟.mp3
│   │   ├── Music-C
│   │   │   ├── 董小姐-秋风不问梧桐意.mp3
│   │   │   ├── 董小姐-过客.mp3
│   │   │   ├── 董小姐-忘了曾经.mp3
│   │   │   ├── 董小姐-我的宝贝.mp3
│   │   │   └── 董小姐-歌岁月.mp3
│   │   └── Music-D
│   │       ├── 董小姐-沫言-浮生如渡.mp3
│   │       ├── 董小姐-沫言-奉陪.mp3
│   │       ├── 董小姐-沫言-岁月如歌.mp3
│   │       ├── 董小姐-沫言-时光.mp3
│   │       └── 董小姐-沫言-渡心·时序.mp3
│   ├── placeholder-logo.png
│   ├── placeholder-logo.svg
│   ├── placeholder-user.jpg
│   ├── placeholder.jpg
│   ├── placeholder.svg
│   ├── YYC3-Cloud-Intelli-Matrix-005.png
│   └── yyc3-icons
│       ├── Android
│       │   ├── hdpi.png
│       │   ├── mdpi.png
│       │   ├── Play Store.png
│       │   ├── xhdpi.png
│       │   ├── xxhdpi.png
│       │   └── xxxhdpi.png
│       ├── iOS
│       │   ├── App Store.png
│       │   ├── iPad App.png
│       │   ├── iPad Notification.png
│       │   ├── iPad Pro App 2x.png
│       │   ├── iPad Settings.png
│       │   ├── iPad Spotlight.png
│       │   ├── iPhone App 2x.png
│       │   ├── iPhone App 3x.png
│       │   ├── iPhone Notification 2x.png
│       │   ├── iPhone Notification 3x.png
│       │   ├── iPhone Settings 2x.png
│       │   ├── iPhone Settings 3x.png
│       │   ├── iPhone Spotlight 2x.png
│       │   └── iPhone Spotlight 3x.png
│       ├── macOS
│       │   ├── 1024.png
│       │   ├── 128.png
│       │   ├── 16.png
│       │   ├── 256.png
│       │   ├── 32.png
│       │   ├── 512.png
│       │   └── 64.png
│       ├── watchOS
│       │   ├── App Store.png
│       │   ├── Home Screen.png
│       │   ├── Notification.png
│       │   └── Short Look.png
│       └── Web App
│           ├── android-chrome-192.png
│           ├── android-chrome-512.png
│           ├── apple-touch-icon.png
│           ├── favicon-16.png
│           └── favicon-32.png
├── README.md
├── scripts
│   └── download-icons.sh
├── SECURITY.md
├── src
│   ├── app
│   │   ├── __tests__
│   │   │   ├── a11y-audit.test.tsx
│   │   │   ├── ActionRecommender.test.tsx
│   │   │   ├── AddModelModal.test.tsx
│   │   │   ├── ai-family-hotel-scenarios.test.ts
│   │   │   ├── ai-family-hotel.test.ts
│   │   │   ├── ai-family.test.ts
│   │   │   ├── ai-service-manager.test.ts
│   │   │   ├── ai-types.test.ts
│   │   │   ├── AIAssistant.test.tsx
│   │   │   ├── AIDiagnostics.test.tsx
│   │   │   ├── AISuggestionPanel.test.tsx
│   │   │   ├── AlertBanner.test.tsx
│   │   │   ├── AlertRulesPanel.test.tsx
│   │   │   ├── api-config.test.ts
│   │   │   ├── ArchitectureAudit.test.tsx
│   │   │   ├── backgroundSync.test.ts
│   │   │   ├── BottomNav.test.tsx
│   │   │   ├── bridge-client.test.ts
│   │   │   ├── bridge.test.ts
│   │   │   ├── broadcast-channel.test.ts
│   │   │   ├── bun-test-shim.ts
│   │   │   ├── CLITerminal.test.tsx
│   │   │   ├── CodeEditor.test.tsx
│   │   │   ├── color-utils.test.ts
│   │   │   ├── ColorPicker.test.tsx
│   │   │   ├── ColorSwatch.test.tsx
│   │   │   ├── CommandPalette.test.tsx
│   │   │   ├── ComponentShowcase.test.tsx
│   │   │   ├── config-validator.test.ts
│   │   │   ├── ConfigExportCenter.test.tsx
│   │   │   ├── ConnectionManager.test.ts
│   │   │   ├── ConnectionStatus.test.tsx
│   │   │   ├── core-business-logic.test.ts
│   │   │   ├── core-components-integration.test.tsx
│   │   │   ├── core-integration.test.tsx
│   │   │   ├── create-local-store.test.ts
│   │   │   ├── CreateRuleModal.test.tsx
│   │   │   ├── CreationStudio.integration.test.tsx
│   │   │   ├── CreationStudio.test.tsx
│   │   │   ├── Dashboard.test.tsx
│   │   │   ├── data-flow-pipeline.test.ts
│   │   │   ├── DatabaseAdapter.integration.test.ts
│   │   │   ├── DatabaseConnectionPanel.test.tsx
│   │   │   ├── DatabaseManager.test.tsx
│   │   │   ├── DataEditorPanel.test.tsx
│   │   │   ├── DataEditorTables.test.tsx
│   │   │   ├── DataFlowDiagram.test.tsx
│   │   │   ├── DataMonitoring.test.tsx
│   │   │   ├── db-queries.test.ts
│   │   │   ├── dependency-scanner.test.ts
│   │   │   ├── DesignSystemPage.test.tsx
│   │   │   ├── DesignTokens.test.tsx
│   │   │   ├── DevGuidePage.test.tsx
│   │   │   ├── dmusic-resources.test.ts
│   │   │   ├── e2e
│   │   │   │   ├── playwright.config.ts
│   │   │   │   └── specs
│   │   │   │       ├── cross-page-data-flow.e2e.spec.ts
│   │   │   │       ├── dashboard.e2e.spec.ts
│   │   │   │       ├── git-panel.e2e.spec.ts
│   │   │   │       ├── navigation.e2e.spec.ts
│   │   │   │       └── wifi-auto-reconnect.e2e.spec.ts
│   │   │   ├── e2e-integration.test.ts
│   │   │   ├── EmotionVisualizer.test.tsx
│   │   │   ├── enhanced-features.test.ts
│   │   │   ├── env-config.test.ts
│   │   │   ├── EnvConfigEditor.test.tsx
│   │   │   ├── error-handler.test.ts
│   │   │   ├── ErrorBoundary.test.tsx
│   │   │   ├── FamilyModelSettings.test.tsx
│   │   │   ├── FamilyMusic.integration.test.tsx
│   │   │   ├── FamilyUISettings.test.tsx
│   │   │   ├── FamilyVoiceSystem.test.tsx
│   │   │   ├── figma-error-filter.test.ts
│   │   │   ├── FileBrowser.test.tsx
│   │   │   ├── FileExplorer.test.tsx
│   │   │   ├── filesystem-types.test.ts
│   │   │   ├── followup-types.test.ts
│   │   │   ├── FollowUpCard.test.tsx
│   │   │   ├── FollowUpDrawer.test.tsx
│   │   │   ├── followUpStore.test.ts
│   │   │   ├── GitPanel.integration.test.tsx
│   │   │   ├── GitService.test.ts
│   │   │   ├── GlassCard.test.tsx
│   │   │   ├── global-data-interoperability.test.ts
│   │   │   ├── hooks
│   │   │   │   ├── useDbData.test.ts
│   │   │   │   ├── useInference.test.ts
│   │   │   │   ├── useMCP.test.ts
│   │   │   │   ├── usePageConfig.test.tsx
│   │   │   │   └── zero-coverage-hooks.test.ts
│   │   │   ├── HostFileManager.test.tsx
│   │   │   ├── HotelDashboard.test.tsx
│   │   │   ├── i18n-consistency.test.ts
│   │   │   ├── i18n-loop-devguide.test.ts
│   │   │   ├── i18n-packs.test.ts
│   │   │   ├── ide-mock-data.test.ts
│   │   │   ├── IDELayout.test.tsx
│   │   │   ├── IDEPanel.test.tsx
│   │   │   ├── IDEStatusBar.test.tsx
│   │   │   ├── InlineEditableTable.test.tsx
│   │   │   ├── IntegratedTerminal.test.tsx
│   │   │   ├── integration
│   │   │   │   └── integration.test.ts
│   │   │   ├── integration.test.ts
│   │   │   ├── LanguageSwitcher.test.tsx
│   │   │   ├── Layout.test.tsx
│   │   │   ├── lib
│   │   │   │   ├── agent-agents-full.test.ts
│   │   │   │   ├── agent-system.test.ts
│   │   │   │   ├── alerting-manager.test.ts
│   │   │   │   ├── api-config-enhanced.test.ts
│   │   │   │   ├── api-docs-generator.test.ts
│   │   │   │   ├── bridge-client-enhanced.test.ts
│   │   │   │   ├── broadcast-channel.test.ts
│   │   │   │   ├── cache-manager.test.ts
│   │   │   │   ├── canvas-perf-registry.test.ts
│   │   │   │   ├── crdt.test.ts
│   │   │   │   ├── create-local-store.test.ts
│   │   │   │   ├── cross-tab-sync.test.ts
│   │   │   │   ├── crypto-vault.test.ts
│   │   │   │   ├── data-bus-deep.test.ts
│   │   │   │   ├── deployment-manager.test.ts
│   │   │   │   ├── disaster-recovery.test.ts
│   │   │   │   ├── docs-generator.test.ts
│   │   │   │   ├── family-db-bridge.test.ts
│   │   │   │   ├── mcp-bridge-tools.test.ts
│   │   │   │   ├── mcp-context.test.ts
│   │   │   │   ├── mcp-server.test.ts
│   │   │   │   ├── migrate-storage.test.ts
│   │   │   │   ├── network-utils.test.ts
│   │   │   │   ├── penetration-tester.test.ts
│   │   │   │   ├── performance-benchmark.test.ts
│   │   │   │   ├── yyc3-core-agents-impl.test.ts
│   │   │   │   ├── yyc3-core-aifamily.test.ts
│   │   │   │   ├── yyc3-core-auth.test.ts
│   │   │   │   ├── yyc3-core-mcp.test.ts
│   │   │   │   ├── yyc3-core-multimodal.test.ts
│   │   │   │   ├── yyc3-core-processors.test.ts
│   │   │   │   ├── yyc3-core-skills-builtin.test.ts
│   │   │   │   └── yyc3-core-skills.test.ts
│   │   │   ├── LocalFileManager.test.tsx
│   │   │   ├── Login.test.tsx
│   │   │   ├── LogViewer.test.tsx
│   │   │   ├── LoopStageCard.test.tsx
│   │   │   ├── ModelProviderPanel.test.tsx
│   │   │   ├── MultimodalEmotionEngine.test.ts
│   │   │   ├── MusicEventBus.test.ts
│   │   │   ├── network-utils-core.test.ts
│   │   │   ├── network-utils.test.ts
│   │   │   ├── NetworkConfig.test.tsx
│   │   │   ├── NodeDetailModal.test.tsx
│   │   │   ├── NotFound.test.tsx
│   │   │   ├── OfflineIndicator.test.tsx
│   │   │   ├── ollama-url.test.ts
│   │   │   ├── operation-types.test.ts
│   │   │   ├── OperationAudit.test.tsx
│   │   │   ├── OperationCategory.test.tsx
│   │   │   ├── OperationCenter.test.tsx
│   │   │   ├── OperationChain.test.tsx
│   │   │   ├── OperationLogStream.test.tsx
│   │   │   ├── OperationTemplate.test.tsx
│   │   │   ├── Panel.test.tsx
│   │   │   ├── PanelContainer.test.tsx
│   │   │   ├── PanelContent.test.tsx
│   │   │   ├── PanelToolbar.test.tsx
│   │   │   ├── PatrolDashboard.test.tsx
│   │   │   ├── PatrolHistory.test.tsx
│   │   │   ├── PatrolReport.test.tsx
│   │   │   ├── PatrolScheduler.test.tsx
│   │   │   ├── PatternAnalyzer.test.tsx
│   │   │   ├── performance-monitor.test.ts
│   │   │   ├── performance-optimizer.test.ts
│   │   │   ├── PerformanceMonitor.test.tsx
│   │   │   ├── pwa-i18n-types.test.ts
│   │   │   ├── PWAInstallPrompt.test.tsx
│   │   │   ├── PWAStatusPanel.test.tsx
│   │   │   ├── QueryCache.test.ts
│   │   │   ├── QuickActionGrid.test.tsx
│   │   │   ├── QuickActionGroup.test.tsx
│   │   │   ├── RefactoringReport.test.tsx
│   │   │   ├── ReportExporter.test.tsx
│   │   │   ├── ReportGenerator.test.tsx
│   │   │   ├── rf-phase2.test.ts
│   │   │   ├── rf001-ws-url-unification.test.ts
│   │   │   ├── rf002-error-log-dual-write.test.ts
│   │   │   ├── rf003-figma-error-dedup.test.ts
│   │   │   ├── SDKChatPanel.test.tsx
│   │   │   ├── security-audit.test.ts
│   │   │   ├── security-i18n.test.ts
│   │   │   ├── security-types.test.ts
│   │   │   ├── SecurityMonitor.test.tsx
│   │   │   ├── service-loop-types.test.ts
│   │   │   ├── ServiceConnectionTest.test.tsx
│   │   │   ├── ServiceLoopPanel.test.tsx
│   │   │   ├── settings-model-unified-dataflow.test.ts
│   │   │   ├── setup.ts
│   │   │   ├── Sidebar.test.tsx
│   │   │   ├── SmartPlaylistGenerator.test.ts
│   │   │   ├── StageReview.test.tsx
│   │   │   ├── state-sync-manager.test.ts
│   │   │   ├── storage.test.ts
│   │   │   ├── storageManager.test.ts
│   │   │   ├── store
│   │   │   │   ├── app-slice.test.ts
│   │   │   │   ├── db-conn-slice.test.ts
│   │   │   │   ├── follow-up-slice.test.ts
│   │   │   │   ├── log-slice.test.ts
│   │   │   │   ├── metrics-slice.test.ts
│   │   │   │   ├── model-slice.test.ts
│   │   │   │   ├── network-slice.test.ts
│   │   │   │   ├── node-slice.test.ts
│   │   │   │   └── user-mgmt-slice.test.ts
│   │   │   ├── supabaseClient.test.ts
│   │   │   ├── supabaseClientReal.test.ts
│   │   │   ├── SystemSettings.test.tsx
│   │   │   ├── TabBar.test.tsx
│   │   │   ├── test-infrastructure.test.ts
│   │   │   ├── theme-presets.test.ts
│   │   │   ├── ThemeCustomizer.test.tsx
│   │   │   ├── TopBar.test.tsx
│   │   │   ├── types-audit.test.ts
│   │   │   ├── types.test.ts
│   │   │   ├── useAIDiagnostics.test.ts
│   │   │   ├── useAISuggestion.test.ts
│   │   │   ├── useAISuggestion.test.tsx
│   │   │   ├── useAlertRules.test.ts
│   │   │   ├── useAudioEngine.test.ts
│   │   │   ├── useAudioEngine.test.tsx
│   │   │   ├── useBigModelSDK.test.ts
│   │   │   ├── useEmotionMusic.test.ts
│   │   │   ├── useHostFileSystem.test.ts
│   │   │   ├── useI18n.test.ts
│   │   │   ├── useI18n.test.tsx
│   │   │   ├── useInstallPrompt.test.ts
│   │   │   ├── useKeyboardShortcuts.test.ts
│   │   │   ├── useKeyboardShortcuts.test.tsx
│   │   │   ├── useLocalDatabase.test.ts
│   │   │   ├── useLocalFileSystem.test.tsx
│   │   │   ├── useMobileView.test.ts
│   │   │   ├── useMobileView.test.tsx
│   │   │   ├── useModelProvider.test.ts
│   │   │   ├── useModelProvider.test.tsx
│   │   │   ├── useMusicPlayer.test.ts
│   │   │   ├── useNetworkConfig.test.ts
│   │   │   ├── useOfflineMode.test.ts
│   │   │   ├── useOperationCenter.test.ts
│   │   │   ├── useOperationCenter.test.tsx
│   │   │   ├── usePatrol.test.ts
│   │   │   ├── usePatrol.test.tsx
│   │   │   ├── usePerformanceMonitor.test.ts
│   │   │   ├── usePersistedState.test.ts
│   │   │   ├── usePushNotifications.test.ts
│   │   │   ├── usePWAManager.test.ts
│   │   │   ├── usePWAManager.test.tsx
│   │   │   ├── useReportExporter.test.ts
│   │   │   ├── useResponsive.test.ts
│   │   │   ├── UserManagement.test.tsx
│   │   │   ├── useSecurityMonitor.test.ts
│   │   │   ├── useSecurityMonitor.test.tsx
│   │   │   ├── useServiceLoop.test.ts
│   │   │   ├── useServiceLoop.test.tsx
│   │   │   ├── useSettingsStore.test.ts
│   │   │   ├── useSettingsStore.test.tsx
│   │   │   ├── useTerminal.test.ts
│   │   │   ├── useTerminal.test.tsx
│   │   │   ├── useValidation.test.ts
│   │   │   ├── useValidation.test.tsx
│   │   │   ├── useWebSocketData.test.tsx
│   │   │   ├── useYYC3Head.test.ts
│   │   │   ├── utils
│   │   │   │   ├── test-utils.test.ts
│   │   │   │   └── test-utils.ts
│   │   │   ├── VinylPhotoPlayer.integration.test.tsx
│   │   │   ├── VinylPhotoPlayer.test.tsx
│   │   │   ├── vitest-shim.ts
│   │   │   ├── websocket-manager.test.ts
│   │   │   ├── Workspace.test.tsx
│   │   │   ├── yyc3-cluster.test.ts
│   │   │   ├── yyc3-icons.test.ts
│   │   │   ├── yyc3-storage.test.ts
│   │   │   └── YYC3Logo.test.tsx
│   │   ├── App.tsx
│   │   ├── components
│   │   │   ├── ActionRecommender.tsx
│   │   │   ├── AddModelModal.tsx
│   │   │   ├── ai-family
│   │   │   │   ├── AchievementPanel.tsx
│   │   │   │   ├── AgentSkills.ts
│   │   │   │   ├── ai-family-local.tsx
│   │   │   │   ├── AIFamilyCenterPage.tsx
│   │   │   │   ├── AIFamilyDesignDoc.tsx
│   │   │   │   ├── AIFamilyRouter.tsx
│   │   │   │   ├── AudioVisualizer.tsx
│   │   │   │   ├── CoverFlow.tsx
│   │   │   │   ├── CreationStudio.tsx
│   │   │   │   ├── EmotionRipple.tsx
│   │   │   │   ├── EmotionVisualizer.tsx
│   │   │   │   ├── FadeIn.tsx
│   │   │   │   ├── FamilyActivityCenter.tsx
│   │   │   │   ├── FamilyAnnouncer.tsx
│   │   │   │   ├── FamilyChat.tsx
│   │   │   │   ├── FamilyCluster.tsx
│   │   │   │   ├── FamilyCommCenter.tsx
│   │   │   │   ├── FamilyDataHub.tsx
│   │   │   │   ├── FamilyEntertainment.tsx
│   │   │   │   ├── FamilyGrowth.tsx
│   │   │   │   ├── FamilyHome.tsx
│   │   │   │   ├── FamilyHotel.tsx
│   │   │   │   ├── FamilyLearn.tsx
│   │   │   │   ├── FamilyModelSettings.tsx
│   │   │   │   ├── FamilyMusic.tsx
│   │   │   │   ├── FamilyPageHeader.tsx
│   │   │   │   ├── FamilyPhone.tsx
│   │   │   │   ├── FamilyShare.tsx
│   │   │   │   ├── FamilyUISettings.tsx
│   │   │   │   ├── FamilyVoiceSystem.tsx
│   │   │   │   ├── LazyWrap.tsx
│   │   │   │   ├── LyricsGeneratorPanel.tsx
│   │   │   │   ├── shared.ts
│   │   │   │   ├── ThemeSwitcher.tsx
│   │   │   │   ├── VinylPhotoPlayer.tsx
│   │   │   │   └── VoiceMusicControlPanel.tsx
│   │   │   ├── AIAssistant.tsx
│   │   │   ├── AIDiagnostics.tsx
│   │   │   ├── AIFamilyPage.tsx
│   │   │   ├── AISuggestionPanel.tsx
│   │   │   ├── AlertBanner.tsx
│   │   │   ├── AlertRulesPanel.tsx
│   │   │   ├── ArchitectureAudit.tsx
│   │   │   ├── BottomNav.tsx
│   │   │   ├── CLITerminal.tsx
│   │   │   ├── CodeEditor.tsx
│   │   │   ├── CommandPalette.tsx
│   │   │   ├── CommStationPanel.tsx
│   │   │   ├── ConfigCenter.tsx
│   │   │   ├── ConfigExportCenter.tsx
│   │   │   ├── ConnectionMonitorPanel.tsx
│   │   │   ├── ConnectionStatus.tsx
│   │   │   ├── CreateRuleModal.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── DatabaseConnectionPanel.tsx
│   │   │   ├── DatabaseManager.tsx
│   │   │   ├── DataEditorPanel.tsx
│   │   │   ├── DataEditorTables.tsx
│   │   │   ├── DataFlowDiagram.tsx
│   │   │   ├── DataMonitoring.tsx
│   │   │   ├── design-system
│   │   │   │   ├── ComponentShowcase.tsx
│   │   │   │   ├── DesignSystemPage.tsx
│   │   │   │   ├── DesignTokens.tsx
│   │   │   │   └── StageReview.tsx
│   │   │   ├── DesignSystemEditor.tsx
│   │   │   ├── DevGuidePage.tsx
│   │   │   ├── EnvConfigEditor.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── figma
│   │   │   │   └── ImageWithFallback.tsx
│   │   │   ├── FileBrowser.tsx
│   │   │   ├── FollowUpCard.tsx
│   │   │   ├── FollowUpDrawer.tsx
│   │   │   ├── FollowUpEditDialog.tsx
│   │   │   ├── FollowUpManager.tsx
│   │   │   ├── FollowUpPanel.tsx
│   │   │   ├── GlassCard.tsx
│   │   │   ├── HostFileManager.tsx
│   │   │   ├── HotelDashboard.tsx
│   │   │   ├── ide
│   │   │   │   ├── AIChatPanel.tsx
│   │   │   │   ├── CodePreviewPanel.tsx
│   │   │   │   ├── DeployDialog.tsx
│   │   │   │   ├── FileExplorer.tsx
│   │   │   │   ├── GitPanel.tsx
│   │   │   │   ├── GPUNodeCard.tsx
│   │   │   │   ├── ide-layout-types.ts
│   │   │   │   ├── ide-mock-data.ts
│   │   │   │   ├── ide-types.ts
│   │   │   │   ├── IDELayout.tsx
│   │   │   │   ├── IDESettingsPanel.tsx
│   │   │   │   ├── IDEStatusBar.tsx
│   │   │   │   ├── IDETerminal.tsx
│   │   │   │   ├── IDETopBar.tsx
│   │   │   │   ├── IDEViewSwitcher.tsx
│   │   │   │   ├── layout.css
│   │   │   │   ├── LayoutContext.tsx
│   │   │   │   ├── NotificationPanel.tsx
│   │   │   │   ├── Panel.tsx
│   │   │   │   ├── PanelContainer.tsx
│   │   │   │   ├── PanelContent.tsx
│   │   │   │   ├── PanelHeader.tsx
│   │   │   │   ├── PanelResizeHandle.tsx
│   │   │   │   ├── PanelToolbar.tsx
│   │   │   │   ├── README.md
│   │   │   │   ├── ShareDialog.tsx
│   │   │   │   ├── TabBar.tsx
│   │   │   │   ├── Workspace.tsx
│   │   │   │   ├── XtermIntegration.ts
│   │   │   │   └── XtermTerminal.tsx
│   │   │   ├── IDEPanel.tsx
│   │   │   ├── InlineEditableTable.tsx
│   │   │   ├── IntegratedTerminal.tsx
│   │   │   ├── LanguageSwitcher.tsx
│   │   │   ├── Layout.tsx
│   │   │   ├── LocalFileManager.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── LogViewer.tsx
│   │   │   ├── LoopStageCard.tsx
│   │   │   ├── ModelProviderPanel.tsx
│   │   │   ├── NetworkConfig.tsx
│   │   │   ├── NodeDetailModal.tsx
│   │   │   ├── NotFound.tsx
│   │   │   ├── OfflineIndicator.tsx
│   │   │   ├── OperationAudit.tsx
│   │   │   ├── OperationCategory.tsx
│   │   │   ├── OperationCenter.tsx
│   │   │   ├── OperationChain.tsx
│   │   │   ├── OperationLogStream.tsx
│   │   │   ├── OperationTemplate.tsx
│   │   │   ├── PageConfigEditor.tsx
│   │   │   ├── PatrolDashboard.tsx
│   │   │   ├── PatrolHistory.tsx
│   │   │   ├── PatrolReport.tsx
│   │   │   ├── PatrolScheduler.tsx
│   │   │   ├── PatternAnalyzer.tsx
│   │   │   ├── PerformanceMonitor.tsx
│   │   │   ├── ProviderEditorModal.tsx
│   │   │   ├── PWAInstallPrompt.tsx
│   │   │   ├── PWAStatusPanel.tsx
│   │   │   ├── QuickActionGrid.tsx
│   │   │   ├── QuickActionGroup.tsx
│   │   │   ├── RefactoringReport.tsx
│   │   │   ├── ReportExporter.tsx
│   │   │   ├── ReportGenerator.tsx
│   │   │   ├── SDKChatPanel.tsx
│   │   │   ├── SecurityMonitor.tsx
│   │   │   ├── ServiceConnectionTest.tsx
│   │   │   ├── ServiceLoopPanel.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── StorageConfigPanel.tsx
│   │   │   ├── StorageManager.tsx
│   │   │   ├── StorageSyncStatus.tsx
│   │   │   ├── SystemSettings.tsx
│   │   │   ├── theme
│   │   │   │   ├── color-utils.ts
│   │   │   │   ├── ColorPicker.tsx
│   │   │   │   ├── ColorSwatch.tsx
│   │   │   │   └── theme-presets.ts
│   │   │   ├── ThemeCustomizer.tsx
│   │   │   ├── TopBar.tsx
│   │   │   ├── ui
│   │   │   │   ├── accordion.tsx
│   │   │   │   ├── alert-dialog.tsx
│   │   │   │   ├── alert.tsx
│   │   │   │   ├── aspect-ratio.tsx
│   │   │   │   ├── avatar.tsx
│   │   │   │   ├── badge.tsx
│   │   │   │   ├── breadcrumb.tsx
│   │   │   │   ├── button.tsx
│   │   │   │   ├── calendar.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── carousel.tsx
│   │   │   │   ├── chart.tsx
│   │   │   │   ├── checkbox.tsx
│   │   │   │   ├── collapsible.tsx
│   │   │   │   ├── command.tsx
│   │   │   │   ├── context-menu.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── drawer.tsx
│   │   │   │   ├── dropdown-menu.tsx
│   │   │   │   ├── form.tsx
│   │   │   │   ├── hover-card.tsx
│   │   │   │   ├── input-otp.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── menubar.tsx
│   │   │   │   ├── navigation-menu.tsx
│   │   │   │   ├── page-header.tsx
│   │   │   │   ├── pagination.tsx
│   │   │   │   ├── popover.tsx
│   │   │   │   ├── progress.tsx
│   │   │   │   ├── radio-group.tsx
│   │   │   │   ├── resizable.tsx
│   │   │   │   ├── scroll-area.tsx
│   │   │   │   ├── select.tsx
│   │   │   │   ├── separator.tsx
│   │   │   │   ├── sheet.tsx
│   │   │   │   ├── sidebar.tsx
│   │   │   │   ├── skeleton.tsx
│   │   │   │   ├── slider.tsx
│   │   │   │   ├── sonner.tsx
│   │   │   │   ├── switch.tsx
│   │   │   │   ├── table.tsx
│   │   │   │   ├── tabs.tsx
│   │   │   │   ├── textarea.tsx
│   │   │   │   ├── toggle-group.tsx
│   │   │   │   ├── toggle.tsx
│   │   │   │   ├── tooltip.tsx
│   │   │   │   ├── use-mobile.ts
│   │   │   │   └── utils.ts
│   │   │   ├── UnifiedModelManager.tsx
│   │   │   ├── UnifiedModelSelector.tsx
│   │   │   ├── UnifiedSettingsPanel.tsx
│   │   │   ├── UserManagement.tsx
│   │   │   ├── VariableCenter.tsx
│   │   │   ├── YYC3Logo.tsx
│   │   │   └── YYC3LogoSvg.tsx
│   │   ├── config
│   │   │   ├── colors.ts
│   │   │   ├── design-system.ts
│   │   │   ├── index.ts
│   │   │   ├── page-config.ts
│   │   │   └── variable-center.ts
│   │   ├── docs
│   │   │   ├── ALIGNMENT-PLAN.ts
│   │   │   ├── API-REFERENCE.ts
│   │   │   ├── COMPONENT-REFERENCE.ts
│   │   │   ├── DEVELOPER-HANDOFF.ts
│   │   │   ├── FINAL-AUDIT-REPORT.ts
│   │   │   ├── HA-ARCHITECTURE-TEST.ts
│   │   │   ├── LOCAL-DESIGN-GUIDE.ts
│   │   │   ├── STORAGE-AUDIT.ts
│   │   │   └── TESTING-GUIDE.ts
│   │   ├── hooks
│   │   │   ├── useAgentOrchestrator.ts
│   │   │   ├── useAIDiagnostics.ts
│   │   │   ├── useAIFamilyNav.ts
│   │   │   ├── useAISuggestion.ts
│   │   │   ├── useAlertRules.ts
│   │   │   ├── useAudioEngine.ts
│   │   │   ├── useBigModelSDK.ts
│   │   │   ├── useClock.ts
│   │   │   ├── useCopyFeedback.ts
│   │   │   ├── useDbData.ts
│   │   │   ├── useDesignSystem.ts
│   │   │   ├── useEmotionMusic.ts
│   │   │   ├── useHostFileSystem.ts
│   │   │   ├── useI18n.ts
│   │   │   ├── useInference.ts
│   │   │   ├── useInstallPrompt.ts
│   │   │   ├── useKeyboardShortcuts.ts
│   │   │   ├── useLocalDatabase.ts
│   │   │   ├── useLocalFileSystem.ts
│   │   │   ├── useMCP.ts
│   │   │   ├── useMobileView.ts
│   │   │   ├── useModelProvider.ts
│   │   │   ├── useMusicPlayer.ts
│   │   │   ├── useNetworkConfig.ts
│   │   │   ├── useOfflineMode.ts
│   │   │   ├── useOperationCenter.ts
│   │   │   ├── usePageConfig.ts
│   │   │   ├── usePatrol.ts
│   │   │   ├── usePerformanceMonitor.ts
│   │   │   ├── usePersistedState.ts
│   │   │   ├── usePushNotifications.ts
│   │   │   ├── usePWAManager.ts
│   │   │   ├── useReportExporter.ts
│   │   │   ├── useResponsive.ts
│   │   │   ├── useSecurityMonitor.ts
│   │   │   ├── useServiceLoop.ts
│   │   │   ├── useSettingsStore.ts
│   │   │   ├── useTerminal.ts
│   │   │   ├── useValidation.ts
│   │   │   ├── useVariables.ts
│   │   │   ├── useWebSocketData.ts
│   │   │   └── useYYC3Head.ts
│   │   ├── i18n
│   │   │   ├── en-US.ts
│   │   │   ├── index.ts
│   │   │   └── zh-CN.ts
│   │   ├── lib
│   │   │   ├── AchievementSystem.ts
│   │   │   ├── agent
│   │   │   │   ├── agent-base.ts
│   │   │   │   ├── agent-orchestrator.ts
│   │   │   │   ├── agent-types.ts
│   │   │   │   ├── agents
│   │   │   │   │   ├── bolero-agent.ts
│   │   │   │   │   ├── creative-agent.ts
│   │   │   │   │   ├── master-agent.ts
│   │   │   │   │   ├── meta-oracle-agent.ts
│   │   │   │   │   ├── navigator-agent.ts
│   │   │   │   │   ├── prophet-agent.ts
│   │   │   │   │   ├── sentinel-agent.ts
│   │   │   │   │   └── thinker-agent.ts
│   │   │   │   └── index.ts
│   │   │   ├── ai-family-hotel-manager.ts
│   │   │   ├── ai-family-hotel.types.ts
│   │   │   ├── ai-family-intelligence.ts
│   │   │   ├── ai-family-memory.ts
│   │   │   ├── ai-family-sync.ts
│   │   │   ├── ai-family-telemetry.ts
│   │   │   ├── ai-family.types.ts
│   │   │   ├── ai-learning-engine.ts
│   │   │   ├── ai-service-manager.ts
│   │   │   ├── alerting-manager.ts
│   │   │   ├── api-config.ts
│   │   │   ├── api-docs-generator.ts
│   │   │   ├── authContext.ts
│   │   │   ├── backgroundSync.ts
│   │   │   ├── bridge-client.ts
│   │   │   ├── broadcast-channel.ts
│   │   │   ├── cache-manager.ts
│   │   │   ├── canvasPerfRegistry.ts
│   │   │   ├── config-validator.ts
│   │   │   ├── connection-test-engine.ts
│   │   │   ├── crdt.ts
│   │   │   ├── create-local-store.ts
│   │   │   ├── cross-tab-sync.ts
│   │   │   ├── crypto-vault.ts
│   │   │   ├── data-bus.ts
│   │   │   ├── data-flow-pipeline.ts
│   │   │   ├── db-queries.ts
│   │   │   ├── dependency-scanner.ts
│   │   │   ├── deployment-manager.ts
│   │   │   ├── disaster-recovery.ts
│   │   │   ├── dmusic-resources.ts
│   │   │   ├── docs-generator.ts
│   │   │   ├── EmotionMusicBridge.ts
│   │   │   ├── env-config.ts
│   │   │   ├── error-handler.ts
│   │   │   ├── family-ai-service.ts
│   │   │   ├── family-data-accessor.ts
│   │   │   ├── family-db-bridge.ts
│   │   │   ├── FamilyMusicThemes.ts
│   │   │   ├── FamilyPersonalizedRecommender.ts
│   │   │   ├── figma-error-filter.ts
│   │   │   ├── full-backup.ts
│   │   │   ├── GitService.ts
│   │   │   ├── hotel-bridge.ts
│   │   │   ├── hotel-knowledge-base.ts
│   │   │   ├── hotel-voice-service.ts
│   │   │   ├── inference-engine.ts
│   │   │   ├── local-knowledge-base.ts
│   │   │   ├── LyricsGenerator.ts
│   │   │   ├── mcp
│   │   │   │   ├── mcp-bridge.ts
│   │   │   │   ├── mcp-context.ts
│   │   │   │   ├── mcp-server.ts
│   │   │   │   ├── mcp-tools-builtin.ts
│   │   │   │   └── mcp-types.ts
│   │   │   ├── migrate-storage.ts
│   │   │   ├── MultimodalEmotionEngine.ts
│   │   │   ├── MultiTurnDialogManager.ts
│   │   │   ├── music-storage.ts
│   │   │   ├── MusicEventBus.ts
│   │   │   ├── network-utils.ts
│   │   │   ├── ollama-url.ts
│   │   │   ├── penetration-tester.ts
│   │   │   ├── performance-benchmark.ts
│   │   │   ├── performance-monitor.ts
│   │   │   ├── performance-optimizer.ts
│   │   │   ├── security-audit.ts
│   │   │   ├── SmartPlaylistGenerator.ts
│   │   │   ├── state-sync-manager.ts
│   │   │   ├── supabaseClient.ts
│   │   │   ├── supabaseClientReal.ts
│   │   │   ├── validators.ts
│   │   │   ├── view-context.ts
│   │   │   ├── VoiceCommandParser.ts
│   │   │   ├── VoiceProfileManager.ts
│   │   │   ├── websocket-manager.ts
│   │   │   ├── xss-protection.ts
│   │   │   ├── yyc3-cluster-manager.ts
│   │   │   ├── yyc3-cluster.types.ts
│   │   │   ├── yyc3-core
│   │   │   │   ├── ai-family
│   │   │   │   │   ├── agent-collaboration.ts
│   │   │   │   │   ├── agent-layers.ts
│   │   │   │   │   ├── agent-quality-gates.ts
│   │   │   │   │   ├── agent-router.ts
│   │   │   │   │   ├── agents.ts
│   │   │   │   │   ├── base-agent.ts
│   │   │   │   │   ├── definitions.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── manager.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── auth
│   │   │   │   │   ├── auth-monitor.ts
│   │   │   │   │   ├── auth-switcher.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── ollama-provider.ts
│   │   │   │   │   ├── openai-provider.ts
│   │   │   │   │   ├── types.ts
│   │   │   │   │   └── unified-auth.ts
│   │   │   │   ├── mcp
│   │   │   │   │   ├── client.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── transport.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── multimodal
│   │   │   │   │   ├── audio-processor.ts
│   │   │   │   │   ├── document-processor.ts
│   │   │   │   │   ├── image-processor.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── manager.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── skills
│   │   │   │   │   ├── builtin.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── manager.ts
│   │   │   │   │   ├── skill-composer.ts
│   │   │   │   │   ├── skill-learner.ts
│   │   │   │   │   ├── skill-quality-gates.ts
│   │   │   │   │   ├── skill-recommender.ts
│   │   │   │   │   └── types.ts
│   │   │   │   └── types.ts
│   │   │   ├── yyc3-icons.ts
│   │   │   ├── yyc3-storage.ts
│   │   │   └── zhipu-ai-service.ts
│   │   ├── routes.tsx
│   │   ├── services
│   │   │   └── storageManager.ts
│   │   ├── store
│   │   │   ├── index.ts
│   │   │   └── slices
│   │   │       ├── ai-suggestion-slice.ts
│   │   │       ├── app-slice.ts
│   │   │       ├── db-conn-slice.ts
│   │   │       ├── family-activities-slice.ts
│   │   │       ├── family-calllog-slice.ts
│   │   │       ├── family-chat-slice.ts
│   │   │       ├── family-medals-slice.ts
│   │   │       ├── family-member-slice.ts
│   │   │       ├── family-memories-slice.ts
│   │   │       ├── family-message-slice.ts
│   │   │       ├── family-milestones-slice.ts
│   │   │       ├── family-moments-slice.ts
│   │   │       ├── family-news-slice.ts
│   │   │       ├── family-posts-slice.ts
│   │   │       ├── family-settings-slice.ts
│   │   │       ├── family-skills-slice.ts
│   │   │       ├── follow-up-slice.ts
│   │   │       ├── fs-slice.ts
│   │   │       ├── ide-settings-slice.ts
│   │   │       ├── log-slice.ts
│   │   │       ├── metrics-slice.ts
│   │   │       ├── model-slice.ts
│   │   │       ├── network-slice.ts
│   │   │       ├── node-slice.ts
│   │   │       ├── offline-slice.ts
│   │   │       ├── provider-slice.ts
│   │   │       ├── sdk-session-slice.ts
│   │   │       ├── settings-ssot-slice.ts
│   │   │       ├── ui-prefs-slice.ts
│   │   │       └── user-mgmt-slice.ts
│   │   ├── stores
│   │   │   ├── dashboard-stores.ts
│   │   │   └── global-store.ts
│   │   └── types
│   │       ├── ai-analysis-types.ts
│   │       ├── alert-rules-types.ts
│   │       ├── auth-types.ts
│   │       ├── common-types.ts
│   │       ├── dashboard-types.ts
│   │       ├── database-types.ts
│   │       ├── design-system-types.ts
│   │       ├── diagnostic-types.ts
│   │       ├── error-types.ts
│   │       ├── family-member.ts
│   │       ├── family-message.ts
│   │       ├── filesystem-types.ts
│   │       ├── followup-types.ts
│   │       ├── host-fs-types.ts
│   │       ├── i18n-types.ts
│   │       ├── index.ts
│   │       ├── inference-types.ts
│   │       ├── layout-types.ts
│   │       ├── model-agent-types.ts
│   │       ├── model-provider-types.ts
│   │       ├── network-types.ts
│   │       ├── node-types.ts
│   │       ├── operation-types.ts
│   │       ├── patrol-types.ts
│   │       ├── report-export-types.ts
│   │       ├── sdk-types.ts
│   │       ├── security-types.ts
│   │       ├── service-loop-types.ts
│   │       ├── storage.ts
│   │       ├── sync-types.ts
│   │       ├── ui-types.ts
│   │       └── websocket-types.ts
│   ├── database
│   │   ├── __tests__
│   │   ├── ConnectionManager.ts
│   │   ├── ConnectionMonitor.ts
│   │   ├── ConnectionPool.ts
│   │   ├── DatabaseAdapter.ts
│   │   ├── IndexManager.ts
│   │   ├── QueryAnalyzer.ts
│   │   ├── QueryCache.ts
│   │   ├── SlowQueryMonitor.ts
│   │   └── types.ts
│   ├── imports
│   │   ├── error-log.txt
│   │   ├── feature-enhancements-1.md
│   │   ├── feature-enhancements-2.md
│   │   ├── feature-enhancements.md
│   │   ├── feature-list-1.md
│   │   ├── figma-integration-config.md
│   │   ├── figma-packages.json
│   │   ├── icon-system.md
│   │   ├── image.png
│   │   ├── low-code-panel-design-ai.md
│   │   ├── nginx-config.txt
│   │   ├── pasted_text
│   │   │   └── yyc3-ai-family-architecture.md
│   │   ├── pasted-attachment-1.txt
│   │   ├── pasted-attachment-2.txt
│   │   ├── pasted-attachment.txt
│   │   ├── test-failures.txt
│   │   ├── yyc3-ai-family-lifecycle-desig.md
│   │   ├── yyc3-ai-knowledge-base.md
│   │   ├── yyc3-architecture-design.md
│   │   ├── yyc3-deploy-doc.md
│   │   └── yyc3-five-dim-plan.md
│   ├── main.tsx
│   ├── shared
│   │   ├── ipc-types.js
│   │   ├── ipc-types.js.map
│   │   └── ipc-types.ts
│   ├── styles
│   │   ├── fonts.css
│   │   ├── globals.css
│   │   ├── index.css
│   │   ├── tailwind.css
│   │   └── theme.css
│   └── vite-env.d.ts
├── tsconfig.base.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── workflows
    └── ci.yml

71 directories, 950 files

### ai-family

.
├── AchievementPanel.tsx
├── AgentSkills.ts
├── ai-family-local.tsx
├── AIFamilyCenterPage.tsx
├── AIFamilyDesignDoc.tsx
├── AIFamilyRouter.tsx
├── AudioVisualizer.tsx
├── CoverFlow.tsx
├── CreationStudio.tsx
├── EmotionRipple.tsx
├── EmotionVisualizer.tsx
├── FadeIn.tsx
├── FamilyActivityCenter.tsx
├── FamilyAnnouncer.tsx
├── FamilyChat.tsx
├── FamilyCluster.tsx
├── FamilyCommCenter.tsx
├── FamilyDataHub.tsx
├── FamilyEntertainment.tsx
├── FamilyGrowth.tsx
├── FamilyHome.tsx
├── FamilyHotel.tsx
├── FamilyLearn.tsx
├── FamilyModelSettings.tsx
├── FamilyMusic.tsx
├── FamilyPageHeader.tsx
├── FamilyPhone.tsx
├── FamilyShare.tsx
├── FamilyUISettings.tsx
├── FamilyVoiceSystem.tsx
├── LazyWrap.tsx
├── LyricsGeneratorPanel.tsx
├── shared.ts
├── ThemeSwitcher.tsx
├── VinylPhotoPlayer.tsx
└── VoiceMusicControlPanel.tsx

1 directory, 36 files
