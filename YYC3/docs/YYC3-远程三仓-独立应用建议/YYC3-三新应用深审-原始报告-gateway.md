# yyc3-gateway 全维度静态审计报告（原始代理报告归档）

> 归档说明：本文件为 2026-10-07 三新应用深度审核（trace YYC3-TRIAPP-AUDIT-20261007-001）的只读审计代理原始输出，主报告见同目录《YYC3-三新应用全维度深度审核报告.md》。载荷性结论已由主会话抽验（FALLBACK_PATH、nav.mcpMarket 缺键等均复核属实）。

**审计对象**：`YYC3/apps/yyc3-gateway`（只读，未做任何修改、未跑测试/构建）
**技术栈确认**：React 19 + Vite 8 + Tailwind 4 + Zustand + createHashRouter（`src/app/routes.tsx:14`）；package.json name=yyc3-gateway v1.0.0。

## 一、全局功能组件

### 1.1 AI 浮窗（modules/shared/AIAssistant.tsx，60KB）
- 五 Tab ✅ chat/overview/commands/prompts/settings（AIAssistant.tsx:133、:516-521）
- 命令 10 条 4 类（ai-assistant-config.ts:39-50）；预设 5 条（:52-58）
- testid 全：float-btn(:428)/maximize(:492)/close(:503)/send(:607)/cmd-cat-*( :625)/model-btn-*( :991)
- 连接测试引擎双通道接线（:341-367 诊断 / :369-398 单模型）
- 品牌「Gateway 枢机」✅（ai-assistant-config.ts:32-37）；config 抽离 ✅（三新应用唯一）
- 缺陷：Chat 纯 Mock（:83-119,246-249）；文件头模板占位（:1-10）

### 1.2 RBAC
- **15 路由 × 16 命令 × 8 角色**（schema.ts:92-127、:81-90）；routes.tsx 15 条全包裹 ✅
- /rbac 页：摘要/导入（校验→diff→确认）/导出/重置（RbacPolicyPage.tsx:131-257）
- persist `yyc3:gateway:rbac`（rbac-slice.ts:153-156）
- 风险：头注释"monitor 14×14"过期（schema.ts:3,17）；ghost/空会话 fail-open→super-admin（engine.ts:44-50）；导出名 `yyc3-monitor-rbac-policy.json`（RbacPolicyPage.tsx:35）

### 1.3 provider-slice
- 4 预设含 YYC³ Gateway 0379-World（provider-slice.ts:34-72）；persist 名 `yyc3-provider-slice`（:485）
- 声明式目录 builtin-providers.json 24 家×5 协议

### 1.4 i18n
- zh/en 各 1131 叶子键 32 域全对称；**缺键：nav.mcpMarket（Sidebar:63 用，双语无）、common.enabled/disabled（StorageSyncStatus:314,320）、settings.exported/imported（SystemSettings:474,492）**
- nav 域 79 键约 6 成为 monitor 残留；一致性测试不查"已用键已定义"（i18n-consistency.test.ts:43-83）

### 1.5 持久化键
- yyc3:gateway:* 15 键集中登记（yyc3-storage.ts:428-480）+ rbac/gateway_config + IndexedDB yyc3-gateway-rag（KnowledgeBase:75）

## 二、视觉风格
- 时钟：520×520（GatewayOverview.tsx:99）；双圈 r240/196；12 刻度每 3 加粗（:103-113）；6 上游位 primary(-90°)/standby(-30°)/embed(30°)/rerank(90°)/shadow(150°)/governance(210°)（:35-42,:127-145）；主用指针 testid gw-clock-hand（:116-124）；中央 r62 心跳 QPS+时钟+主用名（:148-157）；5s 轮询+1s 时钟（:52-66）
- 令牌：#00ff88/#ffdd00/#ff3366 + #00d4ff + #aa55ff，卡面 rgba(6,14,31,.6)，与 theme.css:23-52 同步（--background:#060e1f 等）
- 各页骨架：ModelRegistry 6 列 Grid+版本抽屉+心跳徽标（:172-176,:31-36,:266-282）；CanaryBoard 双卡+链式徽标+双色流量条+事件时间线（:119-254）；Playground 气泡流+真连/样例元信息（:107-131）；KeysPanel 8 列表+明文一次性卡+纯 CSS 7 日条形图（:293-337,:219-238,:366-377）
- 徽标统一药丸；核心页手写 SVG/CSS 无 recharts；Orbitron 品牌（Sidebar:173）

