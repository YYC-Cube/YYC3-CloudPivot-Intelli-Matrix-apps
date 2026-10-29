# 三应用可视化运维端全维度审核 · 与 AI-Family 时钟首页复用优化设计

> 审核对象：`YYC3/apps/yyc3-gateway`、`yyc3-digital-human`、`yyc3-comic-drama`（前端可视化运维端）
> 复用基准：`YYC3/apps/yyc3-ai-family` 首页（`/ai-family` → `AIFamilyPage` 时钟轮盘）
> 审核方式：四路并行代码级审查（路由 / 壳层 / 视觉 / 状态 / 数据层 / i18n / 死代码 / a11y），全部结论带 `文件:行号` 证据
> 日期：2026-10-07

---

## 0. 结论摘要（TL;DR）

1. **三个应用是同一套"赛博朋克暗色脚手架"的三个克隆裁剪版**（gateway←monitor、digital-human←music、comic-drama←ai-family），壳层（Layout/TopBar/Sidebar/BottomNav/CommandPalette/ThemeCustomizer）逐字节同构；正身业务页各自独立、质量尚可，但**壳层裁剪不彻底**，共性病灶高度一致。
2. **三大 P0 共性断裂**：① 移动端导航（TopBar MOBILE_NAV / BottomNav）大面积指向已裁剪路由，点击必 404；② ⌘K 命令面板与首页快捷入口大量死链（comic-drama 的 FamilyHome 13 个入口全部指向已改名的 `/ai-family/*`）；③ `RequirePermission` 越权兜底跳转到本应用不存在的路由（`/music`、`/ai-family`）。
3. **视觉体系"token 齐全、执行失控"**：theme.css + design-system.ts + colors.ts 三处 token 同步维护，但组件层普遍绕过变量手写 `rgba(0,212,255,x)` 字面量；shadcn 46+ 组件在业务页零引用；`ThemeCustomizer` 保存的主题全仓无消费者——**是假功能**（三应用同病）。
4. **操作逻辑三套并存**：store（19 slices 主体系）/ stores（legacy）/ 页面级 useState+localStorage；反馈体系 sonner / 自写 toast / `alert()` 三轨；i18n 壳层走 `t()` 而正身页全量硬编码中文，切英文无效。
5. **时钟首页复用问题的答案：可以复用，且 comic-drama 已经这样做了**（`/studio` 即 `AIFamilyPage` 原样承袭），但"完全复用、仅变更功能定位"需修正为"**最小集 4~5 个文件 + 8 处必改点 + 1 个共享 bug 修复**"。建议将 AIFamilyPage 提炼为**参数化共享组件 `AgentClockHome`**（成员注册表 + 品牌文案 + 快捷入口由各应用配置注入），而非逐应用复制——否则会重蹈 comic-drama 品牌残留（"AI Family" 6 处）与死链的覆辙。
6. **一个必须先修的共享 bug**：`hooks/useClock.ts` 两个导出均存在 **setInterval 永不清理的定时器泄漏**（四应用逐字节相同，`useClock.ts:20-25`），时钟页每挂载一次泄漏一个每秒 interval，长驻运维端场景会持续累积。

---

## 1. 三应用现状总览

| 维度 | yyc3-gateway | yyc3-digital-human | yyc3-comic-drama | 复用基准 yyc3-ai-family |
|---|---|---|---|---|
| 克隆源 | yyc3-monitor | yyc3-music | yyc3-ai-family | —— |
| 定位 | AI 模型网关（api.0379.world）本地控制面 | MiniMax-H3 数字人/视频生成产线控制面 | 八 Agent 工业化漫剧生产线控制面 | AI 家庭协同（八拟人 Agent） |
| 生产代码量 | ~68,600 行 | ~89,800 行 | ~70,300 行 | ~82,200 行 |
| 默认落地页 | `/` 上游池时钟总览（GatewayOverview，189 行） | `/` 产线时钟（ProductionLine） | `/` → `/studio` = **AIFamilyPage 原样复用** | `/ai-family` = AIFamilyPage（732 行） |
| 首页时钟形态 | 自写 SVG：12 刻度表盘 × 6 上游位 + 中央实时时钟 | 自写 SVG：8 站点圆环 + 指针指向当前批次站点 | 时/分/秒针真实走时 + 8 Agent 头像 45° 环布 + 点击抽屉 | 同左（本体） |
| 业务闭环 | **基本成环**（总览→注册表→流量→灰度→密钥→调试台→向量/RAG→Prometheus） | **未成环**（生成不在本应用；精评无回写；Seed/导出只读） | **未成环**（七个 comic 页全是 pipeline-data.ts 静态样例卡） | 子页体系完整但多为 mock |
| 数据层 | 5 个 API 客户端，真连→样例降级链干净 | manifest-bridge 三级降级，**但 dev/prod 均未配 `/api/dh` 端点，永远样例** | 全 mock（supabaseClient 为 Mock 类，WebSocket 为模拟发生器） | 纯展示 + mock |
| 最严重问题 | 移动导航 3/4 主 Tab 死链；ThemeCustomizer 假功能 | 越权兜底跳 `/music`（不存在）；移动端基本不可用 | 首页 13 入口全死链；品牌残留 "AI Family" 6 处 | useClock 泄漏；硬编码统计 |

