# YYC3 三新应用全维度深度审核报告

| 项 | 值 |
|---|---|
| trace_id | YYC3-TRIAPP-AUDIT-20261007-001 |
| 审核对象 | `YYC3/apps/yyc3-gateway`（3227/3627）· `yyc3-digital-human`（3228/3628）· `yyc3-comic-drama`（3229/3629） |
| 审核维度 | 全局功能组件 / 视觉风格 / 操作逻辑 / 宿主遗产 / 风险缺陷 / 测试映射（六维） |
| 审核方法 | 三路只读深审代理（每结论带 文件:行号）+ 主会话逐条复核载荷性结论 + 实测链（全量回归 / tsc / build / 十端口 / Playwright 登录截图取证 14 页） |
| 审核日期 | 2026-10-07（下午，与并行覆盖率会话同窗口） |
| 结论 | **正身层（核心页/降级链/RBAC 路由门卫/测试）质量成立；但发现 1 项家族级 P1（登录凭据文案失实）+ 三应用共性的母体涟漪缺陷群（移动端导航死链 / RBAC 兜底死路由 / persist 键未隔离 / e2e 全失效），建议按 §六 修复批执行** |

---

## 一、实测基线（全部本机复跑）

### 1.1 回归 / 类型 / 构建 / 端口

| 应用 | 全量测试 | tsc --noEmit | vite build | 生产端口 | 页面标题 |
|---|---|---|---|---|---|
| gateway | **3365/0**（184 文件，22.9s） | 源码 0 错；24 错全部位于并行会话在途测试文件 ai-family-telemetry.test.ts | ✅ 496ms | 3627=200 | YYC³ Gateway · 0379-World 控制台 |
| digital-human | **392/0**（22 文件） | 源码 0 错；8 错全部位于在途 dh-core.test.tsx | ✅（chunk 警告） | 3628=200 | YYC³ Digital Human · MiniMax-H3 工作台 |
| comic-drama | **2625/0**（147 文件） | **0 错** | ✅ 444ms | 3629=200 | YYC³ Comic Drama · 言启象限漫剧工场 |

> 测试数对比红线（25,242 时代 gateway 3333/DH 331/CD 2624）：三应用合计 **6382/0**，并行会话仍在增测中（gateway +32/DH +61 为其本轮贡献）。launchd 十端口 3620-3629 全 200。

### 1.2 视觉取证（Playwright 登录→14 页截图）

- 以 `admin@cloudpivot.local` + **admin2026** 登录三应用全部成功，截取三时钟核心页 + models/canary/keys/traffic、batches/scores/engine、studio/gates/northstar/pipeline 共 14 页（存 `/tmp/yyc3-triapp-shots/v2-*.png`）。
- 三时钟页渲染确认：gateway 上游池时钟（12 刻度×6 上游位+TTFT 指针）、DH 产线时钟（八站点+批次指针+降级黄徽标）、CD 八 Agent 轮盘（中央时钟+指针+G0-G5 闸门卡）。侧栏项与路由表逐一对上，无截断/重叠/异常空白。

### 1.3 ★ 家族级 P1：登录 Demo 凭据文案失实（实测复现）

- **实测**：用三应用登录页自示的 `Demo 账号: admin@cloudpivot.local / admin123` 登录，**三应用全部报「邮箱或密码不正确」**。
- **根因**：真实密码 = 构建期 `.env` 的 `VITE_MOCK_ADMIN_PASSWORD=admin2026`（已烘焙进三应用 dist），而 Login 页 Demo 提示硬编码 `admin123`（Login.tsx:295）。monitor 母体 `.env` 同为 admin2026 —— **此缺陷自母体继承，七应用时代即存在，疑似家族级**（终审只验了 200+标题，未验凭据文案一致性）。
- **影响**：任何按页面指引登录的用户（含验收、演示、截图脚本）必失败；Ghost Mode 仍可进（掩盖了问题）。
- **修复（二选一，建议前者，家族统一决策）**：① Login 文案改 `admin2026`（七应用+三新应用统一批改）；② `.env` 改回 `admin123` 重建。

---

