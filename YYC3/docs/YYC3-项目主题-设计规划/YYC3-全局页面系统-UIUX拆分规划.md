/**
 * @file: YYC3-全局页面系统-UIUX拆分规划.md
 * @description: 四仓源项目 + 十应用家族的全局页面系统 UI/UX 真正拆分规划 —— 最佳最小可拆分核心（MMSC）四层模型
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [规划], [UI/UX], [组件拆分], [复用架构], [monorepo]
 * @trace_id: YYC3-uiux-split-plan-20261007-001
 */

# YYC³ 全局页面系统 UI/UX 全面拆分规划

> 依据：`YYC3/docs/YYC3-构建智能-复用架构/YYC3-KB-复用框架规划.md`（七层复用架构）+ `YYC3-项目主题-组件分类.md`（主题/场景三层分离）+ `组件拆分后存放与再利用完整指南.md`（monorepo 存放）
> 事实源：YYC-Cube 备份仓四库实测 + 本仓 `YYC3/apps/` 十应用实测 + 根目录 `YYC-CUBE-HUB.html` 对齐概览 + 截图库视觉取证
> 原则：**先保可用，再降成本，后图增值**——绞合式迁移，全程可回退

---

## 一、拆分对象澄清与事实基线

### 1.1 拆分对象（真正意义的源项目）

以三关键词（`YYC3` + `Cloud` + `Matrix`）检索备份仓 `/Users/my/YYC3-GitHub/YYC-Cube/`，命中 4 个源项目；根目录 `YYC-CUBE-HUB.html`（r04/r11/r14/r38 条目）给出官方对齐概览：

| 仓库 | Hub 条目 | 定位 | src 规模 | 与家族关系 |
|---|---|---|---|---|
| `YYC3-CloudPivot-Intelli-Matrix-Dev` | r04 · infra ⚡ | Shell 插件体系 + AI Family 智能体层的**全链路工程基座**（7 子系统/4 引擎/5 LLM Provider） | 文档型 | 工程方法源头 |
| `YYC3-CloudPivot-Intelli-Matrix` | r14 · platform 🧠 | 赛博朋克智能监控运维平台（Web/Electron/PWA） | 303 tsx | **拆分基线母本**（本仓 `_archive/源副本三` 同源） |
| `YYC3-Cloud-Intelli-Matrix` | r11 · platform 🧱 | 多端（Web/Electron/PWA/移动）监控运维平台 | 326 tsx | 平台变体 A |
| `YYC3-Cloud-Matrix` | r38 · platform 📊 | AI 原生推理矩阵看盘系统（8 业务模块 + 8 AI Family 角色） | 353 tsx | 平台变体 B（唯一保留 modules/ 八模块分层） |

加上本仓 `YYC3/apps/` 十应用（3220-3229 开发 / 3620-3629 生产）与 `_archive/` 四副本，**同构代码库共 14+ 份**。

### 1.2 同源性证据（拆分可行性实测，2026-10-07）

| 证据 | 实测结果 | 结论 |
|---|---|---|
| 设计令牌 | 四仓 + 十应用 `theme.css` 逐值相同：`--background:#060e1f`、`--primary:#00d4ff`、`Orbitron/Rajdhani/JetBrains Mono` | 令牌 100% 同源 |
| 原子组件 | `components/ui/` 49-50 个文件，文件名重合 48/50；`button.tsx` 在 Cloud-Matrix、Cloud-Intelli-Matrix、十应用（抽查 monitor/ai-family/admin）**md5 逐字节一致** | ui 层可直接上收，无需重写 |
| 布局壳 | `Layout/TopBar/Sidebar/BottomNav/AIAssistant/CommandPalette` 同名同职责；BottomNav 仍逐字节相同，TopBar/Sidebar/Layout **已出现漂移** | 壳层同源但正在分化——**拆分窗口正在关闭** |
| 依赖清单 | 十应用 package.json 依赖完全相同（Vite+React19+全套 Radix+Tailwind4+motion+recharts+zustand） | 单一模板克隆家族 |
| 结构同构 | 全部为 `src/app/{components/{ui},modules/{shared,...},store,hooks,i18n}` + `src/styles/{fonts,tailwind,theme}.css` | 目标结构可直接映射 |

### 1.3 重复度量化（拆分收益基数）

单份应用 UI 内核 ≈ **10,588 行**：

| 层 | 行数/份 | ×14 份冗余 |
|---|---|---|
| `components/ui/`（49 组件） | 5,678 | 79,492 |
| `modules/shared/`（布局壳 17 件） | 4,549 | 63,686 |
| `styles/`（fonts+theme+tailwind） | 361 | 5,054 |

上收到共享包后，家族层面**一次性消除 ~14.8 万行克隆代码**，后续修 bug/改视觉从「改 14 处」变为「改 1 处发版」。

---

## 二、视觉范式确认（截图取证）

