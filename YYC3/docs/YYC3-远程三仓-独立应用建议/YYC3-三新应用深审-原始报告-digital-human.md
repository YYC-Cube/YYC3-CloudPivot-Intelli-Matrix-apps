# yyc3-digital-human 全维度静态审计报告（原始代理报告归档）

> 归档说明：本文件为 2026-10-07 三新应用深度审核（trace YYC3-TRIAPP-AUDIT-20261007-001）的只读审计代理原始输出，主报告见同目录《YYC3-三新应用全维度深度审核报告.md》。载荷性结论已由主会话抽验（/api/dh 三处无代理、FALLBACK_PATH=/music 等复核属实）。

**审计对象**：`YYC3/apps/yyc3-digital-human`（只读，未做任何修改、未跑构建/测试）
**规模**：src 非测试 TS/TSX 359 文件约 93,787 行；测试 22 vitest + 5 e2e。

## 一、全局功能组件

### 1.1 AI 浮窗（AIAssistant.tsx，1227 行）
- 五 Tab（:172）；10 命令产线域（:104-115）；5 预设（:117-123）；品牌「DH 工友」✅（:489,513）
- testid：float-btn(469)/maximize(533)/close(544)/send(648)/cmd-cat-*(666)/model-btn-*(1032)
- **config 未抽离**（全仓无 ai-assistant-config*）；CommandCategory 复用 music 键 playlist/discovery/lyrics/mood/voice/data 经 cmdCategories 表映射产线标签（:105-114,:440-448）
- Mock 词表产线化齐全（:126-158）；**tooltip 标注 ⌘J 但快捷键不存在**（:489 vs useKeyboardShortcuts.ts:80-126）

### 1.2 RBAC
- **13 路由 × 14 命令 × 8 角色**（schema.ts:92-123，头注释"music 10×12"过期 :17,78）
- routes.tsx 13 条全包裹 ✅；**P1：FALLBACK_PATH="/music" 死路由**（RequirePermission.tsx:20 vs routes.tsx:140 `*`→NotFound）
- /rbac 页导入/导出/重置 ✅（RbacPolicyPage.tsx:66-111）；**导出文件名 `yyc3-music-rbac-policy.json`**（:35,99）
- persist `yyc3:digital-human:rbac` ✅（rbac-slice.ts:153）；ghost/空会话 fail-open（engine.ts:26-50）；rbac 五文件头注释仍是 YYC³ Music

### 1.3 provider-slice
- 4 预设含 YYC³ Gateway ✅（provider-slice.ts:36-77）；**persist 名 `yyc3-provider-slice` 未带命名空间**（:485）
- Ollama 拉取失败静默降级 6 条 Mock 模型无 UI 标识（:373-391）

### 1.4 i18n
- **zh 1279 键 = en 1279 键双向差集空** ✅；dh* 8 键两语言齐（zh:117-125/en:119-127）；残留 music/aiFamilyMusic 等死键约百余（hotel/comm-station/ide 域）

### 1.5 持久化键
- 已产线化 17 键（yyc3-storage.ts:428-480）；残留：d-music-works（:469）、yyc3-family-* 12 个（family-chat-slice.ts:70 等）、yyc3-provider-slice/yyc3-global-store/yyc3-ui-prefs/yyc3_nodes 等 20+ 未命名空间键（:504-516）、非 yyc3 前缀裸键 5 个（:445-459）

## 二、视觉风格
- **产线时钟**：520×520（ProductionLine.tsx:98）；外环 r240+内环 r196（:99-100）；12 刻度每 3 加粗；**批次指针 testid dh-clock-hand**（:113-120）；**八站点**每 45°（generate/lipsync/review/analyze/seed/archive/export/engine，:25-34,:123-139）每站主圆 r34+状态点+站名+在站批数；**中央产线心跳**进度 N/M+实时时钟+当前批次（:142-151）；站点红绿灰状态机（:47-52）；顶部三徽标+降级黄徽标（:76-93）；8s 轮询+1s 时钟（:58-65）
- 配色：#00d4ff/#aa55ff/#ffdd00/#00ff88/#ff6600（:36-45）+失败 #ff3366+底 rgba(6,14,31,.6~.9)——与 music 母体 config/colors.ts:15-33 完全同源；Layout 同款渐变+网格+光晕+扫描线（:74-96）
- 注意：STATION_SEQUENCE 8 站 vs「五步闭环」文案（:181）并存，首页只解释五步
- 七产线页统一骨架（p-6 max-w + rgba(6,14,31,.6) 卡 + 站点主题色描边 + 演进位灰字）：批次 3 列卡墙（BatchExplorer:23-41）/口型大数字卡（LipSyncBoard:32-48）/复核黄描边+五档选组（ReviewStudio:30-58）/Seed Top5 行列表（SeedVault:22-38）/提示词增删+localStorage（PromptWorkshop:42-77）/引擎紫卡+显存条>80% 变黄（EngineHealth:32-48）/成片空态（DeliverableVault:27-36）

