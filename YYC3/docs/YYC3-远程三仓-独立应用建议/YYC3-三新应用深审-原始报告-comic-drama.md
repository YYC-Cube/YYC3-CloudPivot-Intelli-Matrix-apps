# yyc3-comic-drama 全维度静态审计报告（原始代理报告归档）

> 归档说明：本文件为 2026-10-07 三新应用深度审核（trace YYC3-TRIAPP-AUDIT-20261007-001）的只读审计代理原始输出，主报告见同目录《YYC3-三新应用全维度深度审核报告.md》。载荷性结论已由主会话抽验（浮窗家庭域文案、FALLBACK_PATH=/ai-family、RequirePermission 按 pathname 精确匹配等复核属实）。

**审计对象**：`YYC3/apps/yyc3-comic-drama`（只读）；**参照母体**：yyc3-ai-family（差异比对）
**规模**：src TS/TSX 463 文件，非测试 303；测试 152（vitest 147 + e2e 5）。

## 一、全局功能组件

### 1.1 AI 浮窗
- **无 ai-assistant-config.ts**：命令/预设内联（AIAssistant.tsx:104-123）；五 Tab（:551-557）
- **P1 未漫剧化**：10 命令全家庭域（家人状态/唤起家人/家庭日程/通话转接，:105-115）；5 预设家庭域（:118-122）；**「千航」笔误**（:111 vs family-member-slice.ts:34 千行）
- **品牌残留**：欢迎语「YYC³ AI Family 家庭智能助理」（:236）、标题「家庭智能助理」（:510）、tooltip「家庭助理 (⌘J)」（:486）
- Chat 纯 Mock（:126-154,284）；testid 齐（:466,530,541,645,663,1029）
- **测试断言旧文案**（AIAssistant.test.tsx:100,155）——与 SPLIT-REPORT 声明矛盾

### 1.2 RBAC
- **14 路由全 app:"comic-drama"**（schema.ts:92-107）；/studio 全量入 grants（:129-159）；persist `yyc3:comic-drama:rbac`（rbac-slice.ts:153，全应用唯一命名空间 persist 键）
- routes 8 条全包裹 ✅；**P1：FALLBACK_PATH="/ai-family" 死路由**（RequirePermission.tsx:20，与母体逐字节同）
- 引擎无路由前缀通配（engine.ts:26-34）⇒ /studio/home 不被 /studio grant 覆盖；ghost/空会话 fail-open（:44-50）
- 命令注册表未域化（family:read/music:manage 等 13 键，schema.ts:109-123）；头注释"ai-family 24 路由"过期（:78）

### 1.3 provider-slice
- 4 预设含 YYC³ Gateway ✅（provider-slice.ts:36-77）；model_providers/configured_models 键已命名空间（:83-84）；**zustand persist 名仍 yyc3-provider-slice**（:485）；presetModels 7 个不含 Gateway（:434-483）

### 1.4 i18n 与持久化
- 双语齐备（catComicDrama+cd* 8 键 zh:76-84/en:78-86）；zh 1409 行/en 1389 行+一致性测试
- 裸「AI Family」i18n 值仅被死导航消费（zh:75,111,1354,1371）
- **未命名空间 persist 键约 20 个与母体共键**（family-member-slice.ts:258、family-chat-slice.ts:70、ui-prefs-slice.ts:101、settings-ssot-slice.ts:424、provider-slice.ts:485、global-store.ts:115 等）；无 yyc3:ai-family:* 旧键（SPLIT-REPORT 属实项）

## 二、视觉风格
- **轮盘与母体逐字节相同**（AIFamilyPage.tsx diff 空）：八 Agent 位 06:00-16:30 每 45°（:35-44）；成员环绝对定位+头像/发光/LED/脉冲（:312-389）；60 刻度时钟 SVG+三针（秒针 #FF006E，:179-224）+全息连线（:229-247）；**中央副标 AI Family**（:265-266）；自适应（:121-129）；令牌 rgba(10,15,40)→#020510+#00F0FF/#FF006E/#BF00FF；**硬编码徽标 7/8、142、99.97%**（:462-466）
- 七正身页：pipeline 六卡三态+样例徽章（cd-pipeline-page/cd-stage-*）/gates G0-G5 六卡+5/6 绿灯率（cd-gates-page/cd-gate-rate）/storyboard 6 镜号墙/consistency 83%≥80%/cost ¥1.60≤2+80% 黄线/northstar 4 指标卡（cd-ns-*）/deliverables 空态——统一深色卡+霓虹描边+样例徽章最小骨架
- 「原样承袭」差异度：AIFamilyPage/FamilyHome/RequirePermission 与母体 diff 空；AIFamilyRouter 唯一结构改动（裁 17 子页键——用户口径 16 实为 17；+7 comic 键）；**Layout /ai-family 内边距豁免失效**（Layout.tsx:128，轮盘桌面被套 p-4）

