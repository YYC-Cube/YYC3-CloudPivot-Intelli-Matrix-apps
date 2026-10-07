---
@file: YYC3-gateway-五高五标五化五维闭环规划.md
@description: yyc3-gateway（YYC³ Gateway · 0379-World 控制台）五高五标五化五维闭环规划 —— 时钟布局核心页 + 开源大数据对标 + 前端闭环功能逻辑
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: planned
@tags: [gateway, 0379-World, 五高五标五化五维, 闭环规划, LLM网关]
@trace_id: YYC3-GW-PLAN-20261007-001
---

# yyc3-gateway · 五高五标五化五维闭环规划

> **YYC³ Gateway · 0379-World 控制台** —— 让每一路模型调用可见、可管、可回退。
> 承接《YYC3-远程三仓-独立应用构建建议文档》第 4.1 节，本文档为该应用的实施级闭环规划。
> 声明：YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标。

---

## 目录

- [一、分离要求承接与应用身份](#一分离要求承接与应用身份)
- [二、核心页面设计（时钟布局 · 上游池时钟）](#二核心页面设计时钟布局--上游池时钟)
- [三、大数据开源对标（核心技术 + 前端闭环）](#三大数据开源对标核心技术--前端闭环)
- [四、五高架构规划](#四五高架构规划)
- [五、五标体系规划](#五五标体系规划)
- [六、五化转型规划](#六五化转型规划)
- [七、五维评估体系](#七五维评估体系)
- [八、前端闭环功能逻辑](#八前端闭环功能逻辑)
- [九、实施阶段与验收闭环](#九实施阶段与验收闭环)

---

## 一、分离要求承接与应用身份

| 项 | 值 | 依据（分离要求） |
|----|----|----|
| 目录名 / 包名 | `yyc3-gateway` | 完全源码复用、独立运营 |
| 品牌名 | YYC³ Gateway · 0379-World 控制台 | YanYuCloud 品牌统一令 |
| appId | `com.yyc3.app.gateway` | com.yyc3.app.* 家族规范 |
| 端口 | dev 3227 / 生产 3627 | 3220-3226 已占，顺延 |
| 存储命名空间 | `yyc3:gateway:*` | yyc3:<app>:* 隔离规范 |
| 克隆源 | `yyc3-monitor`（观测同构，prometheus-adapter 现成） | 骨架克隆映射表 |
| 回移件 | admin ConfigGitCard（配置审计）、ai-assistant lib/rag（知识库页兜底） | 最小回移范式 |
| 三大能力 | 登录品牌化 / 浮窗 10 命令+5 预设 / 系统管理 9 分区+RBAC | 总纲第五章适配提示词 |
| 隔离验收 | 基线引用 grep=0 · CP-IM 残留 grep=0 · 标准件 6/6 | 十项量化验收 |

对接真源：**YYC3-0379-World**（v2.3.0 生产级）——OpenAI 兼容统一 API（chat `deepseek-v4-flash` TP=2 双 GB10 / embeddings 1024 维 / rerank，响应头 `X-YYC3-Upstream` 契约）、Model Registry（心跳 Token 防伪造）、Canary/Shadow 半自动热切换（2min 失败≥5 自动回退）、P0 观测三件套（backend_requests / TTFT / rollback）、日志外送 fluent-bit→Loki、`health-full.sh` 17 项自检。生产链路：ECS Traefik v3 边缘 → NAS 网关 :8000 → DGX 双机推理池；8 Agent+治理中枢容器化运行于 N2（:25600-07 / :25700）。

**总纲锚点与复用铁律（本节为总纲《YYC3-应用拆分-提示词核心闭环》的执行承诺）**：

- **完全源码复用**：本应用所有沿用代码均复用七应用既有源码（AIAssistant.tsx / Login.tsx / supabaseClient.ts / lib/rbac / i18n / deploy 全套），**禁止重写**；差异只在裁剪、品牌化与新增正身页。
- **AI 浮窗=有脑必备**（总纲 §2.3 合格线第 3 条，缺即验收不通过）：按 §5.2 八要素适配提示词逐项落实，见本文 §4.5。
- 合格线八条（§2.3：自足/有门/有脑/有治/有证/有档/有牌/有约）全量适用；七阶段流程对齐 §7.1；量化验收对齐 §7.2；SPLIT-REPORT 按 §7.3 模板归档至 `验收报告/YYC3-验收报告-gateway.md`；标准件按第九章检查单。
- 真连边界说明：provider 第四预设指向的 0379-World 为**自托管网关（非计费 SaaS）**，符合总纲 §5.2"禁止真实调用计费 API"的约束精神；降级链兜底仍保留 Mock。

---

## 二、核心页面设计（时钟布局 · 上游池时钟）

以 AI-Family 时钟布局核心页为母版（截图证据：八位家人按钟点排布于表盘刻度、中央实时时钟 `12:02:27` + 日期、指针实时指向当班成员并以高亮环+连线标识、顶部状态徽标「在线 7/8 · 活跃任务 142 · 运行时间 99.97%」、右下角 AI 浮窗唤起钮、左下品牌箴言）。本应用将"人当班"语义置换为"上游当值"语义：

| 时钟布局元素 | AI-Family 原义 | Gateway 置换义 |
|-------------|---------------|---------------|
| 表盘 12 刻度 | 一日时段刻度 | 上游池 12 时隙（主用/备用/Shadow 位置分色） |
| 八个成员位（06:00-16:30 每隔 1.5h） | 八位家人轮值 | **八大上游模型位**：chat 主力（deepseek-v4-flash）、chat 备用、embeddings（1024 维）、rerank、Shadow 候选、Canary 在灰度、治理中枢（N2 Agent）、NAS 网关本体 |
| 中央实时时钟 | 家族时间 | 网关心跳：实时 **QPS + 当日 token + 主用上游名** |
| 指针+高亮环 | 当前当班家人 | **当前主用上游**（TTFT 最优者），Canary 位呼吸灯提示灰度中 |
| 成员位绿点/灰点 | 在线 7/8 | 上游健康：绿=心跳正常 / 黄=时延劣化 / 红=已回退 |
| 顶部三徽标 | 在线/活跃任务/运行时间 | **在线路由 x/y · 今日 tokens · 成功率（含 rollback 计数）** |
| 点击成员位→详情抽屉 | 家人记忆抽屉 | 上游详情抽屉：TTFT P50/P95、后端请求数、回退历史、Canary 进度、Registry 心跳时间 |
| 右下浮窗钮 | AI 浮窗 | 同规格浮窗（10 命令，见 §4.5 高智能） |

交互闭环：时钟页即首屏 `/`——异常位（黄/红）点击直达 `/traffic` 定位指标、`/canary` 查看回退事件、`/models` 处理注册表；一切状态 3 秒内可从表盘读出，一切异常 2 次点击内可达处置页。

---

## 三、大数据开源对标（核心技术 + 前端闭环）

| 对标项 | 核心技术 | 对本应用前端闭环的启示 |
|--------|---------|----------------------|
| **LiteLLM Proxy**（2026 自托管 LLM 网关事实标准） | Router 跨供应商负载均衡；**预算回退**（v1.92+：Key 超预算自动改路由而非报错）；虚拟 API Key + 团队级预算；缓存；可观测 | ① 上游池时钟的"位"即 Router 的 deployment 概念；② `/traffic` 页须含**预算水位线**视图（用量/上限/预计耗尽时间）；③ 回退不报错——表盘红位必须显示"已改路由至 X"而非裸故障 |
| **OpenRouter**（周 20T tokens，托管标杆） | 统一计费、模型长尾聚合、价格/吞吐排行 | `/models` 页提供**价格×吞吐×质量三维排行卡**，为路由建议（浮窗）供数 |
| **Portkey**（被 Palo Alto 收购，语义缓存代表） | 语义缓存、护栏、可观测 SaaS 化 | `/playground` 命中缓存请求须显式标注（省时省钱可视化），缓存率进总览徽标 |
| **LLM 网关四大职责**（业界共识：路由 / 回退 / 限流预算 / 可观测） | — | 本应用四域路由 `/traffic`(观测) `/canary`(回退) `/models`(路由) `/settings`(预算) 与之一一对应，为"闭环完整性"验收依据 |

前端闭环差异点：LiteLLM/Portkey 的 UI 面向 DevOps 表格思维，本应用的差异化=**时钟表盘一屏总览**（家族视觉资产复用）+ 浮窗自然语言运维（"网关状态总览"一条命令代替五页跳转）。

---

## 四、五高架构规划

### 4.1 高可用
- **三级降级链**：网关真连 → 内置样例快照（含模拟徽标，对齐 ops `/docker` 先例）→ 浮窗 Mock 内核；capability 守卫 + 超时熔断。
- **回退可视化**：远端 2min 失败≥5 自动回退的事件流在 `/canary` 实时呈现，表盘红位 30s 内联动。
- 验收：断网场景全页可浏览、降级徽标如实显示。

### 4.2 高性能
- 指标口径直接采用远端 P0 三件套：**backend_requests / TTFT / rollback**，`/traffic` 页 TTFT P50/P95 双水位线 + 时延直方图。
- 前端性能：表盘 SVG 渲染、上游位状态 5s 轮询（visibilitychange 暂停）；懒加载分包（对齐 whisper-worker 独立 chunk 先例）。
- 验收：首屏 LCP < 2s（本地）；轮询暂停态零请求。

### 4.3 高安全
- Key 一律 localStorage 惰性读取不进仓（对齐 embedding-provider 先例）；心跳 Token 只读展示不落盘。
- RBAC 门卫：`gw:canary:switch`、`gw:registry:write` 归 high 仅 super-admin；只读边界=本应用 E1 无任何写操作 UI。
- 验收：RBAC 数量断言同步；敏感串 grep 清零。

### 4.4 高扩展
- provider-slice 插件位：新上游=一份预设对象（baseUrl/model/探针），零改引擎。
- `/models` 排行卡与 `/playground` 模型下拉均由 Registry API 驱动，远端纳管新模型前端零改动。
- 验收：新增模拟上游（纯前端 fixture）五分钟接入演示。

### 4.5 高智能（AI 浮窗 · 有脑必备）

浮窗为**必备件**（合格线第 3 条），按总纲 §5.2 八要素适配提示词逐项落地——组件 `AIAssistant.tsx` 整体复用源码（480×640 悬浮球、可拖拽、5 Tab：chat/commands/prompts/settings/overview、位置持久化 `aiFloatPosition`），**禁止重写**：

| §5.2 要素 | gateway 落地 |
|-----------|-------------|
| 保留 | 五 Tab 结构、拖拽/最大化/移动端全屏、`data-testid` 全量（E2E 依赖）、settings Tab 的 Provider 配置与连接测试能力（`connection-test-engine.ts`） |
| 命令集 | **10 命令**：网关状态总览 / 模型路由诊断 / 配额用量报告 / 灰度切换预检 / 知识库问答 / 向量冒烟 / 重排调优建议 / 上游健康巡检 / 告警静默 / 日志检索 |
| Prompt 预设 | **5 条**：晨间网关简报 / 故障复盘 / 容量规划 / 新模型接入评估 / 运维周报 |
| 配置抽离 | 命令/预设/Mock 词表抽离为 `shared/ai-assistant-config.ts`（对齐 ai-assistant 应用先例，便于接入真实模型） |
| Mock 词表 | `generateMockResponse()` 关键词域替换为网关业务词表（路由/回退/预算/TTFT/Canary/Registry），保持 Markdown 报表格式 |
| 人设与文案 | 助手人设（如「枢机」）与欢迎语 i18n 双语（`gw.*` 键） |
| 存储命名空间 | `aiFloatPosition` 等浮窗键全部 `yyc3:gateway:*` 化 |
| 真连通道 | provider-slice 增第四预设「YYC³ Gateway」（自托管非计费，符合 §5.2 约束精神），settings Tab 连接测试可探活；不可达回落 Ollama → Mock |
| 类型同步 | **CommandCategory 联合类型必须同步 `types/ui-types.ts` 与 `types.test.ts` 断言**（范式 7，漏改即 tsc/测试双红） |
| 测试 | 迁移并改写 AIAssistant.test：展开/收起、Tab 切换、命令执行、拖拽持久化四交互全绿 |

- 验收：10 命令逐字一致断言（UI 快捷列表=注册表主键，范式 26）；Playwright 四步冒烟含浮窗步（§7.2）。

---

## 五、五标体系规划

| 标 | 落地 |
|----|------|
| **标准化** | API 契约标准化：`X-YYC3-Upstream` 头透传断言进测试；OpenAI 兼容请求体 schema 快照契约测试；错误码映射表统一 |
| **规范化** | Model Registry 展示口径规范（心跳时间/健康态/容量三字段必显）；路由 meta 与 RBAC 注册数同改铁律；i18n `gw.*` 键规范 |
| **自动化** | 健康巡检自动化：`health-full.sh` 17 项自检结果 UI 化（`/` 页健康抽屉），一键触发、结果落 `yyc3:gateway:health` |
| **可视化** | 上游池时钟一屏总览 + `/traffic` 双水位线 + `/canary` 事件时间线——三屏覆盖四大网关职责 |
| **智能化** | 路由建议智能化：浮窗基于 TTFT/预算/回退历史给出"建议主用上游"并附依据链（可解释，不自动执行） |

---

## 六、五化转型规划

| 化 | 落地 |
|----|------|
| **流程化** | 模型接入四步 SOP 固化于 `/models` 页向导：申请→纳管→Shadow 观察→灰度→全量（状态机可视化，与远端 Canary 闭环同构） |
| **数字化** | 调用全链路数字化：每次 playground 调用记录 tokens/时延/缓存命中/上游，落 `yyc3:gateway:calls`（上限 500 条 LRU） |
| **生态化** | `/knowledge` RAG 知识库页对接网关 embeddings（1024 维），本地兜底=ai-assistant lib/rag——网关成为七应用+三新应用的共享知识底座；预留 dev lib/mcp HTTP 传输直连网关 MCP 生态的通道位 |
| **工具化** | 自检工具化：17 项 health-full 一键 UI；向量冒烟/rerank 调优做成可复用工装卡（`/embeddings` 实验室） |
| **服务化** | 网关即服务：本应用是"网关的消费级门面"——七应用 provider 预设、三新应用浮窗、ai-assistant 云端 RAG 实测均经此统一入口，服务化收益以"接入应用数"度量（目标 ≥10） |

---

## 七、五维评估体系

| 维 | 评估指标（验收口径） |
|----|------|
| **时间维** | TTFT P50/P95 趋势（7 日留存）；页面级：表盘数据新鲜度 ≤5s；降级切换耗时 ≤1s |
| **空间维** | 上游拓扑健康图（ECS 边缘 → NAS :8000 → DGX 双机 → N2 治理中枢），每跳状态与 RTT；表盘位=空间维的一屏投影 |
| **属性维** | 模型属性（ modality/上下长/价格）、租户属性（Key/预算）、缓存属性（命中率）三维筛选的 `/models` 排行 |
| **事件维** | 回退事件、告警分发（Alertmanager）、Registry 心跳丢失、Canary 阶段变迁——统一事件时间线 `/canary`，保留 30 天（对齐 Loki 口径） |
| **关联维** | 调用方×模型×成本×质量关联分析：`/traffic` 下钻支持"哪个应用哪类调用在消耗哪台上游"；浮窗诊断命令输出关联链 |

---

## 八、前端闭环功能逻辑

```mermaid
flowchart TB
    CLOCK["🕐 上游池时钟（核心页 /）<br/>QPS·token·主用上游 · 健康色环"]
    CLOCK -->|点绿位| MODELS["/models Registry 排行卡<br/>价格×吞吐×质量"]
    CLOCK -->|点黄/红位| TRAFFIC["/traffic 流量观测<br/>TTFT 双水位 · 预算水位线"]
    CLOCK -->|点灰度位| CANARY["/canary 灰度看板<br/>回退事件时间线"]
    CLOCK -->|中央| PLAY["/playground 调试台<br/>chat·缓存标注·调用记录"]
    PLAY -->|embedding/rerank 冒烟| LAB["/embeddings 向量实验室"]
    LAB -->|知识问答| KB["/knowledge RAG 知识库<br/>网关 embeddings · 本地兜底"]
    KB -->|知识库问答命令| FLOAT["🪟 AI 浮窗（10 命令+5 预设）<br/>真连网关 · 路由建议可解释"]
    FLOAT -->|诊断结论| CLOCK
    TRAFFIC & CANARY & MODELS -->|审计卡片| GIT["ConfigGitCard 配置审计<br/>（回移件）"]
    GIT -->|变更留痕| CLOCK
```

闭环判定（每日运行自证）：**调用 → 观测（traffic）→ 异常（时钟变黄红）→ 处置（canary/models）→ 审计（ConfigGit）→ 反哺调用（playground/浮窗建议）**——环上任一环缺失即闭环不成立，验收按此逐环断言。

---

## 九、实施阶段与验收闭环

| 阶段（总纲 §7.1） | 本轮内容 | 范式锚点 | 出口闸门 |
|------|------|------|------|
| P0 复制 | 整仓克隆 yyc3-monitor + 素材剔除 + 身份改造（name/appId=com.yyc3.app.gateway/端口 3227/命名空间 `yyc3:gateway:*`）+ pnpm-workspace.yaml 复制 + deploy 五文件零字节扫描 | 1/3/4/6/27 | dev 3227=200 标题正确 + 零字节扫描=0 |
| P1 裁剪 | 路由表→Sidebar→模块→slices/lib→测试五层联动删除（删除白名单仅限 __tests__）+ 跨域最小回移（ConfigGitCard/lib/rag）+ 双模式隔离 grep=0 | 2/10/14/19 | tsc 0 + 保留测试全绿 |
| P2 重构 | 品牌替换清单全量执行 + 默认路由/CommandPalette/文案双语 + 品牌 13 类断言同步 | 4/11/16 | 品牌残留 grep=0 + 测试绿 |
| P3 适配 | 登录（§5.1）+ **AI 浮窗八要素（§4.5）** + 系统管理（§5.3，RBAC 注册与数量断言同改）+ **对接层：`/api/gw/*` 反代 + 三级降级链 + X-YYC3-Upstream 契约测试** | 7/25/29 | 命令逐字断言过 + 降级链三级测试绿 |
| P4 测试 | 迁移+补测（时钟位健康映射/预算水位线/回退联动）+ 覆盖率实测向下取整锁底线（运行面口径） | 9/18/21/23 | vitest 全绿 + 门槛锁定 |
| P5 验证 | 五命令全过（i/dev/build/test/electron:dev）+ Playwright 四步冒烟（登录→首页→**浮窗**→系统管理）+ 首屏 <2s | §7.2 | 十项量化表填毕 |
| P6 验收 | SPLIT-REPORT（§7.3 模板 → `验收报告/YYC3-验收报告-gateway.md`）+ launchd 常驻（3627，plist `com.yyc3.app.gateway.server.plist`）+ 附录 E 回写（含范式 30） | 27/28/29/30 | 生产 3627=200 + 报告归档 |

> 执行指令级 playbook（命令细节与范式全文锚点）见《[YYC3-远程三仓-实施执行指令书](YYC3-远程三仓-实施执行指令书.md)》。

专属验收（本文档新增）：时钟位健康色与上游真实状态映射断言；预算水位线计算单测；回退事件→表盘红位联动 ≤30s；浮窗路由建议附依据链。

演进序：E1 Registry 管控页 → E2 Canary 切换台（半自动 UI）→ E3 配额/调用方看板 → E4 MCP 市场页（与 dev 工具层互通）。

---

## 参考资料

- LiteLLM Budget Fallbacks：https://docs.litellm.ai/docs/proxy/budget_fallbacks
- LLM Gateways in Production 2026（四大职责）：https://reactify-solutions.com
- LiteLLM vs OpenRouter vs Portkey 对比：https://wavect.io
- 远端生产实况：`/Users/my/YYC3-GitHub/YYC-Cube/YYC3-0379-World/README.md`（api.0379.world 10-05 治理+终审增量）
