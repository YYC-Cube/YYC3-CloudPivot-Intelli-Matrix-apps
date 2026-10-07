---
@file: E2-Gateway-Canary切换台-实施方案.md
@description: yyc3-gateway E2 演进项落地方案与记录 —— Canary/Shadow 切换台（状态卡/步进切换/摘除/事件时间线，三级降级）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [gateway], [E2], [canary], [灰度]
@trace_id: YYC3-GW-E2-CANARY-20261007-001
---

# yyc3-gateway · E2 Canary 切换台 · 落地方案与记录

> **衔接链**：gateway 闭环规划 §九 演进序 E2 + 活清单 P3 次项。
> **真源对齐（实勘）**：0379-World `model_registry.py` —— GET/PUT/DELETE `/registry/v1/canary/{alias}`；
> CanarySetRequest { baseline, canary, weight 0-100, shadow? }；weight 0=暂停仅 shadow 采样；
> 步进建议 5→10→30→50→100（03 §5）；自动回退 2min 失败≥5（远端闭环，前端呈现）。

## 一、实况勘察（2026-10-07）

| 项 | 实况 | 判定 |
|----|------|------|
| CanaryBoard.tsx | 72 行只读事件时间线（v1 明示"切换留 E2"）| 升级为切换台 |
| gateway-api.ts | fetchCanaryEvents（GET /canary/events + 样例降级）已有 | 保留复用 |
| RBAC | `/canary` 路由 + `canary:read`(low)/`canary:switch`(high 仅 super-admin) 已注册 | 零 schema 改动 |
| 远端语义 | PUT 幂等覆盖；DELETE 全量回 baseline；canary 须 ready | 预检+确认落地 |

## 二、落地记录 ✅（2026-10-07）

| 项 | 结果 |
|----|------|
| 数据层 | ✅ `lib/canary-api.ts`：CanaryConfig（含 autoRollbacks/updatedAt）/ CANARY_STAGES 5→10→30→50→100 + nextStageWeight / precheckCanary 四规则（必填·异名·0-100·ready 清单）/ getCanary·setCanary·deleteCanary 三通道三级降级（MutationResult.live 明示真源/样例）/ 样例本地可变副本 + resetSampleCanary |
| 切换台 | ✅ CanaryBoard v2（72→230 行）：状态卡（baseline→weight%→canary 链 + shadow 行 + 自动回退计数 + 双色流量条）/ 切换台（三字段表单 + 预检警条 + 五档步进快选）/ 提交切换·一键步进（nextStage）·摘除灰度三动作全带**高危二次确认** / 事件时间线 v1 保留 |
| 测试 | ✅ 14/14（canary-api 8：步进序列/预检四规则/normalize 秒转毫秒/PUT 四字段载荷/预检拦截零请求/降级本地生效与 weight 归零；canary-board 6：状态卡链/徽标+RBAC/表单切换确认/步进 10→30/摘除确认/时间线）|
| 坑 | ① 同测试文件 vi.mock 模块后，数据层用例不可共用该文件（mock 覆盖导入）——拆 canary-api.test.ts；② stubGlobal 返回值非 spy，断言用全局 `fetch` 本体 |

## 三、验证

全量回归/构建/dev 见附录 E-8 回填；Key 就位后同代码直连真源（degraded 翻转）。

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>


---

## 附：Playground chat 通道落地记录 ✅（2026-10-07 同日续）

> 活清单 P3 三项 · 实况：Playground.tsx 为 18 行占位（自注"P4 正身建设中"）；provider 第四预设（YYC³ Gateway / api.0379.world）已 H0 分发；deploy `/api/gw` 反代透传 POST。

| 项 | 结果 |
|----|------|
| 数据层 | ✅ `lib/playground-chat.ts`：callChat（POST `/api/gw/chat/completions`，OpenAI 兼容载荷 stream:false，Bearer 可选，20s 超时）+ **X-YYC3-Upstream 契约头捕获** + sampleEcho 样例回声降级（live:false + error 保留）|
| 正身页 | ✅ Playground v2（18→160 行）：模型选择（deepseek-v4-flash + 已配置模型联动 provider-slice）/ 消息流（真连●绿 live+latency+上游徽标 / 样例◐黄降级徽标）/ 清空 / Enter 发送 / 语义缓存标注位（Portkey 对齐占位）|
| 测试 | ✅ 7/7（数据层 3：样例回声三要素/真连载荷+契约头+鉴权头/降级保留 error；页面 4：种子语+工具栏/发送链路+徽标/清空回种子/空输入禁用）|
| 坑（新入典）| ① vi.mock 拆文件坑复现（同 E2，已按典直拆）；② jsdom 无 `scrollTo` 实现——组件须 `typeof === "function"` 守卫；③ 文本断言遇"徽标+回复"双命中——**等待一律用唯一 testid**（playground-degraded）|
| 验证 | gateway 全量 **3333/0**（+7）· tsc 0 · build 460ms · dev 3227=200；Key 就位后同代码直连（live 翻转+上游徽标亮起）|