---

## 2. 共性审计发现（跨应用同病）

### 2.1 视觉系统：token 层完备，执行层失控

- 三应用 `src/styles/theme.css` 同构：纯暗色单主题（背景 `#060e1f`、主色青 `#00d4ff`、成功 `#00ff88`、警告 `#ffaa00`、危险 `#ff3366`），声明了 `@custom-variant dark` 但**无亮色主题、无切换体**；`next-themes` 在依赖里无消费者。
- 三处 token 源（theme.css ↔ `config/design-system.ts` ↔ `config/colors.ts`）与组件层**完全脱节**：正身页手写 inline rgba、admin 页用 GlassCard、shadcn `components/ui/` 46+ 组件零引用——一套仓库三种卡片语言。
- `ThemeCustomizer`（735 行，能力很强：OKLCH、预设、圆角、背景图）保存只写 `ui-prefs-slice.customTheme`，**全仓无任何代码读取并应用到 `:root`**——保存后用 `alert('主题已保存！')`，界面零变化。
- 字体走 Google Fonts CDN（Orbitron/Rajdhani），内网/Electron/离线场景品牌感直接断裂。
- `styles/globals.css` 三应用均为 0 字节空文件。

### 2.2 页面系统与导航：死链是结构性问题，不是个别笔误

每个克隆应用的壳层都带着上一应用的完整导航数据，裁剪时只更新了 Sidebar（+CommandPalette 部分条目），**TopBar MOBILE_NAV、BottomNav、page-config、Layout 死分支四处漏网**：

| 死链源 | gateway | digital-human | comic-drama |
|---|---|---|---|
| TopBar MOBILE_NAV | 25+ 条死路由（TopBar.tsx:78-148） | 30 项中仅 4 项存活（TopBar.tsx:78-148） | 24 项中 ≥16 项死链（TopBar.tsx:97-148） |
| BottomNav 主 Tab | 4 个中 3 个死（BottomNav.tsx:57-62） | 同上（BottomNav.tsx:57-62） | 同上（BottomNav.tsx:57-61） |
| CommandPalette | 14 条真实（较好） | 已域化（较好） | 18 项死链（CommandPalette.tsx:63-80） |
| 首页快捷入口 | 无快捷入口 | 无 | **13 个入口全死**（FamilyHome.tsx:67-81） |
| RequirePermission 兜底 | `/`（可接受） | `/music` 不存在（RequirePermission.tsx:20） | `/ai-family` 不存在（RequirePermission.tsx:20） |
| PAGE_REGISTRY | 24 条仅 6 条存在（page-config.ts:74-999） | 与真实路由零对应（999 行死配置） | 同左 |

**根因**：导航数据内嵌在壳层组件里，而不是由各应用注入的单一 NAV 注册表。壳层带着上一个应用的业务整体搬家。

### 2.3 操作逻辑：三套 store、三套反馈、i18n 双轨

- **状态管理**：`store/`（zustand 17-19 slices，主体系）+ `stores/global-store.ts`、`dashboard-stores.ts`（自述 legacy）+ 页面级 useState；gateway 有 4 个零消费者死 slices（metrics/app/log/model）。
- **反馈**：Layout 挂了 sonner `<Toaster>`，但 gateway 正身页自写 `setToast+setTimeout`、ThemeCustomizer 用 `alert()`、PrometheusPage 用 sonner——同一应用三种错误呈现语义。
- **i18n**：自研 `useI18n`（zh-CN/en-US 各 1400+ 行）覆盖壳层，正身页全量硬编码中文（gateway 八页、digital-human 八页、comic 七页 + FamilyHome + AIAssistant）；语言包 90%+ 是克隆源死键；gateway 侧边栏 `nav.mcpMarket` 两语言包均缺失，**直接渲染原始 key**。
- **认证/RBAC**：纯前端 Mock Supabase（localStorage 会话 + Ghost 幽灵登录）；RBAC 空会话 fail-open 为超管。演示可接受，需发布清单强管控。