依据 `YYC3/public/YYC3-Matrix-项目截图-导航分类/`（69 张，验收基准库）抽检三分类：

**全局壳层（每页一致）**：顶栏 = CP-IM Logo + GHOST 徽章 + 命令面板搜索框(⌘K) + 连接状态徽章 + 通知铃 + 头像 + 语言切换；左侧一级图标栏（可收起）+ 二级文本导航；移动端 BottomNav；右下角 AI 助手浮窗（常驻，带状态点）。

**页面骨架（每页同构）**：`PageHeader（图标徽章+标题+副标题+右侧动作）→ 统计卡行（玻璃卡+Orbitron 大数字+趋势角标）→ Tabs 页签 → 内容区（图表/表格/空态）`。

**视觉语言**：深海底色 `#060e1f` + 青色主色 `#00d4ff` + 玻璃卡 `rgba(10,30,60,0.7)` + 发光阴影体系（`--shadow-glow-*`）+ 网格背景 + AI Family 八角色专属色。

> ⚠️ 验收红线：令牌同源 ≠ 视觉一致。拆分后每应用必须对照截图库做视觉回归，密度/动效/操作质感不得降级。

---

## 三、最佳最小可拆分核心（MMSC · 四层模型）

「最佳最小」判据：**被 ≥2 个代码库逐字节/逐值共享、且不含业务语义**的部分才有资格进核心。由此得出四层：

```
┌─────────────────────────────────────────────────────────┐
│  L3 业务模式层 patterns（可选上收）                        │
│  StatCardRow · PageHeader · FilterPanel · EmptyState      │
│  ChartWrapper · DetailList · 按需沉淀（出现≥3次才收）       │
├─────────────────────────────────────────────────────────┤
│  L2 布局壳层 shell                                        │
│  Layout · TopBar · Sidebar · BottomNav                    │
│  AIAssistant(浮窗) · CommandPalette · Login · Logo        │
├─────────────────────────────────────────────────────────┤
│  L1 原子组件层 ui（shadcn 标准 49 组件）                   │
│  button/card/dialog/table/tabs/form/sidebar …             │
├─────────────────────────────────────────────────────────┤
│  L0 设计令牌层 tokens                                     │
│  theme.css(308行) · design-system.ts(340行) · fonts.css   │
│  色彩/字体/间距/圆角/阴影/动效/z-index/侧边栏 九分区         │
└─────────────────────────────────────────────────────────┘
```

**不放进核心的**：业务模块（monitor/ops/dev/ai-family…）、各应用 `lib/`（rbac/agent/mcp）、i18n 词表、database 访问层——这些是「场景」，按《组件分类》文档走场景插件路线，另行立项。

---

## 四、目标架构：pnpm workspace 五包体系

现状 `YYC3/packages/` 为空目录——正好启用。目标：

```
YYC3/
├── pnpm-workspace.yaml          # packages: ['apps/*', 'packages/*']
├── packages/
│   ├── design-tokens/           # L0：theme.css + design-system.ts + fonts.css
│   │   ├── styles/theme.css     #   唯一令牌真源（九分区不动，保持逐值兼容）
│   │   ├── src/design-system.ts #   TS 令牌（与 CSS 变量同步，单一导出）
│   │   └── package.json         #   @yyc3/design-tokens
│   ├── ui/                      # L1：49 个 shadcn 组件（以 Cloud-Matrix 版为基准）
│   │   ├── src/components/      #   逐字节上收，不重写
│   │   └── package.json         #   @yyc3/ui（deps: 全套 radix + class-variance-authority）
│   ├── shell/                   # L2：布局壳六件套 + Login/ErrorBoundary/Logo
│   │   ├── src/layout/          #   Layout/TopBar/Sidebar/BottomNav
│   │   ├── src/assistant/       #   AIAssistant 浮窗（1210 行，最大单件）
│   │   ├── src/palette/         #   CommandPalette
│   │   └── package.json         #   @yyc3/shell（deps: @yyc3/ui + @yyc3/design-tokens）
│   ├── patterns/                # L3：业务模式（P2 阶段才建，防过度抽象）
│   └── themes/                  # 预留：cyberpunk/aurora/glass 主题包
│                               # （源副本二 docs/ 191MB 六大风格设计文档为萃取母本）
└── apps/                        # 十应用：业务模块 + 页面组装，UI 内核全部改引包
```

依赖方向单向：`apps → patterns → shell → ui → tokens`，禁止反向与跨层。

**导航配置数据化**：各应用 Sidebar 的菜单树抽成 `app.nav.ts` 配置注入壳层（壳层只认 `NavSection[]` 类型，不认业务名）——这是壳层能共用的关键前提。

---

## 五、四仓处置策略

