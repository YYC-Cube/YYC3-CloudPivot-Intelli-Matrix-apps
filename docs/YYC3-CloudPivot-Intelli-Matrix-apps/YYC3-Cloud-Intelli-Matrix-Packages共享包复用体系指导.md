---
file: YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md
title: YYC³ Cloud Intelli-Matrix Packages 共享包复用体系指导
description: YYC³ 十应用家族 packages 共享层必要性分析 — 复制粘贴实证、三方案对比、@yyc3/* 分层设计、工程坑位与 P0-P5 实施路线
author: YYC³ Team <admin@0379.email>
version: v1.4.0
created: 2026-11-07
updated: 2026-11-07
status: active
tags: [yyc3, packages, monorepo, pnpm-workspace, reuse, architecture]
category: architecture
language: zh-CN
audience: architects,developers
complexity: advanced
---

# YYC³ Cloud Intelli-Matrix Packages 共享包复用体系指导

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、结论与建议（先读）

**结论：有必要，且时机已到。** 多元化复用目标（家族内跨应用 / 新项目脚手架 / 跨形态 Web+Electron+CLI）在当前「纯复制粘贴共享」形态下已经失效——不是理论风险，而是已经发生的漂移（gateway 的 shared 分叉、双份 business 副本、两处包名失控）。继续复制意味着每修复一个 bug 要改 10 处。

**建议方案：pnpm workspace + 源码型 `packages/@yyc3/*` 共享包**（方案 B，详见第四节对比），按 **P0–P5 六阶段**渐进落地，每阶段可独立回退。不引入 npm 私服与独立版本发布（过重，与家族「锁定版本、统一演进」纪律冲突）。

三条不可动摇的前提：

1. 依赖方向单向（第五节依赖图），`@yyc3/shared` 为零业务零三方依赖基座；
2. 家族统一版本锁步（lockstep）：所有 `@yyc3/*` 同版本号，随家族统一演进（对应负面清单「禁止引入新核心依赖」——packages 化只搬移代码，不新增运行时依赖）；
3. 分批切换：每个应用一个迁移单元，禁止「复制与包引用长期双轨共存」。

## 二、多元化复用目标的分解

「多元化复用」在本项目语境下是四个具体场景，packages 层对每个场景的收益不同：

| 场景 | 现状路径 | packages 后路径 | 收益 |
| -------- | ---------- | ----------------- | ------ |
| R1 家族内跨应用复用 | 整目录复制（md5 实证见第三节） | `workspace:*` 依赖声明 | 修一处生效十处；漂移归零 |
| R2 新项目脚手架 | 复制 465 文件的应用再删业务（comic-drama 路径） | 模板 app + `@yyc3/*` 依赖 | 新应用业务文件占比从 <1%（309/465）趋近 100% |
| R3 跨形态复用（Web/Electron/CLI） | yyc3-dev 的 CLI 已手工复用 `lib/agent/loop`（同仓相对导入） | `@yyc3/agent` 同时被 GUI 应用与 CLI 消费 | 双形态零成本共享（已有成功先例） |
| R4 未来分仓/私服扩展 | 不可能（复制无版本） | lockstep 单仓起步 → 需要时升级 changesets + 私服 | 演进路径保留 |

> 判断依据：R3 已有先例（`apps/yyc3-dev/cli/yyc-ide.ts` headless 复用 agent loop 内核），说明「同代码多形态消费」是真实需求而非假想；R2 已有反例成本（yyc3-comic-drama 以 465 文件承载 309 行真实业务）。

## 三、现状证据：复制粘贴已不可持续（2026-11-07 实测）

### 3.1 已证实的复制与漂移样本

| 资产 | 分布 | 一致性 |
| -------- | -------- | ---------- |
| `src/database/`（9 文件 DB 引擎） | 十应用各一份 | md5 完全相同（最成功的"无意识复用"——恰证明该抽包） |
| `src/shared/ipc-types.ts` + 编译产物 | 十应用各一份 | md5 相同（且各应用都带着 .js/.js.map 编译产物入库） |
| `electron/`（5 文件壳） | 十应用各一份 | 模板级复制（plist 内嵌两套旧机器路径） |
| `deploy/`（server.mjs/nginx/plist/start.sh） | 十应用各一份 | 复制；digital-human 连 music 的 `subsonic-library.mjs`（230 行）一并误带 |
| `modules/shared/`（Layout/TopBar/Sidebar 等 19 个） | 十应用各一份 | 已分叉：实测 `Layout.tsx` 存在 4 组 md5 变体（7 应用同源 + gateway/digital-human 一组 + dev、comic-drama 各自漂移；2026-11-07 独立复验） |
| `Layout.tsx`（modules/shared 内） | 十应用各一份 | 实测 4 组 md5：94329…×8（admin/ai-assistant/ai-family/monitor/music/ops 及 admin、ops 的 modules/modules 嵌套副本）· 46ff3…×2（gateway/digital-human）· 20df1…（dev）· b8568…（comic-drama） |
| `modules/admin/`（22 组件，瘦身版） | 十应用各一份 | 瘦身程度不一，语义漂移 |
| `modules/dev/ide/`（30 文件 IDE） | yyc3-dev + yyc3-music（误带） | music 携带整 IDE 副本 |
| `HotelDashboard.tsx` + `CommStationPanel.tsx` | music/digital-human | 逐字节相同 |
| 包名 | yyc3-dev=`yyc3-ide`、yyc3-monitor=单体名 | 命名失控（无 workspace 强约束所致） |

### 3.2 盘点命令（迁移前全量摸底，写入 P0 交付）

```bash
# 全仓 ts/tsx/mjs 逐字节重复扫描（macOS）
find apps -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.mjs" \) \
  -not -path "*/node_modules/*" -not -path "*/dist*" \
  -exec md5 -r {} + | sort | awk '{c[$1]++; files[$1]=files[$1]" "$2} END{for(k in c) if(c[k]>1) print c[k], files[k]}' \
  | sort -rn > /tmp/yyc3-dup-report.txt