## 三、操作逻辑
- Router：lazyMap+VALID_KEYS+缓存+ErrorBoundary（AIFamilyRouter.tsx:18-34,115-122,141-147）；解析 route param→hash 正则→pathname→**兜底 home 静默回落**（:99-112）；两条 /ai-family/ 正则母体遗产；**console.info 逐渲染调试日志**（:131-137）
- pipeline-data：CD_AGENTS 八位（zhiyu=知遇·伯乐 ✓，:16）时刻与 CLOCK_SLOTS 一致；CD_GATES G0-G4 pass/G5 false=5/6（:28-35）；CD_NORTHSTAR 90 天/3 集/≤2 元/≥80%（现 83）/可行性 88.4 与远端一致（:38-47）；**双 SSOT**：CD_AGENTS id（yanqi/yushu）≠ family-member-slice id（navigator/thinker），role 文案两套
- 轮盘：点击 Agent→抽屉（Mock 指标+对话/任务分配钮）；**两快捷钮 hash 指向 /ai-family/* 死链**（:667,683）；发言 10s 轮换（:104-109）；**六阶段外环不存在**（仅 GateBoard 页内有，「红弧不可跳段」为文案，SixStagePipeline:37）
- 人格正名：运行面干净 ✓（pipeline-data:16/family-member-slice:85/AIAssistant:130,134 均新名）；「千里」仅存不可达铭文（AIFamilyDesignDoc.tsx:820 顶针文体残影）

## 四、宿主遗产（ai-family 克隆）
- 删 12 音乐/语音组件 ✓；**15+ 组件纯死代码**（FamilyChat/Phone/Share/Learn/Growth/Cluster/Hotel/DesignDoc/CenterPage/DataHub/Entertainment/ActivityCenter/VoiceEngineStatusCard/QuickActionGrid——仅测试可达）；**三大引擎（memory/voice/automation）纯死代码基座**（GateBoard:39 仅注释提及）；modules/ai-family/routes.tsx 无消费者
- 音乐资产：public 根残留沫言 mp3+同名 md×2+母体截图 18 张；DesignDoc:709 悬空 /Music-Mp3/ 引用 404（组件不可达运行面无感）
- **CommandPalette 19 条 /ai-family/* 死链、无 /studio/* 与 /rbac**（:61-88；测试仍断言死键 :83-96）；**BottomNav 移动端无任何漫剧入口**（主 Tab 3/4 死+抽屉 ~30 项全死，:57-143）；Sidebar 14 项 1:1 干净 ✅（含反向断言测试）
- 品牌：**TopBar 品牌名 AI Family**（TopBar.tsx:272）、PWA「安装 AI Family」（PWAInstallPrompt.tsx:38）、轮盘副标/左上标（AIFamilyPage:266,453）、.env/.env.example VITE_APP_TITLE=YYC³ AI Family；cloudpivot：App.tsx:145,161 回落邮箱+user-mgmt-slice:17-25 **8 条 @cloudpivot.ai 用户可见**+nginx root `/Users/yanyu/Cloudpivotintellimatrix/dist` 不存在（deploy/nginx.conf:15）
- **SPLIT-REPORT「CP-IM=0；用户面 AI Family=0」两声明与实测不符**

## 五、风险与缺陷
- **/studio/home 普通角色不可达三连**：未注册 RBAC+引擎无前缀匹配+死兜底
- useClock 计时器泄漏（setTimeout 回调 return 的清理被丢弃，:20-25,36-41 两处）+**秒针用分钟级时钟驱动每分钟跳一格**（AIFamilyPage:89 vs :116）
- **package.json:37-40 引用 3 个不存在 scripts ⇒ precommit 必失败**；.env 提交 Mock 口令
- e2e：/ide×7、/audit×1 目标不存在跑必红；覆盖率 include 不含 modules/（vitest.config.ts:26-31，阈值 72/71/60/71 只量工具层）；README 徽章 2907/164 过期（实测 152 文件/约 2587 块）
- ipc-types.js(+map) 编译产物；空目录 database/__tests__、__tests__/integration；零字节 globals.css；console.* 76 处（AIFamilyRouter:131 逐渲染日志应除）

## 六、测试映射（152 文件）
- **studio 七页直测 0、轮盘直测 0**；间接覆盖仅 Sidebar 结构断言+rbac-engine 14 路由数+/studio 授权对（rbac-engine.test:36-37,102-154）+rbac-slice 开关
- 母体遗产测试仍在跑（FamilyChat 记忆/自动化、Hotel、CommandPalette 死键、BottomNav、e2e）——绿色≠用户旅程可用

## TOP 问题清单
- **P1**：①RBAC 兜底死路由 ②/studio/home 13 入口死链+未注册 RBAC ③浮窗整体未漫剧化+测试断言旧文案 ④BottomNav 移动端无漫剧入口 ⑤CommandPalette 19 死链无 /studio
- **P2**：⑥裸 AI Family 用户可见（TopBar/PWA/轮盘/.env）⑦cloudpivot 残留（@cloudpivot.ai 可见+nginx 死路径）⑧20 persist 键未隔离 ⑨precommit 假脚本 ⑩e2e 失效+覆盖盲区 ⑪死代码体量 ⑫Router 静默回落+生产调试日志
- **P3**：⑬千里铭文残影 ⑭useClock 泄漏+秒针跳格 ⑮命令注册未域化+头注释过期 ⑯Layout p-4 ⑰双 SSOT ⑱零字节/空目录/悬空音频/母体 mp3 ⑲测试口径漂移

**总评**：骨架置换完成度高且有测试锁定；但门卫兜底、FamilyHome 入口群、AI 浮窗、移动导航、命令面板五个高频触点的母体涟漪未完成，构成主要用户可感知缺陷面。