## 二、gateway（模型网关控制台）深度分析

**规模**：301 源文件 / 197 测试文件；15 路由全 RequirePermission。

### 2.1 全局功能组件
- **AI 浮窗「Gateway 枢机」**：五 Tab + 10 命令 + 5 预设全网关域话术；**唯一完成 config 抽离的三新应用**（ai-assistant-config.ts）；连接测试引擎双通道接线（runFullSystemDiagnostic + testAIConnection）；testid 全。缺陷：Chat Tab 纯 Mock 未接 provider-slice 真模型。
- **RBAC 15 路由 × 16 命令 × 8 角色**，路由门卫全覆盖；persist `yyc3:gateway:rbac`；/rbac 导入（校验→diff 预览→确认）/导出/重置齐备。
- **provider 4 预设**（含 YYC³ Gateway 0379-World）+ 声明式目录 builtin-providers.json 24 家×5 协议。
- **i18n** zh/en 1131 键完全对称；**但 `nav.mcpMarket` 缺键（Sidebar:63 使用，双语包均无）→ 侧栏 /mcp 项显示原始键名**（已复核属实）；一致性测试只查对称不查"已用键已定义"。
- **RAG**：KnowledgeBase 用 IndexedDB `yyc3-gateway-rag`。

### 2.2 视觉风格
- 520×520 SVG 时钟：双圈表盘 + 12 刻度（每 3 加粗）+ 6 上游位（primary/standby/embed/rerank/shadow/governance 各 60°）+ 主用指针（testid gw-clock-hand）+ 中央 QPS/时钟/主用名心跳圈；5s 轮询 + 1s 时钟。
- 令牌与母体 monitor 完全同步（theme.css：#060e1f 底/#00d4ff 主/#00ff88 成功/#ff3366 危险 + chart-1..5）；徽标统一药丸体系（rgba 底+色字）；核心页全部手写 SVG/CSS（recharts 仅 admin 域）；Orbitron 品牌字。

### 2.3 操作逻辑
- **降级链五通道全覆盖**（gateway-api/registry-api/canary-api/playground-chat/keys-usage）：真连 4-20s 超时→样例快照 degraded:true→各页黄徽标；playground 真连捕获 `X-YYC3-Upstream` 契约头。
- **危险操作防护最佳实践在三新应用中**：注销两步确认条、灰度 confirmAct+预检禁用提交、Keys 明文一次性展示（绿框+复制+我已保存）。
- **缺陷**：①降级态写操作（纳管/启停/注销/灰度）返回 `ok:true` 并改模块级样例对象——刷新即失+跨页污染（registry-api.ts:183-216）；②Keys toggle/remove 不查 res.ok 静默失败；③budget/TPM 表单负数可提交；④EmbeddingLab/Playground 调网关不带鉴权头（真连必 401——0379 Key 就位时将暴露）；⑤按钮级 RBAC 未实施（高危命令仅提示文案，无 canRunCommand 拦截）；⑥window.confirm（Keys 删除/RBAC 重置）与页内确认条风格割裂。

### 2.4 宿主遗产（monitor 克隆）
- **P1：移动端导航死链**——TopBar MOBILE_NAV 约 25 条 monitor 死路由 + BottomNav 同病，真实渲染、点击全落 404（桌面 Sidebar/CommandPalette 已正确网关化，对比鲜明）。
- RBAC 导出文件名 `yyc3-monitor-rbac-policy.json`；rbac 三件+RequirePermission 头注释"YYC³ Monitor"、`@tags:[monitor]`×8；`.env.example:1` 标题仍是"CloudPivot · 监控中心"；schema 头注释 14×14 与实际 15×16 不符。
- 死代码：UnifiedModelSelector(14KB)/PageConfigEditor/QuickActionGrid + 4 个音乐 lib（MusicEventBus 等，仅 mcp-server 一处引用）；e2e 5 spec 全指 monitor 死路由；coverage/lcov-report 与 src/shared/ipc-types.js 编译产物入库。