### 2.4 功能衔接：数据无共享层，闭环各有缺口

- 同一数据端点多页各自轮询：gateway 三页各自 5s 轮询 `fetchGatewaySnapshot`（GatewayOverview.tsx:54-58、TrafficMetrics.tsx:20-25、ModelRegistry.tsx:60-65）；digital-human 八页各自拉 manifest 无缓存；页面间零互跳（批次卡不可点进精评）。
- digital-human 的降级链模式（真连→样例+degraded 徽标→报错）是**家族最佳数据层范式**，但降级徽标覆盖不一（SeedVault/ReviewStudio/DeliverableVault 完全无徽标，违背"绝不伪装在线"承诺）。
- AIAssistant 浮窗是关键词词表 mock（AIAssistant.tsx:83-119），README 宣称的"有脑"目前是词表脑；comic-drama 的浮窗还是家域命令，README 宣称的漫剧命令不存在。

### 2.5 死代码体量（万行级）

- gateway：`src/database/` 9 文件、PageConfigEditor 410 行、StorageSyncStatus 331 行、useInference→web-llm 链路、`lib/ai-family-*` 4 文件；死依赖 `@xterm/*`、react-dnd、react-slick、@mui、@mlc-ai/web-llm 等。
- digital-human：`modules/ops/` 21 文件、`modules/dev/ide/` 27 文件、admin 中 7+ 零引用组件、`src/database/` 9 文件——**60+ 文件万行级**；App.tsx 仍初始化 ai-family 的 FamilyDataAccessor（App.tsx:126-128）但无人消费。
- comic-drama：`ai-family/components` 15 个零引用组件（约 470KB 源码）、`lib/` hotel/cluster 管理器 40KB+ 级；vite 仍在为 mui 预留 vendor 分包（vite.config.ts:83-84）。
- 共同杂项：全局 monkey-patch `console.error` 过滤 Figma 错误（吞错风险，App.tsx:91-107）；`scripts/` 22 个一次性 fix-* 补丁脚本入库；e2e 基线指向已裁剪页面（gateway 宣称 3302 tests passing 可信度存疑）。

---

## 3. 各应用独立问题 TOP

### gateway
- P0-1/2：移动导航大面积死链（见 2.2）。
- P0-3：ThemeCustomizer 假功能。
- P0-4：`nav.mcpMarket` i18n 缺失，侧边栏渲染原始 key。
- P1：总览页主用指针角度写死 `-90` **永远指向 12 点位**，"指针指向当前主用上游"语义不成立（GatewayOverview.tsx:36-42）；TopBar Terminal 按钮依赖永不传入的 prop（死 UI）；SystemSettings 语言选项 `ja` 不存在且设置不联动 i18n。

### digital-human
- P0-1：越权兜底 `FALLBACK_PATH="/music"` → 落 404。
- P0-3：真连位 dev/prod 均未配置 `/api/dh` 端点，永远样例模式；且降级徽标覆盖不一致。
- P1：SVG 硬编码 `width="520"` 小视口横向溢出（ProductionLine.tsx:98）；`stationState` 死三元（:51）；8 正身页零专属测试（702 个通过测试全是宿主遗留件的）；1s 时钟 tick 整树 re-render。
- 亮点：RBAC schema 已正确域化（`dh:seed:writeback` 等高危命令域）；testid 体系完整。

### comic-drama
- P0-1：首页/命令面板/移动导航大面积死链（FamilyHome 13 入口 + 18 项面板项）。
- P1-4：品牌边界违规——README 自定"禁用裸 AI Family"，但 TopBar/AIFamilyPage/FamilyHome/theme-presets/capacitor/electron-builder 六处仍是 "AI Family"。
- P1-6：useClock 泄漏（见 §5.4）。
- P1-7：成员色值冲突（伯乐 `#E8E8E8` vs `#FFD700` 三处不一致）。
- P1-3：README 与代码三条硬漂移（浮窗命令、指针=当值 Agent、E1/E2 降级链均无实现）。

---

## 4. 落地完善优化设计方案

### 阶段一：P0 止血包（每应用一次提交，≈半天）