## 三、操作逻辑
- 降级链五通道：gateway-api 真连 4s→SAMPLE_SNAPSHOT（:66-89）；registry-api 变更降级改模块级样例返 ok:true（:183-216）；canary-api 404 并入降级（:118-122）+预检（:131-150）；playground-chat 20s+X-YYC3-Upstream 捕获（:44-84）；keys-usage 样例（:184-186）；各页黄徽标全覆盖
- 危险防护：注销两步确认（ModelRegistry:209,218-225）；灰度 confirmAct+预检禁用（CanaryBoard:216-233,:193-195）；明文一次性（KeysPanel:219-238）；不一致：window.confirm（KeysPanel:160、RbacPolicyPage:107）
- 缺陷：budget/TPM 负数可提交（KeysPanel:118-131）；Keys toggle/remove 不查 res.ok（:147-166）；KnowledgeBase/MCP 失败静默（KnowledgeBase:31、McpMarket:69-71）；EmbeddingLab/Playground 无鉴权头（EmbeddingLab:33-40、Playground:59）；sk-admin 直连浏览器暴露面（gateway-admin.ts:17-24）
- 三态：Keys 最佳；Registry 无 loading；Overview/Traffic "—"与降级混淆

## 四、宿主遗产
- **P1 移动导航死链**：TopBar MOBILE_NAV ~25 条 monitor 死路由（TopBar:78-148,:588）+ BottomNav（:58-127，Layout:141 渲染）；CommandPalette 桌面已网关化 15 条全有效 ✅
- modules/monitor：PrometheusPage 可达；UnifiedModelSelector 死代码；modules/admin：PageConfigEditor/StorageSyncStatus/QuickActionGrid 死代码
- 品牌计数：subsonic/dmusic/沫言/CP-IM=0；cloudpivot 79 处 11 文件（mock 邮箱+useLocalFileSystem 41 处假路径）；YYC³ Monitor/yyc3-monitor 15 处；@tags:[monitor]×8；.env.example:1 仍是"监控中心"
- 工程残留：src/shared/ipc-types.js(+map) 编译产物；coverage/lcov-report 入库；e2e 5 spec 全指 monitor；Layout:128 /ai-family 特判；4 个音乐 lib 残留（EmotionMusicBridge/MusicEventBus/SmartPlaylistGenerator/MultimodalEmotionEngine）

## 五、风险与缺陷
- TODO 0 / console.log(src) 0 / 零字节 0 / any 15 处（QueryCache/UnifiedModelManager 热点）/ CanaryBoard:53 `state.config!` 低危
- **按钮级 RBAC 缺失**（仅提示文案，ModelRegistry:122、CanaryBoard:102）；**降级写操作假成功+SAMPLE_REGISTRY 模块级可变**；**ghost fail-open**

## 六、测试映射（197 文件）
- 直测：gateway-pages（Overview/Traffic/Registry）、ModelRegistry.manage(7)/canary-board(6)/playground(4)/gateway-e1b-pages(6)/mcp-market(5)/keys-usage(3，仅用量抽屉)+数据层五通道专测
- 盲区：KeysPanel 创建/删除/明文主链；AIAssistant overview Tab；e2e 全失效

## TOP 问题清单
- **P1**：①移动导航 ~25 死链（TopBar:78-148/BottomNav:58-127）②按钮级 RBAC 未实施+ghost fail-open ③nav.mcpMarket 缺键 ④降级写操作假成功+样例对象可变污染（registry-api:183-216、canary-api:154-173）
- **P2**：⑤Keys 静默失败+window.confirm 不一致 ⑥budget/TPM 无校验+网关调用无鉴权头 ⑦Overview/Traffic 无独立 loading/error ⑧e2e 失效 ⑨品牌残留群（79 cloudpivot/15 monitor/导出名/.env.example）
- **P3**：⑩死代码（UnifiedModelSelector/PageConfigEditor/StorageSyncStatus/QuickActionGrid/4 音乐 lib/i18n 六成 nav 键）⑪仓库卫生 ⑫Chat Mock/测试名"4 Tab"漏断言/gw.* 域不存在

**总评**：正身层（10 页+五通道降级+RBAC 门卫+直测）扎实；债务集中在移动导航未随克隆改造、命令级权限与表单校验最后一公里、品牌/死代码收尾三块。