### 2.5 测试映射（强项）
核心组件直测全覆盖：Overview/Traffic/Registry(7例)/Canary(6例)/Playground(4例)/EmbeddingLab+KnowledgeBase(6例)/McpMarket(5例) + 数据层降级链专测。**盲区**：KeysPanel 创建/删除/明文主链（仅用量抽屉 3 例）。

---

## 三、digital-human（数字人产线控制台）深度分析

**规模**：358 源文件 / 29 测试文件（vitest 22 + e2e 5）；13 路由全门卫。

### 3.1 全局功能组件
- **AI 浮窗「DH 工友」**：五 Tab + 10 命令（批次/口型/Seed/排期/根因/提示词/显存/导出/精评/巡检）+ 5 预设全产线域；CommandCategory 键复用 music 域键（playlist→产线等六类标签映射）零类型扰动；**config 未抽离（内联 1227 行）**；tooltip 标注 ⌘J 但快捷键不存在（标签失实）。
- **RBAC 13 路由 × 14 命令**，persist `yyc3:digital-human:rbac`；**P1：FALLBACK_PATH="/music" 死路由**——越权用户被弹到 404。
- provider 4 预设 ✓；**i18n 1279 键 zh=en 完全对称**（三新应用唯一给出精确键数对称证明的）。
- **持久化键混乱最重**：已产线化键 17 个，但残留 music 键（d-music-works）、family 系 12 个、未命名空间通用键 20+（`yyc3-provider-slice` 等，见 §五-4）。

### 3.2 视觉风格
- 产线时钟：520×520 SVG、八站点 45° 环布（generate/lipsync/review/analyze/seed/archive/export/engine）+ 批次指针（testid dh-clock-hand）+ 中央产线心跳（进度 N/M + 实时时钟）+ 站点红绿灰状态机 + 顶部三徽标（批次/口型均分/M4 MPS）+ **降级黄徽标**；8s 轮询。
- 与 music 母体完全同源 palette（#00d4ff/#00ff88/#ff3366/#aa55ff/#060e1f + 同款四段渐变背景/网格/光晕/扫描线）；七产线页统一 `p-6 + rgba(6,14,31,.6) 卡 + 站点主题色描边 + 演进位注记` 骨架。
- 注意：八站点与"五步闭环"文案并存（archive/export/engine 为闭环外扩展位，首页只解释五步）。