| # | 动作 | 涉及文件 |
|---|---|---|
| 1 | 重写 MOBILE_NAV / BottomNav 为本应用真实路由（建议直接改为从单一 NAV 注册表读取，见阶段二） | `modules/shared/TopBar.tsx`、`BottomNav.tsx` |
| 2 | 修 `FALLBACK_PATH` 为本应用默认页 | `modules/shared/RequirePermission.tsx:20` |
| 3 | 修 CommandPalette 收录项与真实路由对齐 | `modules/shared/CommandPalette.tsx` |
| 4 | 清理 Layout 的 `/ai-family`（或 `/music`）死分支 | `modules/shared/Layout.tsx:128-130` |
| 5 | 补 `nav.mcpMarket` 词条（gateway） | `i18n/zh-CN.ts`、`en-US.ts` |
| 6 | ThemeCustomizer 二选一：实现 `customTheme` 启动应用器（读 slice → `setProperty` 写 `:root`），或先从路由摘除入口 | `modules/dev/ThemeCustomizer.tsx`、`App.tsx` |
| 7 | 修 useClock 定时器泄漏（四应用同步，见 §5.4 代码） | `hooks/useClock.ts` |

### 阶段二：结构统一包（家族级一次设计、各应用落地）

1. **单一 NAV 注册表**：新建 `config/nav-registry.ts`，按"分组 → 项 → {route, icon, i18nKey, rbac}"声明式描述本应用全部导航；Sidebar/TopBar/BottomNav/CommandPalette 四处全部改为消费注册表。此后"克隆裁剪"只改一个文件，死链问题从根上消失。
2. **导航数据出壳**：壳层组件（Layout/TopBar/BottomNav）回归纯结构渲染，业务语义（通知源、模拟数据、AI 浮窗命令表）由 `config/` 注入——终结"壳层带着上一个应用搬家"。
3. **反馈收敛 sonner**：删除正身页自写 toast 与 `alert()`，统一 `toast()`；删除全局 `console.error` monkey-patch。
4. **数据共享层**：gateway 把 snapshot 收敛进一个 zustand slice（单轮询、多消费）；digital-human 把 manifest-bridge 提炼为家族共享范式（含 degraded 徽标组件 + testid 约定），反哺其余应用；**补齐降级徽标全覆盖**。
5. **i18n 收敛**：正身页文案进语言包（可仅 zh-CN 先行）；清理克隆死键（1400 行 → 实际用量）；语言设置与 I18nContext 联动。
6. **时钟驾驶舱统一化**（见 §5 专项）。

### 阶段三：卫生包（P2，随迭代清理）

- 死代码大扫除：`src/database/`、`modules/ops|dev/ide|business|ai/`、零引用 admin 组件、`lib/ai-family-*|hotel-*|cluster-*`、`stores/dashboard-stores.ts`、`page-config.ts`（或重建为真实注册表）。
- 死依赖清理：`@xterm/*`、react-dnd、react-slick、@mui、@supabase/supabase-js、@mlc-ai/web-llm 等；同步删 vite manualChunks 死分支。
- 字体自托管（public/fonts + @font-face），摆脱 Google Fonts CDN。
- a11y 基线：导航激活项 `aria-current`、可点击卡 `role/tabIndex`、`prefers-reduced-motion` 适配扫描线/光晕动画。
- token 执行层治理：新代码强制走 CSS 变量/`C.` 常量，旧 rgba 字面量按页迁移；删除 0 字节 globals.css 或启用之。
- `scripts/` 一次性补丁脚本归档出 src；e2e 基线按真实路由重写。

---

## 5. 专项：AI-Family 时钟首页复用方案

### 5.1 结论

> **「Agent 协同架构完全可复用 ai-family 首页（时钟效果）组件，仅变更功能定位」——结构上成立（comic-drama 已经整体这样做了：`/studio` 即 AIFamilyPage 原样运行），但工程上不是零成本**。准确表述为：
> **最小集 4~5 个文件即可搬运 + 8 处必改点 + 1 个共享 bug 需先修**。推荐做法不是逐应用复制源码，而是把 AIFamilyPage 提炼为**参数化共享组件**，功能定位通过配置注入。

关键事实（决定复用成本）：

- AIFamilyPage.tsx（732 行）**自包含**：全部子组件（时钟环、StatusBadge、MemberDetailDrawer、MetricCard）都在文件内；无 services/lib/assets 依赖；动画 keyframes 内联 `<style>` 自包含。
- 首页是**纯展示组件，不接 `lib/agent/orchestration/`**（grep 零命中；orchestration 9 个文件目前只有测试引用）——复用不需要搬协同引擎。
- 依赖面极小：`useClockMinutes`、`useI18n`（3 个 key：`aiFamily.online/activeTasks/uptime`）、`useFamilyMemberSlice`（只读 `members`）、lucide-react 图标。
- 三应用脚手架已就位同构的 useClock / useI18n / Layout / RequirePermission，gateway 语言包甚至已含 `aiFamily.*` 段。

### 5.2 复用文件清单（最小集）