```

## 四、方案对比与选型

| 维度 | A 复制粘贴 + 同步脚本 | **B pnpm workspace + 源码型 packages（推荐）** | C npm 私服 + 独立发布 |
| -------- | ------------------------ | ---------------------------------------------- | ------------------------ |
| 一致性 | 差（同步滞后即漂移，已实证） | 好（单一事实源） | 好 |
| 新应用创建 | 复制 + 删减 | 模板 + 依赖声明 | 模板 + 版本号 |
| 构建链成本 | 零 | 低（源码型包无需构建步骤，Vite 直吃 TS 源） | 高（每包构建 + 发版 + 升级） |
| 版本治理 | 无 | lockstep 单版本 | 语义化多版本 + changesets |
| Electron 影响 | 无 | 无（纯前端源码，全部打进 dist；主进程仍只引类型） | 需额外处理打包文件集 |
| 团队纪律要求 | 低 | 中（workspace 协议 + 依赖边界校验） | 高（发版流程） |
| 与家族红线冲突 | 无 | 无 | 引入新基础设施依赖，过重 |

选 **B** 的决定性理由：家族统一技术栈（React 19.2.5/Vite 8.0.9/TS 5.9.3/Tailwind 4.2.1/Zustand 5.0.12 全家族一致）使「多版本共存」能力（C 的核心价值）没有用武之地；而「源码型包 + Vite 直吃 TS」让 B 的构建链成本趋近于 A。

## 五、packages 体系设计

### 5.1 分层与包清单

| 包 | 内容（源文件映射） | 依赖 | 阶段 |
| ------ | -------------------- | -------- | ------ |
| `@yyc3/shared` | `src/app/types/` 基础类型（common/auth/error/ui/i18n/layout）、`lib/env-config.ts`、`lib/validators.ts`、`lib/config-validator.ts`、`lib/yyc3-icons.ts`、`lib/api-config.ts`、`lib/ollama-url.ts`、`src/shared/ipc-types.ts` | **零依赖**（peer: typescript 类型层） | P2 |
| `@yyc3/database` | `src/database/` 9 文件（DatabaseAdapter、ConnectionManager/Pool/Monitor、IndexManager、QueryAnalyzer/Cache、SlowQueryMonitor） | `@yyc3/shared` | P2 |
| `@yyc3/ui` | `components/ui/` 50 原子、`modules/shared/` 19 个（AppShell 族）、GlassCard/ErrorBoundary/OfflineIndicator/ConnectionStatus、motion（FadeIn/LazyWrap/AudioVisualizer/EmotionVisualizer/EmotionRipple）、theme/、branding/、data-display/ | peer: react 19.2 / react-dom / tailwindcss 4.2；依赖 `@yyc3/shared` | P3 |
| `@yyc3/core` | `core/layout/AgentClockLayout`（自 AIFamilyPage 抽离）、router 工厂（createHashRouter + withSuspense）、`createRootStore` 工厂 + 基础 slice（app/ui-prefs/settings-ssot/offline）、hooks 13 个通用、`lib/`（storage/network/auth/sync/security）、`services/storageManager.ts`、i18n 框架 | `@yyc3/ui` · `@yyc3/database` · `@yyc3/agent` · `@yyc3/shared` | P4 |
| `@yyc3/agent` | `lib/agent/` 基座（agent-base/agent-types/agent-orchestrator）、`lib/mcp/` 5 文件、`lib/yyc3-core/`（auth/mcp/multimodal/skills 无业务部分） | `@yyc3/shared` | P4 |
| `@yyc3/electron-shell` | `electron/` 5 文件模板 + tsconfig + electron-builder 配置模板（构建期模板，参数化 appId/端口） | 构建期工具（electron ^41） | P4 |
| `@yyc3/deploy` | `deploy/` 模板（server.mjs/nginx/plist 生成器，修正机器路径硬编码）+ plist 规范 `com.yyc3.app.<name>(.server)` | 构建期 | P4 |
| `@yyc3/admin-kit`（可选） | admin 域跨应用瘦身支撑页组件（settings/users/rbac/theme 通用部分） | `@yyc3/ui` · `@yyc3/core` | P5 |
| 业务域包（按需） | `@yyc3/music-core`（FamilyMusic/VinylPhotoPlayer/CoverFlow——终结 ai-family 与 music 复制同源）、`@yyc3/business-comm`（CommStationPanel——music/digital-human 剥离后的过渡宿主） | `@yyc3/ui` · `@yyc3/core` | P5 |

### 5.2 依赖图（唯一合法方向，CI 强制校验）

```
                ┌──────────────── apps/yyc3-*（十应用，各自独立入口）────────────────┐
                │                                                                  │
                ▼        ▼          ▼            ▼             ▼                   │
          @yyc3/admin-kit(可选)  @yyc3/music-core 等(可选业务域)                   │
                │                      │                                          │
                ▼                      ▼                                          │
            @yyc3/core ◄──────────── @yyc3/ui                                    │
          (clock/router/store/      (50 原子/AppShell/                               │
           hooks/lib/i18n/storage)   motion/theme/branding)                        │
                │            │            │                                         │
                ▼            ▼            ▼                                         │
        @yyc3/database   @yyc3/agent   (peer: react·tailwind)                       │
                │            │                                                      │
                └─────► @yyc3/shared（零依赖基座：types/env/ipc） ◄──── 构建期: @yyc3/electron-shell · @yyc3/deploy