### 3.3 操作逻辑
- **manifest-bridge 三级降级**：fetch 4s→非 ok→空数组 ⇒ SAMPLE_MANIFEST(12 批次) degraded:true，字段缺省回填完整。
- **P1：真连链路三处全断**——`/api/dh/manifest|engine` 在 vite.config（仅代理 ollama）、deploy/nginx.conf、deploy/server.mjs 均无实现 ⇒ 开发与生产 100% 样例模式，"真连位"只是占位；且 8s 轮询无退避持续打超时请求。
- 交互贫瘠：批次纯只读无详情穿透；复核五档 S/A-D 选择后**无提交/确认/持久化**（"回写状态机随 E2 接通"）；提示词工坊是唯一真实写操作（增删+localStorage，无删除确认）；评分/Seed/引擎/成片全只读。
- 三态：八页均无 loading（null→"—"），错误被 bridge 吞掉无 error UI，空态仅 3 处。
- **P1：部署服务器倒挂**——server.mjs 对外服务整套 Subsonic 音乐 API（/rest/*，宿主遗产回移件），却不提供本应用真正需要的 /api/dh 反代。

### 3.4 宿主遗产（music 克隆）——三应用中最重
- **移动端系统性死链（P1）**：BottomNav 4 主 Tab 仅 1 可达、"更多"34 项仅 4 可达；CommandPalette 缺 /rbac 且 ⌘⇧M 无绑定；5 个全局快捷键指向已删路由。
- 不可达死簇约 160+ 文件：modules/dev(46)/ops(19)/ai-family(22 半活：App.tsx 空转初始化 family 数据层)/business+ai+components+database(71)。
- 品牌残留：RBAC 导出名 `yyc3-music-rbac-policy.json` + toast、rbac 五文件头注释"YYC³ Music"、schema 注释"10 路由×12 命令"与实际 13×14 不符、page-config 残留 ai-family-music 死配置。

### 3.5 测试映射（最弱项）
- **核心产线域零覆盖**：8 个 digitalhuman 页 + manifest-bridge + provider-slice 全部无直测；22 个 vitest 文件里 4 个"dh-*"冠名测试实际测的是 ai-family 内容（EmotionRipple/family 切片）；80.37% 覆盖率分母不含 digitalhuman——**口径失真**。
- coverage.include 引用 6 个不存在的 music lib 文件；e2e 5 spec 全部断言母体页面（跑必红）。

---

## 四、comic-drama（漫剧编排旗舰）深度分析

**规模**：302 源文件 / 160 测试文件（vitest 147 收录）；8 业务路由全门卫；AIFamilyRouter lazyMap = home + 7 comic 正身页（裁母体 17 子页键）。

### 4.1 全局功能组件
- **P1：AI 浮窗整体未漫剧化**（已复核属实）——欢迎语"YYC³ **AI Family** 家庭智能助理"、面板标题"家庭智能助理"、10 命令/5 预设全家庭域（家人状态/家庭日程/通话转接），且测试仍断言旧文案 ⇒ **与 SPLIT-REPORT 验收声明冲突，同时违反"新应用禁用裸 AI Family 品牌铁律"**；另有"千航/千行"笔误；config 未抽离。
- **RBAC 14 路由**（/studio 全量入 grants）+ persist `yyc3:comic-drama:rbac`；**P1 双连**：①FALLBACK_PATH="/ai-family" 死路由（越权→404）；②`/studio/home` 未注册进 14 路由 + 引擎无前缀匹配 ⇒ **普通角色整体不可达该页**，可达时其 13 个快捷入口又全是 /ai-family/* 死链。
- provider 4 预设 ✓（model_providers 键已命名空间化，但 zustand persist 名仍 yyc3-provider-slice）；i18n 双语齐备（含裸"AI Family"值仅死导航消费）。

### 4.2 视觉风格
- **轮盘与母体逐字节相同**（diff 为空）：八 Agent 位 06:00-16:30 每 45° + 成员环绝对定位 + 60 刻度时钟 SVG + 三针（秒针 #FF006E）+ 全息连线 + 中央 YYC³/**AI Family** 副标 + 自适应缩放。
- **发现两处视觉叙事与实现不符**：①"六阶段外环"不存在——G0-G5 只在 GateBoard 页内，轮盘无外环（README 叙事超前于实现）；②轮盘用分钟级时钟驱动秒针 ⇒ 秒针每分钟只跳一格；③三统计徽标 7/8、142、99.97% 为硬编码。
- 七正身页统一"深色卡+霓虹描边+样例模式徽章"最小骨架，testid 齐全（cd-*-page）；pipeline-data 口径与远端一致（G5 未过=5/6 绿灯、北极星 90 天 3 集/≤¥2/一致性 83≥80/可行性 88.4）。

### 4.3 操作逻辑
- AIFamilyRouter：lazyMap 缓存 + ErrorBoundary + 非法 subpage **静默回落 home**（无提示）；resolveSubpage 内两条 /ai-family/ 正则为母体遗产；`console.info` 逐渲染调试日志留生产。
- 轮盘交互：点击 Agent 位→详情抽屉（人格/职责/Mock 指标+对话/任务分配钮）——**两个快捷钮 hash 指向 /ai-family/* 死链**；发言每 10s 轮换。
- 人格正名：运行面干净（知遇·伯乐 三处新名）✓；旧名"千里"仅存于不可达的致敬铭文（AIFamilyDesignDoc.tsx:820 顶针文体残影）。
- **CommandPalette 19 条 /ai-family/* 死链、无任何 /studio/* 与 /rbac 入口**（测试仍断言死键）；BottomNav 移动端无任何漫剧入口（P1）。
- CD_AGENTS 与 family-member-slice 双 SSOT（id 体系/role 文案两套，未联动）。

### 4.4 宿主遗产（ai-family 克隆）
- 删 12 音乐/语音组件 ✓；**但 15+ family 组件（FamilyChat/Phone/Share/Learn/Growth/Cluster/Hotel/DesignDoc 等）+ 三大引擎（memory/voice/automation）成为"纯死代码基座"**——仅测试可达，SPLIT-REPORT 称"E2-E4 基座"现状无接线。
- 品牌：TopBar 品牌名 `AI Family`、PWA 弹窗"安装 AI Family"、轮盘副标、.env VITE_APP_TITLE=母体名（**用户可见**）；nginx root 指向不存在路径 `/Users/yanyu/Cloudpivotintellimatrix/dist`；package.json 引用 3 个不存在的 scripts ⇒ **precommit 必失败**；public 根残留母体 mp3+18 张截图；DesignDoc 悬空音频引用（404）。
- 测试：studio 七页直测 **0**、轮盘直测 **0**；152 文件中大量母体遗产测试（FamilyChat 记忆/Hotel 场景）测的是不可达代码；覆盖率 include 不含 modules/（页面层零度量）；README 徽章 2907/164 已过期（实测 147 文件）。

---

## 五、横向对比与家族级问题

### 5.1 三时钟页对比

| 维度 | gateway 上游池时钟 | DH 产线时钟 | CD Agent 轮盘 |
|---|---|---|---|
| 结构 | 12 刻度×6 上游位+TTFT 指针 | 八站点 45°+批次指针 | 母体逐字节承袭+三针时钟 |
| 数据驱动 | 5s 真轮询（降级样例） | 8s 真轮询（真连断→恒样例） | 纯静态+10s 发言轮换 |
| 降级可见 | 黄徽标 ✓ | 黄徽标 ✓ | 样例徽章（七正身页） |
| 实现血缘 | monitor 令牌同源重绘 | music palette 同源语义置换 | ai-family 原样承袭 |

### 5.2 家族级共性缺陷（三应用同病，应家族批修）

| # | 问题 | 波及 |
|---|---|---|
| 1 | **登录 Demo 文案 admin123 ≠ 实际 admin2026**（§1.3，母体继承，疑似十应用） | 全部 |
| 2 | **移动端导航系统性死链**（TopBar MOBILE_NAV ~25 条 / BottomNav / CommandPalette 未随克隆域化） | 全部（gateway 桌面 Palette 已修；DH 缺 /rbac；CD 全死） |
| 3 | **RBAC 越权兜底死路由**（DH→/music、CD→/ai-family；gateway→/ 安全） | 2/3 |
| 4 | **zustand persist 键未命名空间化 ~20 键/应用**（yyc3-provider-slice/yyc3-family-*/yyc3_nodes 等共键——同源部署十应用互串状态） | 全部 |
| 5 | **e2e 套件全部失效**（15 spec 指母体死路由，跑必红=形同虚设） | 全部 |
| 6 | ghost/空会话 fail-open→super-admin（家族约定，控制台类应用建议收紧） | 全部 |
| 7 | RBAC 导出文件名/头注释母体残留（yyc3-monitor/music-rbac-policy.json、"YYC³ Monitor/Music"、路由数注释过期） | 全部 |
| 8 | src 混入编译产物 ipc-types.js(+map)、零字节 globals.css、覆盖率口径不含 modules（页面层盲区） | 全部 |