```
src/app/modules/agent-clock/            ← 建议新目录名（去 family 语义）
├── AgentClockPage.tsx                  ← AIFamilyPage.tsx 原样（732 行，参数化后）
├── types/agent-member.ts               ← family-member.ts 改名（UnifiedFamilyMember → AgentMember）
├── store/agent-member-slice.ts         ← family-member-slice.ts（DEFAULT_MEMBERS 换成各应用 Agent 表）
└── store/index.ts                      ← barrel
```

i18n：三应用语言包补 `agentClock.{online,activeTasks,uptime}` 三键（或沿用现有 aiFamily 段）。

若连同 FamilyHome 仪表盘子页一起搬：追加 `components/FamilyHome.tsx`、`AIFamilyRouter.tsx`、`shared.ts`、`FadeIn.tsx`（GlassCard 各应用已有）——但注意 FamilyHome 的 13 个 quickEntries 是**硬编码 `/ai-family/*` 路径**，必须随目标应用重写。

### 5.3 八处必改点（"仅变更功能定位"的真实工作量）

| # | 必改点 | 位置（AIFamilyPage.tsx） | 说明 |
|---|---|---|---|
| 1 | 品牌文案 | :265-266（中央 "YYC³ / AI Family"）、:449-458（标题）、:469-475（中英口号） | 改为目标应用名与定位语 |
| 2 | 成员数据 | `DEFAULT_MEMBERS`（slice:32-169） | 换成目标应用 8 个 Agent 语义（名字/角色/颜色/图标/职责/greeting）；**成员数应为 8**（CLOCK_SLOTS 固定 8 槽、按下标配角度），增删需同步改槽位 |
| 3 | 硬编码统计 | :463-465（"7/8"、"142"、"99.97%"） | 接真实数据或改为应用域指标 |
| 4 | 抽屉伪随机指标 | :519-528（id 字符哈希伪随机） | 接各应用真实 metrics |
| 5 | 快捷跳转 | :667、:683（`#/ai-family/chat|activities`） | 改为目标应用子路由 |
| 6 | persist key | slice:258 `'yyc3-family-members'` | 按应用改名（如 `yyc3:gateway:agents`），防多应用同源 localStorage 串数据 |
| 7 | 路由挂载 | 目标应用 `routes.tsx` | 仿 ai-family 写法加两行（index + `:subpage` 可选），外包 `<RequirePermission>` |
| 8 | i18n 三键 | 语言包 | `agentClock.*` 或沿用 aiFamily 段 |

### 5.4 必修的共享 bug：useClock 定时器泄漏

`setTimeout` 回调的返回值会被丢弃，因此内层 `clearInterval` 永远不会执行；外层清理只清了已触发的 timeout。时钟页每次挂载泄漏一个每秒 interval（StrictMode 双挂载 ×2），长驻运维端持续累积、持续触发已卸载组件的 setState。**四应用该文件逐字节相同，修一处可四处同步。**

修复（useClock 与 useClockMinutes 同构）：

```ts
export function useClock(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => setNow(new Date());
    update();
    const initTimer = setTimeout(() => {
      update();
      timer = setInterval(update, 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(initTimer);
      if (timer !== undefined) clearInterval(timer);
    };
  }, []);
  return now;
}
```

### 5.5 推荐落地形态：参数化共享组件（而非复制）

逐应用复制已出现漂移代价（comic-drama 六处 "AI Family" 品牌残留 + 13 死链入口）。建议提炼：

```ts
// 家族共享（各应用同路径同文件，或后续抽 packages/agent-clock）
// src/app/modules/agent-clock/config.ts —— 每应用唯一差异点
export const AGENT_CLOCK_CONFIG = {
  brand: { zh: "YYC³ 网关枢机", en: "YYC3 Gateway", slogan: { zh: "…", en: "…" } },
  agents: [/* 8 个 Agent：id/name/role/color/icon/responsibilities */],
  metricsSource: () => fetchGatewaySnapshot(),  // 驱动 :463 徽标与 :519 抽屉指标
  quickLinks: [{ label: "模型注册表", hash: "#/models" }, /* … */],
  persistKey: "yyc3:gateway:agents",
};
```

`AgentClockPage` 只消费 config 与 `useAgentMembers()`；"仅变更功能定位"就从"改 8 处源码"收敛为"写 1 个配置文件"。

### 5.6 各应用时钟首页的定位映射