```

规则：①箭头单向，禁止反向与跨级跳跃（业务域包不可互引）；②`@yyc3/shared` 不 import 任何 `@yyc3/*` 与三方运行时；③ui 层组件禁止引 store/database（保持纯展示 + props）。

### 5.3 包形态与工程约定

- **源码型包**：`package.json` 的 `exports` 直接指向 `./src/index.ts`（Vite 8 dev/build 原生支持，无预构建步骤）；`types` 字段同址，TS 直接解析；
- **workspace 协议**：apps 侧一律 `"@yyc3/ui": "workspace:*"`，杜绝版本漂移；**【2026-11-07 P2 修订】**apps 入 workspace 前的过渡期以 `link:../../packages/*` 桥接消费（零解析漂移；P1 实测 apps 入册触发 454 包漂移违锁步红线），入册时一行改回 workspace:*；
- **peerDependencies 强制**：react/react-dom/tailwindcss 只能声明为 peer（防 React 19 双实例）；CI 加 `pnpm dedupe --check`；
- **根 workspace 文件**：新增根 `package.json`（private、packageManager 锁 pnpm 9、scripts 聚合 lint/test/type-check）与 `pnpm-workspace.yaml`（`apps/*` + `packages/*`）；
- **命名纪律**：包名小写 `@yyc3/<kebab>`，与目录一一对应（吸取 yyc3-dev=`yyc3-ide` 教训）。

## 六、关键工程坑位（实施前必读）

| # | 坑位 | 处理 |
| ---- | ------ | ------ |
| 1 | **Tailwind 4 workspace 内容扫描**：@tailwindcss/vite 的自动内容检测不扫 node_modules 与包软链 | 各应用 `src/styles/tailwind.css` 显式 `@source "../../../../packages/ui/src";`（或 `@import "@yyc3/ui/tailwind.preset.css"` 统一令牌）。漏配症状：包内类名不生成样式——列入 P3 验收项 |
| 2 | **manualChunks 判定**：`manualChunks(id)` 以 `id.includes('node_modules')` 分包；workspace 软链解析后 `@yyc3/*` 源码 id 不含 node_modules，会落入 app 主 chunk | vite.config 的 manualChunks 增加分支：`if (id.includes('/packages/')) return 'yyc3-vendor'`（或按包细分）；否则主包体积可能劣化，威胁 ≤275KB 指标 |
| 3 | **lockfile 合并**：十份独立 `pnpm-lock.yaml` → 单根 lock；存在依赖差异（@huggingface/transformers 仅 ai-family/comic-drama） | pnpm workspace 原生支持应用级差异依赖；差异保留在 app package.json，仅统一可统一者；迁移后删除各 app 内 lock |
| 4 | **persist 键与存储前缀**：共享 storage 层后键名冲突风险 | `VITE_YYC3_STORAGE_PREFIX` 纪律强化：每应用唯一前缀，P2 验收清单含键名冲突扫描 |
| 5 | **测试联动**：core/ui 包自带单测，app 侧 250+ 测试 import 路径变化 | 包测试随包走（vitest workspace projects）；app 测试按应用分批改 import；总纲「先迁测试再迁实现」原则不变 |
| 6 | **Electron 打包**：担心 packages 产物需入 asar | 无需——packages 全部是前端源码，Vite 打进 app dist；主进程仅类型级引用。验收时跑 `build:mac` 冒烟确认 |
| 7 | **gateway shared 漂移裁决**：包化前必须先裁决 FadeIn 等差异归属 | P0 裁决清单项；裁决前禁止该应用先行接包 |
| 8 | **双轨共存**：复制目录与包并存期越长越危险 | 每应用一个迁移 PR：同 PR 内删复制目录 + 改 import + 过测试；不同应用可分批 |

## 七、实施路线图（P0–P5）与总纲阶段映射

| 阶段 | 内容 | 交付物 | 验收标准 | 对应总纲阶段 |
| ------ | ------ | -------- | ---------- | -------------- |
| P0 ✅ 已执行（2026-11-07） | 盘点与裁决 | 3.2 命令产出的重复报告（**704 组/3347 冗余副本**）；gateway 漂移证据；包边界评审纪要 | 报告已入库《[P0 报告](./YYC3-Cloud-Intelli-Matrix-P0重复盘点与漂移证据报告.md)》；所有者裁决：**漂移归属延后至 P3 专项**（P1/P2 可先行，gateway 裁决前不接包）；Q4 折入路线（music=完整 packages 化试点候选）；Q6 证据裁结 | 阶段 0 延伸 |
| P1 ✅ 已执行（2026-11-07 · Shape-2） | workspace 骨架 | 根 package.json + pnpm-workspace.yaml（packages/* 成员）+ 边界扫描器（虚拟包规则：跨应用引用禁止） | 根安装 ✓ · 十应用 frozen 重装 10/10 ✓ · 十应用 tsc 全 0 ✓ · 构建地标锚定（react-vendor 779KB ≈ 10 月审计值）· apps/ 零触碰；**Shape-2 裁决**：apps 暂不入 workspace，随 P2 以 **link: 桥接**逐个消费共享包（锁步零漂移） | 预骨位 1 前置 |
| P1 | workspace 骨架 | 根 package.json + pnpm-workspace.yaml；dependency-cruiser/boundaries 规则（此时按「虚拟包」目录规则约束现有复制代码的 import 边界） | 全十应用 `pnpm i` 一次通过；边界校验 CI 门禁生效；构建体积零变化 | 阶段 1 前置 |
| P2 🟩 Stage-A 已执行（2026-11-07） | 基础包 | `@yyc3/shared`（25 全同源类型 + config-validator + yyc3-icons + ipc-types）+ `@yyc3/database`（9 引擎 + database-types/storage 适配件归位）；**裁决篮六件**（env-config/api-config/ui-types/validators/ollama-url/sdk-types）留应用侧待 P3 裁决 | 双包 tsc 真绿 0/0 ✓ · workspace:* 链接 ✓ · CI 假绿修正（sdk-types 依赖 ui-types）；**Stage-B 待续**：应用消费走 link: 桥接（零漂移），admin 试点先行 | 阶段 4 第一步 |
| P3 | UI 包（= yyc3-ui 规划位落地） | `@yyc3/ui`；十应用 `components/ui/`+`modules/shared/` 删除 | 十应用 UI 视觉回归（截图对照）零差异；Tailwind @source 生效；主包体积不劣化 | 阶段 4 第二步 |
| P4 | 核心包 | `@yyc3/core`（含 AgentClockLayout）+ `@yyc3/agent` + `@yyc3/electron-shell` + `@yyc3/deploy` 模板化 | 时钟布局抽离四步流程完成（模块拆分指导第七节）；electron 三平台构建通过；新应用可用「模板+依赖」创建（R2 达成） | 阶段 2+3 产物包化 |
| P5 | 业务域包（按需） | `@yyc3/admin-kit`、`@yyc3/music-core`、`@yyc3/business-comm` 等 | music/digital-human 的 business 副本剥离；ai-family↔music 音乐组件同源收敛 | 阶段 4 收尾 |

> 排序理由：database/shared 最稳定（md5 已证十处一致）→ 先行建立信心；ui 收益最大但触碰视觉回归 → 置中；core 依赖 ui 且含时钟抽离 → 随后；业务域包争议最多（归属裁决）→ 最后按需。

## 八、与十应用及规划位的关系

- **yyc3-ui 规划位**：P3 完成即视为该规划位落地（形态为包，非应用），《YYC3-UI-Readme》随之关闭；
- **yyc3-communication 规划位**：P5 的 `@yyc3/business-comm` 是其低成本过渡形态；独立成应用时以「模板 + @yyc3/* 依赖」创建（R2 首个试点）；
- **yyc3-admin 瘦身副本**：P5 `@yyc3/admin-kit` 收敛十应用 settings/users/rbac 支撑页；
- **yyc3-ai-intelligence 规划位**：若未来启动，其决策组件回抽目标即 `@yyc3/ai-decision` 业务域包（见该 Readme 第五节）；
- **单体源项目**（仓库根 `YYC3-CloudPivot-Intelli-Matrix/`）：保持原样作为回归对照基线，不参与 workspace。

## 九、风险与红线

1. **迁移顺序风险**：先包后删 vs 先删后包——一律「同 PR 切换」，杜绝双轨（坑位 8）；
2. **视觉回归风险**：ui 包化触及十应用全部页面，必须逐应用截图对照（74 张导航截图 + 各应用关键页）；
3. **体积回归风险**：坑位 2 的 manualChunks 分支缺失会让共享源码挤入主包——每阶段产出 bundle 对比报告；
4. **纪律风险**：包边界被业务侵蚀（往 @yyc3/ui 塞业务组件）——dependency-cruiser 规则 + P5 起包 OWNER 制（每包一名维护者）；
5. **红线**：packages 化不引入任何新运行时依赖（react/tailwind 等版本锁步家族现有值）；不改 Electron/部署能力；不动 CI 提交规范。

## 十、质量检查清单

- ✅ 全仓 md5 重复报告归零（P5 后复跑 3.2 命令）；
- ✅ 依赖方向校验零违规（dependency-cruiser）；
- ✅ `pnpm dedupe --check` 通过，react 单实例；
- ✅ 十应用 `pnpm test`、`pnpm build`、`build:mac` 全绿；
- ✅ bundle 对比：主包 ≤ 275KB、首屏 ≤ 1s 不劣化；
- ✅ 新应用创建演练：仅改 config + 新增 modules 即可运行（R2 验收）；
- ✅ 包文档：每包 README（API、边界、OWNER）齐备。

---

## 十一、历史蓝图衔接（2026-11-07 记录恢复）

仓库根遗留 swap 恢复出团队早期《项目拆分指导文档》草案（约 2026-10-09，yyc3-77 机），其中已有一版更细粒度的包架构蓝图——全文见《[YYC3-项目拆分指导文档-历史草案恢复](./YYC3-项目拆分指导文档-历史草案恢复.md)》。本节裁决：**蓝图哪些被本指导采纳、哪些缓议、哪些与十应用现状冲突**。

### 11.1 包映射裁决表

| 蓝图包 | 本指导对应 | 裁决 |
| ---------- | ------------ | ------ |
| @yyc3/types + @yyc3/shared-utils | @yyc3/shared（P2） | ✅ 采纳合并 |
| @yyc3/contracts（ROUTES 常量/CrossModuleEvent/EventBus） | 并入 @yyc3/shared 的 `contracts/` 子层 | ✅ 采纳（跨模块事件契约正是 data-bus 缺的类型化外壳） |
| @yyc3/design-system（theme.css/@theme/Storybook/组件） | @yyc3/ui（P3）+ `tailwind.preset.css` | ✅ 采纳（含 data-theme 双主题与语义令牌 `bg-primary` 改写） |
| @yyc3/data-core（Supabase/WS/rest/ports/缓存/process） | @yyc3/database（P2）+ @yyc3/core 的 `lib/network`（P4） | ✅ 采纳拆分落位（data-core 禁依赖 React 的规则随之并入 shared 基座红线） |
| @yyc3/ai-core | @yyc3/agent（P4） | ✅ 采纳更名 |
| @yyc3/hooks | 并入 @yyc3/core/hooks | ✅ 采纳 |
| @yyc3/react-data（DataProvider/useQuery 层） | 无对应 | ⏸ 缓议——现家族用 Zustand + 自研 websocket-manager，无 TanStack Query/独立 query 层；引入即新核心依赖（踩红线），待 P4 后按需评审 |
| @yyc3/worker-pool | 无对应 | ⏸ 缓议——现有 workers 仅 whisper-worker；CPU 密集场景出现时再立项 |
| apps/web-app + apps/electron-app 单壳多形态 | 现状 apps/yyc3-* 十应用 + 每应用内嵌 electron/ | ⚠ 冲突保留现状——十应用各自独立运行/部署是家族既定格局；蓝图「单 App 多形态」留作远期演进选项 |
| module-monitor/inspection/operation/ai/settings | 现状 apps/yyc3-* 即模块容器（monitor/ops/ai…） | ✅ 语义等价，命名随现状 |

### 11.2 直接采纳的工程资产（编入本指导对应章节）

1. **dependency-cruiser 规则集**（no-circular / no-orphans / no-data-core-to-react / no-ui-to-hooks / no-module-to-module）→ P1 校验层直接落地（本指导 5.2 依赖规则的现成实现）；
2. **turbo pipeline + 根 scripts**（含 `pnpm graph`）→ P1 可选项（家族十应用独立 pnpm script 亦可用，turbo 非强制）；
3. **changesets 配置**（ignore apps 与业务包、internal deps patch）→ 对应本指导「lockstep 锁步」策略的可执行化；
4. **分层覆盖率门禁**（核心包 85% / 业务组件 80% / 模块 60%）→ 替代本指导 P4 验收的单值 90% 表述，按层细化；
5. **体积门禁**（Web 350KB gzip size-limit、Electron 安装包 ≤120MB、交互 <16ms）→ 并入 P3-P5 验收（与总纲「主包 ≤275KB、首屏 ≤1s」并存，取更严者）。

> 结论：本指导的 P0–P5 路线不变；蓝图提供的是**包粒度的细分参照与工程门禁原值**，两者合并后即为完整版 packages 体系。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | ---- | ---- |
| v1.4.0 | 2026-11-07 | P2 Stage-A 已执行标注 + §5.3 link: 桥接修订（过渡期消费协议）+ 裁决篮五件登记（env-config/api-config/ui-types/validators/ollama-url 留应用侧，P3 裁决） | YYC³ Team |
| v1.3.0 | 2026-11-07 | P1 已执行标注（Shape-2）：根骨架 + 边界扫描器落地、454 包漂移实测→apps 暂不入 workspace（锁步保全）、坑位 8 分批纪律确认、混合态清装教训 | YYC³ Team |
| v1.2.0 | 2026-11-07 | P0 已执行标注：盘点报告入库（704 组/3347 副本）+ 三项所有者裁决（漂移延后 P3/music 试点/所有者代行）+ Q6 证据裁结；新增 P0 证据报告文档 | YYC³ Team |
| v1.1.1 | 2026-11-07 | 自查整改：§3.1 证据表按独立 md5 复验精化（Layout.tsx 4 组变体清单）· §九截图数 69→74 | YYC³ Team |
| v1.1.0 | 2026-11-07 | 新增第十一节：衔接 2026-10-09 历史蓝图（swap 恢复），包映射裁决 + 工程资产采纳（dependency-cruiser 规则集/分层覆盖率/体积门禁） | YYC³ Team |
| v1.0.0 | 2026-11-07 | 初版：必要性结论（复制漂移实证）、三方案对比、@yyc3/* 九包分层、八坑位、P0-P5 路线 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