### 5.3 一致性亮点
- provider 四预设（含 YYC³ Gateway 0379-World）三应用同步 ✓；RBAC 门卫+Sidebar 过滤+/rbac 导入导出页三应用同构 ✓；徽标药丸体系/GlassCard/暗色赛博底三应用统一 ✓；i18n 双语对称 ✓；testid 纪律良好 ✓。

---

## 六、建议（按优先序）

### P1 修复批（半天-1 天，全部有明确修法）
1. **登录凭据文案**：家族统一决策（建议 Login Demo 文案→admin2026，十应用批改+测试断言联动；或 .env 回退 admin2026→admin123 重建）。
2. **DH/CD RequirePermission 兜底**：FALLBACK_PATH 改各自首页（DH "/"、CD "/studio"）；CD /studio/home 注册进 RBAC 14 路由（或引擎增加 /studio 前缀匹配——建议后者家族统一，一并惠及未来子页）。
3. **CD AI 浮窗漫剧化**：标题/欢迎语/10 命令/5 预置换漫剧域（参照 DH 产线化范式），同步抽离 ai-assistant-config.ts（三应用拉齐 gateway），改测试断言（当前断言的是旧家庭文案）。
4. **gateway nav.mcpMarket 补键**（zh/en 各一）+ 顺手补 common.enabled/disabled、settings.exported/imported。
5. **DH manifest 真连接线**：vite.config 与 deploy/server.mjs 增加 `/api/dh/*` → DH_MANIFEST_URL 反代（server.mjs 顺带评估裁撤 Subsonic 层）；轮询加退避。
6. **移动端导航三应用批修**：BottomNav/TopBar MOBILE_NAV 按各自路由表重写（每应用 4-6 项即可）；CD CommandPalette 换 /studio/* 入口。
7. **CD FamilyHome 13 入口 + 轮盘两快捷钮死链**：改 /studio/* 或移除。

### P2 批（1-2 天）
8. persist 键命名空间化：三应用 ~20 键/应用统一 `yyc3:<app>:*`（同源 lib md5 一致可直接家族分发）。
9. gateway 按钮级 RBAC：Registry/Canary/Keys 高危按钮接 canRunCommand 禁用态；降级态写操作改 `ok:false` 或 UI 明确"演示态变更，刷新即失"；Keys toggle/remove 查 res.ok；budget/TPM 非负校验。
10. e2e 重写：每应用 1-2 个真实路由冒烟 spec（登录→时钟页→一个子页）替换 15 个母体 spec。
11. 品牌收尾：RBAC 导出名/头注释、.env.example 标题、CD TopBar/PWA/轮盘 AI Family 副标、CD precommit 假脚本、nginx root 路径。
12. 三态补齐：DH 八页加 loading/空态；gateway Overview/Traffic 区分"—"与降级。

### P3 批（择机）
13. 死代码决策：DH 160+ 死簇裁剪（保留 ai-family 数据层则需给说法）；CD 15+ family 组件+三引擎去留（若为 E2-E4 基座则在 README 明示"测试保活基座"）；gateway 4 音乐 lib 裁撤。
14. 卫生：console.info 逐渲染日志、useClock 计时器泄漏+秒针分钟跳、CD 硬编码徽标、零字节/空目录/编译产物清理、覆盖率 include 修正（DH 引用不存在文件、三应用补 modules/）。
15. DH 复核页提交闭环（五档→写回 slice）；CD 六阶段外环若保留叙事则实现于轮盘（或改 README 叙事）。

### 演进衔接（与活清单合流）
- 0379-World API Key 就位 → gateway 五通道真连翻转 + 补鉴权头（§2.3-④将当场暴露）+ KeysPanel 真实链路测试；DH manifest 桥真连；CD 编排 SSE（E2）。
- 三新应用覆盖率锁门槛（活清单既有项）需先修 §六-14 的 include 口径，否则数字失真。

---

## 七、结论

三新应用在"正身层"——核心时钟页、API 降级链、RBAC 路由门卫、provider 四预设、i18n 对称、直测覆盖（gateway 尤佳）——完成了高质量的域化置换，视觉上延续了家族暗色赛博体系且各有辨识度（青蓝网关/青绿产线/霓虹轮盘）。**但"克隆涟漪"在低频触点全面漏网**：移动端导航、命令面板、门卫兜底、AI 浮窗（CD）、登录凭据文案，构成当前用户可感知的主要缺陷面；其中登录 admin123/admin2026 失实与移动端死链建议立即修复。测试"全绿"与 e2e"全红"并存的状态提示：**绿色基数度量的是可达正身+母体遗产单元，用户旅程（登录→导航→核心页）尚无自动化防护**——P1-7 与 P2-10 落地后此风险闭环。

> 附：三份代理原始深审报告（每条结论带 文件:行号）已随本报告归档于同目录 `YYC3-三新应用深审-原始报告-{gateway,digital-human,comic-drama}.md`；截图证据 14 张存 `/tmp/yyc3-triapp-shots/`（如需长期保留请迁入 docs）。