| 应用 | 建议形态 |
|---|---|
| yyc3-gateway | 保留现有 12 刻度 × 6 上游位域语义表盘（信息密度更高），但**借 AIFamilyPage 的壳**：三层光晕环、成员头像环（6 上游位替代 8 成员位）、点击上游弹出抽屉（延迟/token/成功率真数据）、修复主用指针角度跟随真实主用上游；中央 Logo 换 "YYC³ 网关" |
| yyc3-digital-human | 产线时钟已自洽（指针=批次行进）；复用 AIFamilyPage 的自适应缩放（`useContainerSize` + RING_RADIUS clamp，替代硬编码 520px）、LED 状态环与抽屉交互；底部补批次卡互跳（批次→精评→Seed） |
| yyc3-comic-drama | **已是 AIFamilyPage**；工作重心不是复用而是"去家族化"：按 §5.3 八处必改点替换为漫剧八 Agent 语义（文案/成员/跳转/persist key/品牌六处），并让 FamilyHome 入口指向 `/studio/*` 或裁撤子页 |
| yyc3-ai-family | 本体；作为共享组件的上游版本源 |

---

## 6. 分阶段执行计划

> **D1 止血包已执行完毕（2026-10-08）**，四应用全量回归全绿：gateway 3373/3373、ai-family 3004/3004、digital-human 392/392、comic-drama 2630/2630（46 个旧断言测试同步更新）。落地内容：① useClock 泄漏修复 ×3 应用 + 泄漏回归测试 ×3；② gateway 契约修正 G-1（canary events → `/registry/v1/events` SSE 短连收集）与 G-2（snapshot → `/v1/router/stats` 真实熔断态/EWMA 映射 + `/v1/models/stats` tokens + qps 差分推导），新契约测试 10/10；③ 三应用移动导航/⌘K/快捷键/FALLBACK_PATH/Layout 死分支全部域化（gateway: `/`，digital-human: `/`，comic-drama: `/studio`），死链 grep 复核清零；④ nav.mcpMarket 等缺失词条补齐（zh/en 双包）；⑤ ThemeCustomizer 主题应用器落地（gateway 试点：customTheme → :root CSS 变量，保存即生效 + sonner 替换 alert）；⑥ comic-drama 品牌残留清理（TopBar/轮盘/PWA/设置页/capacitor/electron-builder 共 6 处 + systemName 默认值）；⑦ 两个"日期炸弹"测试（gateway/digital-human RbacPolicyPage 写死 2026-10-07）改为动态断言。未提交，改动共 54 文件 +838/-904。

| 阶段 | 内容 | 验收标准 |
|---|---|---|
| ~~D1（本周）~~ | ✅ P0 止血包 7 项（§4 阶段一），四应用同步，已执行 | 移动端四个主 Tab 全部可达；⌘K 无死链；越权兜底落本应用首页；useClock 无泄漏（卸载后无残留 interval）|
| D2（1~2 周） | NAV 注册表落地 + ThemeCustomizer 应用器 + sonner 收敛 | 四处导航数据同源；保存主题刷新后生效；全应用单一反馈体系 |
| D3（2~4 周） | AgentClockHome 共享组件提炼 + comic-drama 去家族化 + gateway/digital-human 时钟壳升级 | 新组件仅靠 config 差异化；comic 六处品牌残留清零；两应用时钟页接真数据 |
| D4（持续） | 死代码/死依赖大扫除、字体自托管、a11y 基线、i18n 死键清理、e2e 基线重写 | 构建体积与依赖清单对账归零；语言包无死键；e2e 与真实路由一致 |

---

## 7. 专项：三应用对应后端项目对照（2026-10-08 补充）

> 后端实体已全部定位并深读。三前端对应的后端不在 `YYC3-APPS` 内，而在本机其他仓库：
> gateway → `/Users/yanyu/YYC-Cube/YYC3-0379-World`（独立仓）
> digital-human → `…/YYC3 AI Family-Comic Drama/yyc3-minimax-h3`（聚合仓内四子仓之一）
> comic-drama → `…/YYC3 AI Family-Comic Drama/yyc3-ai-manju-studio`（+ 父仓 scripts 门禁执行器）
> 聚合仓 = GitHub `YYC-Cube/YYC3-AI-Family-Comic-Drama`，按「四仓库一底座」组织：业务主仓 manju-studio + 网关底座仓 yyc3-0379-world + 编排中枢仓 yyc3-ai-agent-archive + 视频能力仓 yyc3-minimax-h3 + NAS 存储底座。

### 7.1 gateway ↔ YYC3-0379-World（FastAPI v2.3.0）：后端真实且生产级，前端只消费了约 1/4

后端是货真价实的生产网关：上游池（EWMA 权重/熔断半开/主动验活/多 Key 轮询）、Canary（Redis hash + 滑窗失败≥5 次自动回退 + shadow 影子采样）、虚拟密钥（内存→Redis→PG 三层校验、预算/TPM 闸门）、A2A/Agent/MCP/RAG/视频任务 90+ 端点全部真实实现。生产拓扑：api.0379.world（ECS Traefik）→ NAS 网关 :8000 → DGX 双机推理池。