---

## 附二：EmbeddingLab / KnowledgeBase / KeysPanel usage 三件落地 ✅（2026-10-07 同日三续）

| 项 | 结果 |
|----|------|
| rag 底座回移 | ✅ ai-assistant `lib/rag` 七件（chunker/embedder/embedding-provider/rag-engine/url-guard/vector-store/index，644 行）Read+Write 回移，IndexedDB 命名空间化 `yyc3-gateway-rag` |
| EmbeddingLab v2 | ✅ 双通道：网关 `POST /api/gw/embeddings`（1024 维真连/X-YYC3-Upstream 通道/样例降级徽标）+ 本地 256 维即时对照（RAG 兜底同引擎）|
| KnowledgeBase v2 | ✅ 入库（chunk→embed→向量库+toast+清单刷新）/ 检索增强（top-4 命中分值+文档名+systemContext 字符数预算）/ 文档删除；真实 API 对齐（IngestResult.chunkCount/providerId、SearchHit.chunk.docName、RagContext.systemContext）|
| KeysPanel usage | ✅ 单 Key 用量抽屉：GET `/v1/admin/virtual-keys/{id}/usage`（真连 today_tokens/today_calls/last_7d 字段映射；失败样例降级徽标）；今日 tokens+调用双卡 + 近 7 日 tokens 条形图（title 含调用次数）；再点收起 |
| 测试 | ✅ 9 项新增全绿（gateway-e1b-pages 6：双通道/降级 1024/本地 256/入库链/检索链/删除链；keys-usage 3：样例降级+条形/真连字段/收起）+ 回移回归 7/7 |
| 坑（新入典）| 回移第三方模块先核**真实导出面**（IngestResult 无 chunks/vectors、SearchHit 无 docName 顶层、RagContext 是 systemContext 非 context）——三处字段漂移由 tsc 一轮抓出 |
| 验证 | gateway 全量 **3342/0**（+9）· tsc 0 · build 486ms · dev 3227=200 |


---

## 附三：E4 MCP 工具市场落地 ✅（2026-10-07 收官）—— gateway 演进全序列完成

| 项 | 结果 |
|----|------|
| 底座 | ✅ MCP 十件齐：assistant 版核心 5 件（已有）+ dev 版工具层 6 件回移（client/registry/transport/url-guard/types/builtin-servers，builtin 端口类型就地内联）；tsc 0 零外依赖 |
| 市场页 | ✅ `McpMarketPage.tsx`：内置两件挂载注册（filesystem 演示文件库 + terminal 白名单执行器，Inline 传输零网络）/ 远端接入（HTTP 传输 + **url-guard 抛错语义 try/catch 守卫**：仅公网 http/https，localhost/私网/环回拒绝）/ 工具列表（server:tool + 描述）/ 一键调用演示（demo 参数）/ 审计环 100 条 |
| 接线 | ✅ 路由 `/mcp`（RequirePermission）+ Sidebar（Blocks 图标）+ RBAC 三处同改（路由 15 条 + `mcp:invoke` mid 命令 + developer 角色授权），数量断言同步（engine 15/16 + PolicyPage 摘要 15/16） |
| 测试 | ✅ 5/5（内置注册+工具非空 / 调用演示+审计记录 / url-guard localhost 拦截 / 非 http 拒绝 / 远端不可达不加目录）|
| 坑（新入典）| ① `assertPublicHttpUrl` 是**抛错语义非布尔**——守卫必须 try/catch；② RBAC 数量断言有两处文件（engine 测试 + PolicyPage 摘要测试），漏一则全量红 |
| 验证 | gateway 全量 **3347/0**（183 文件，+5）· tsc 0 · build 425ms · dev 3227=200 |

**gateway 演进 E1→E2→Playground→EmbeddingLab/KnowledgeBase/Keys usage→E4 全序列完成，累计 +51 测试（3291→3347）。**