## 三、操作逻辑
- **manifest-bridge**：DH_MANIFEST_URL="/api/dh/manifest"（:16）；三级降级 fetch 4s→非 ok→空 ⇒ SAMPLE_MANIFEST 12 批次 degraded:true（:106-129）；引擎健康同理 SAMPLE_ENGINE（:142-163）；字段缺省回填（:118-126）；各页黄徽标 ✅
- **P1 真连链路三处全断**：vite.config.ts:44-52 仅代理 ollama；deploy/nginx.conf 无 dh location；deploy/server.mjs:150/210-323 无 dh 路由 ⇒ 开发与生产 100% 样例模式
- 交互：批次纯只读无穿透（BatchExplorer:31-39）；评分只读无标注表单（RBAC 有 dh:score:annotate 命令 UI 未实现）；**复核五档选择后无提交/确认/持久化**（ReviewStudio:44-56）；提示词是唯一真实写操作（无删除确认）
- 三态：八页均无 loading（null→"—"）；错误被 bridge 吞（:127-129）；空态仅 3 处
- 轮询无退避：8s 间隔持续打 4s 超时请求

## 四、宿主遗产（music 克隆）——三应用中最重
- 音乐组件已清空（仅字符串残留：GitService:166/329/442、i18n 死键）；d-music-works 键残留；page-config.ts:384-413 ai-family-music 死配置
- **P1 部署倒挂**：deploy/subsonic-library.mjs（230 行 ID3/目录/三级分组）+ server.mjs:41,210-323 对外服务整套 /rest/* Subsonic 音乐 API——却不提供本应用需要的 /api/dh 反代
- 不可达死簇约 160+ 文件：modules/dev(46)/ops(19)/ai-family(22 半活：App.tsx:36-38,126-128 空转初始化 family 数据层+Layout:128 特判)/business+ai+components+database(71)
- **P1 移动端死链**：BottomNav 4 主 Tab 仅 1 可达、「更多」34 项仅 4 可达（BottomNav:57-143）；CommandPalette 缺 /rbac+⌘⇧M 无绑定+图标回落（:61-76,:44-49,:215）；5 个全局快捷键指向已删路由（useKeyboardShortcuts:100-122）
- Sidebar 13 项=路由表 1:1 ✅（getActiveCategoryId 兜底返回 "music" 无害残留）

## 五、风险与缺陷
- P1：①RBAC 兜底 /music→404 ②/api/dh 三处无代理 ③移动导航死链群 ④测试基建失真 ⑤Subsonic API 对外服务
- P2：⑥20+ persist 键未命名空间 ⑦music 导出名/头注释 ⑧ghost fail-open ⑨160+ 死簇+空转初始化 ⑩schema 注释脱节+Palette 缺项
- P3：⑪⌘J/⌘⇧M 标签失实 ⑫Mock 模型静默注入+API Key 明文 localStorage（useSettingsStore:189,210-215）⑬console.* 129 处+App.tsx:94-107 全局覆写 console.error+globals.css 零字节+any 15 处 ⑭轮询无退避 ⑮TODO 实为 0（6 命中为占位符）
- **P1 测试基建**：vitest coverage.include 引用 6 个不存在的 music lib 且不含 modules/digitalhuman（vitest.config.ts:33-42）——80.37% 覆盖率分母不含产线域，口径完全失真

## 六、测试映射（27 文件）
- vitest 22：共享组件（AIAssistant 37/CommandPalette 12/Sidebar 18/RbacPolicyPage 6）+RBAC（engine 25/slice 14）+宿主底座切片+lib 底座+**dh-* 冠名 4 文件实为 ai-family 内容**（dh-core.test.tsx:53-255 全 family describe）
- e2e 5：全部断言母体页面（dashboard/navigation 等），跑必红
- **核心产线页直测 0**：8 页+manifest-bridge+provider-slice 无任何直测；digitalhuman files covered=0
- 薄弱三区：①digitalhuman 全域 ②admin 页组（无 testid）③e2e 全套失效

**总评**：产线域正身（8 页+三级降级+Sidebar/RBAC 链+浮窗产线化+i18n 对称+shell 标识）完成置换质量尚可；克隆留下的导航/快捷键/e2e/部署层四处母体残骸已成实际功能破损，真连位未接、核心域零测试是两条主线。