**契约核对结论**：`/api/gw/*` 是前端反代前缀（vite/server.mjs 剥前缀转发 :8000），registry/canary/vk/playground/prometheus 五条链路全部真实对齐、闭环成立。三个缺口：

| # | 缺口 | 位置 | 修正 |
|---|---|---|---|
| G-1 | `GET /api/gw/canary/events` 后端不存在 → 灰度事件流永远走样例降级 | 前端 `gateway-api.ts:92-108` | 改订阅后端唯一的 SSE 事件流 `GET /registry/v1/events`（model_registry.py:369，先回放后实时） |
| G-2 | 快照契约错位：前端把 `/v1/models` 当 snapshot 并宣称 X-YYC3-Upstream 头，但该头只在 chat/proxy/video 响应上 | 前端 `gateway-api.ts:13,71-76` | 改用真实快照端点 `GET /v1/router/stats`（上游池熔断态/EWMA 延迟/错误率/负载，字段远比前端内置样例丰富） |
| G-3 | CORS 未配 `expose_headers`，跨域直连时浏览器读不到 X-YYC3-* 契约头 | 后端 `main.py:221-227` | 反代模式不受影响；若做"内网直连"模式需后端补配置 |

**注意：存在两个已分叉的 0379-World 仓库**。A（`/Users/yanyu/YYC-Cube/YYC3-0379-World`，origin `YYC3-0379-World`，2026-10-06）是功能超集且更新；B（聚合仓内 `yyc3-0379-world`，origin `YYC3-Comic-0379-world`，2026-10-05）做了 main.py 巨石拆分但**缺失整个 Registry/Canary 子系统**。前端必须对接 A；B 的拆分成果值得回移 A。

**前端可立即新增消费的后端能力 TOP5**：① `/v1/router/stats` + `/v1/models/errors` —— 总览/流量页全真实化；② `/v1/admin/upstreams` CRUD + probe —— 新"上游池管理页"（双写 env 热重载）；③ `/registry/v1/events` SSE —— 真·实时事件流；④ `/v1/admin/usage/summary` + pricing —— 计费/成本看板；⑤ `/registry/v1/aliases` + `drain` —— 别名秒切/排空操作面（补齐热切换另一半）。另：后端 `core/agents/` 有 AI Family 8 Agent 编排 + ReAct-C 九步闭环（Python 版），是网关之上的第一大租户，经 `/v1/agent/*`、`/v1/a2a/*` 暴露——前端 AIAssistant 浮窗的"词表脑"可升级为真连。

### 7.2 digital-human ↔ yyc3-minimax-h3：产线真实、数据真实，缺的只是"一个 100 行适配层"

产线是已跑通的 CLI 批处理系统（MiniMax-H3 NF4 量化，M4 Max 实测 ≥3.3 it/s）：五步闭环 `生成→SyncNet 评分→人工精评→报告分析→Seed 回写`（pipeline_auto.py:16-30）+ NAS 归档 + 夜间窗口，真实产物 `output_batchg4t2/manifest.json`（含 seed/status/lipsync.score_norm/human 评分/耗时/显存/prompt 全文）。

**关键澄清**：前端"八站点"是虚构视图，后端真实为五步+归档；前端 `/api/dh/manifest` 后端确实不存在，但**数据源 100% 存在**——manifest.json（原始）、`pnpm dashboard:export` 一键聚合 batches.json、Next.js console（:3100，已有 run/score/SSE 三 API）、FastAPI Agent 网关（:8300，healthz/agents/tasks）。

**最小对接路径（零后端改动）**：在 yyc3-digital-human 自己的服务端补 `/api/dh/manifest` 路由，`fs` 直读环境变量 `DH_REPO_ROOT` 下的 `output_batch*/manifest.json`，按 `packages/manifest-schema/`（zod 契约现成）映射字段；`station` 由 record 状态派生（无 lipsync→generate；有 lipsync 无 human→review；有 human→analyze）。唯一真缺口是 `/api/dh/engine` 的实时 vram/queueDepth（后端无探针，短期继续降级样例，中期经网关 healthz + psutil 补真）。**注意坑**：console 精评回写只写 report md 不回写 manifest、限两位数字批次号（代号批次 g4t2 会被 400 拒）、分制 1~10 与前端五档需映射；SyncNet 权重未下载，当前评分全部来自启发式降级后端，前端展示需标注 backend 来源。