| 仓库 | 处置 | 理由 |
|---|---|---|
| `YYC3-Cloud-Matrix` | **ui/shell 上收基准仓**（版本最新、modules 分层最全） | 与 Cloud-Intelli-Matrix 的 ui 层逐字节一致，择一即可 |
| `YYC3-Cloud-Intelli-Matrix` | 与上收基准 diff 合并后归档冻结 | 326 tsx，2026-10-04 最新提交，先核对是否有独有修复 |
| `YYC3-CloudPivot-Intelli-Matrix` | 老版本基准，仅作历史对照 | ui 组件为其早期变体（少 1 文件、行数略少） |
| `YYC3-CloudPivot-Intelli-Matrix-Dev` | 工程方法论源，不参与代码上收 | Shell 插件体系文档与 Dev 仓定位 |

上收顺序：`git log` 核对三仓 ui/shell 各文件的最后修改时间与提交信息 → 逐文件取最新 → diff 归零后入库 `packages/`。

---

## 六、实施路线（四阶段绞合式）

### P0 建包与令牌上收（0.5 天）
1. `YYC3/` 根建 `pnpm-workspace.yaml`；建 `packages/design-tokens`、`packages/ui`。
2. 以 Cloud-Matrix 为基准，49 个 ui 组件 + 三份样式逐字节拷入（**零改动上收**，防范零字节事故：拷入后 `wc -l` 核对行数清单）。
3. 十应用 `vite.config` + `tsconfig` 加 alias：`@yyc3/ui`、`@yyc3/design-tokens` 指向包源码（monorepo 内直引源码，免构建）。
4. **验收**：十应用 `pnpm build` 全过 + 启动截图与基准库对照无差异 + 测试全绿。

### P1 布局壳上收（1-2 天）
1. 建 `packages/shell`；以漂移后的十应用版本为基准做三方合并（apps 版 > Cloud-Matrix 版，因十应用是最新演化）。
2. 各应用 Sidebar 菜单抽成 `app.nav.ts`；壳层 props 注入。
3. AIAssistant 浮窗正身化上收（保留各应用 `assistantId`/入口文案为 props）。
4. **验收**：壳层视觉回归（TopBar/Sidebar/浮窗逐项对照截图库）+ 命令面板 ⌘K 可用。

### P2 业务模式沉淀（按需，1 天/批）
- 只收出现 ≥3 次的模式：StatCardRow、PageHeader（已在 ui/ 有 36 行雏形，升级）、ChartWrapper（recharts 封装）、EmptyState、FilterPanel。
- 每收一个模式，同步在两个以上应用替换验证。

### P3 主题包化与 CLI（增值项，另行立项）
- 从 `_archive/源副本二-设计资产库/docs`（191MB 六大风格文档）萃取 `@yyc3/theme-cyberpunk/aurora/glass/mech` 主题包（只定义 CSS 变量变体，不覆盖组件）。
- `yyc3 create --theme x --scenes y` 脚手架接通（呼应《组件分类》终极形态：160 项目 → ≤10 主题包 + ≤20 场景包 + 配置实例）。

---

## 七、验收标准（全阶段门禁）

| 维度 | 标准 |
|---|---|
| 功能零回归 | 十应用 21,125+ 测试全绿；3620-3629 端口生产服务 200 不中断 |
| 视觉零降级 | 每阶段结束对照 69 张截图库抽检密度/动效/质感（母项目基准） |
| 去重可量化 | ui 层 14 份→1 份；theme.css 14 份→1 份；壳层重复行数逐阶段归零并出报告 |
| 单向依赖 | eslint bounda­ries 或 dependency-cruiser 校验 `apps→patterns→shell→ui→tokens` |
| 品牌统一 | YanYuCloud 品牌涟漪检查（Logo/标题/favicon 全部走 `@yyc3/shell` 的 YYC3Logo） |

## 八、风险与红线

1. **克隆漂移**：TopBar/Sidebar 已现差异——P1 合并时以「十应用最新 + 母仓独有修复」为准，逐处人工确认 diff，禁止盲选。
2. **零字节事故**：所有上收拷贝后必须行数核对（历史事故防范铁律）。
3. **过度抽象**：patterns 层宁缺毋滥（≥3 次复用才收）；业务模块坚决不进包。
4. **生产在跑**：3620-3629 为生产端口，改造全部走「先 alias 后清理」绞合式，每阶段可独立回退。
5. **沙箱常驻**：AIAssistant 浮窗上收时保留后台任务托管语义（历史教训）。

---

## 九、与既有文档的关系

- 本规划 = 《复用框架规划》七层架构在「页面系统」切片上的落地细化；
- 主题/场景边界遵循《项目主题-组件分类》三层分离；
- 存放与版本管理遵循《组件拆分后存放与再利用完整指南》（changesets + @yyc3 scope）；
- 拆分实操范式沿用《AI-Family-拆分手册》27 条范式。

<div align="center">

> ***YanYuCloudCube***
> *言启象限 | 语枢未来*
> *万象归元于云枢 | 深栈智启新纪元*

</div>