### 7.3 comic-drama ↔ yyc3-ai-manju-studio + 父仓 scripts：后端"半空脚手架 + 两个真实引擎"，真实闭环在父仓

manju-studio backend 的 API 层（main.py、9 个路由文件、Celery、docker-compose）**全部 0 字节占位**；唯一真实实现是两个规则引擎：`script_engine/`（小说→分集→元素提取→钩子检测→分镜草稿，纯 stdlib 可跑）与 `consistency_engine/`（人脸编码/风格保持/锚点守卫，阈值 0.85 三态 accept/redraw/escalate）。六阶段与 G0~G5 门禁在后端零建模——语义定义在父仓 docs（YYC3-60 手册），真实生产执行器是父仓 `scripts/` 约 50 个 run_*（ComfyUI+SDXL/InstantID/LoRA 图像、成片合成、五维质检、G5 门禁），git log 显示已有真实成片产出。推理与 "MiniMax" 无关（那只是视频能力仓代号）。

**最小对接路径**：给 manju-studio backend 写 main.py + 3 个薄路由封装 script_engine（前端契约 `frontend/src/api/*.ts` 与引擎输出严格同构、client.ts 已带 mock 降级，**前端零改动**）；门禁看板升级数据源为父仓 G1~G5 验收记录 + run_g5_gate.py 输出。图像/视频/成片段属"需新造"，近期不现实。

** Agent 协同的后端对应物（回答复用问题的补充）**：同一套"工具网关+分级鉴权+全审计"设计语言有三个实现位——前端 `lib/agent/orchestration/`（TS，未接线）、0379-world `core/agents/`（Python ReAct-C，生产）、`yyc3-ai-agent-archive`（TS 参考实现，README 自裁定"不在生产链"）。八 Agent 权威定义在父仓 `docs/YYC3-71-8Agent职责映射表`：元启·天枢=总指挥、智云·守护=安全官、格物·宗师=质量官、创想·灵韵=创意官、言启·千行=导航员、语枢·万物=数据中台、预见·先知=预言家、**知遇·伯乐=运营推荐**——⚠️ 前端样例名"千里·伯乐"与远端正名"知遇·伯乐"不一致，去家族化时应一并修正。两个前端互补不重复：manju-frontend（Next.js :20300）= 生产操作台（编辑器/工作台/时间线）；yyc3-comic-drama = 控制面驾驶舱（看板/门户），后者更新（10-07 vs 10-05）。

### 7.4 后端事实对优化设计计划的修正

原 §4/§6 计划的 D3"时钟驾驶舱接真数据"现在有了明确落点，按投入产出重排：

| 应用 | 后端就绪度 | D3 落点修正 |
|---|---|---|
| gateway | ★★★★★ 后端超集就绪，前端欠账 | 优先修 G-1/G-2 契约错位；总览时钟环直接吃 `/v1/router/stats` 真数据（熔断态/EWMA 延迟全有），上游位点击抽屉接真实指标；后续可加"上游池管理页" |
| digital-human | ★★★★☆ 数据就绪，缺适配层 | 写 `/api/dh/manifest` 读盘适配路由（~100 行），批次/评分/Seed 三页即刻真实化；station 派生映射表进适配层 |
| comic-drama | ★★☆☆☆ 引擎就绪，API 未通电 | 短期维持样例+诚实徽标；中期给 manju-studio backend 补 FastAPI 壳封装 script_engine；门禁看板先接父仓验收记录静态化；伯乐正名 |

---

## 附：审查证据索引

- gateway：`src/app/routes.tsx`、`modules/shared/{Layout,Sidebar,TopBar,BottomNav,CommandPalette}.tsx`、`modules/gateway/GatewayOverview.tsx`、`modules/dev/ThemeCustomizer.tsx:147-159`、`lib/rbac/engine.ts:48-50`
- digital-human：`modules/shared/RequirePermission.tsx:20`、`modules/digitalhuman/ProductionLine.tsx:51,98,127`、`lib/manifest-bridge.ts:16`、`vite.config.ts:44-55`、`deploy/server.mjs`
- comic-drama：`modules/ai-family/components/{FamilyHome.tsx:67-81,AIFamilyRouter.tsx:18-32}`、`modules/shared/{TopBar.tsx:97-148,BottomNav.tsx:57-61}`、`theme/theme-presets.ts:331`、`capacitor.config.json`
- ai-family（复用基准）：`modules/ai-family/AIFamilyPage.tsx`（自包含，:479-488 内联 keyframes）、`store/family-member-slice.ts:32-169,258`、`hooks/useClock.ts:14-44`、`i18n/zh-CN.ts:1344-1350`
