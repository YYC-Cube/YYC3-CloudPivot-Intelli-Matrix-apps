---
@file: YYC3-远程三仓-审核分析与完善指导.md
@description: 远程三仓三规划（gateway/digital-human/comic-drama）+ 指令书 审核分析与完善指导 —— 基于拆分工程全链经验（范式 1-31）与七应用认证基线的第三方视角审核
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [远程三仓, 审核, 完善指导, gateway, digital-human, comic-drama]
@trace_id: YYC3-REMOTE-AUDIT-20261006-001
---

# YYC³ 远程三仓 · 审核分析与完善指导

> 审核视角：拆分工程全链执行方（七应用 18,914 测试基线的建设者），以范式 1-31 为标尺，
> 对四份文档（构建建议 / 三份闭环规划 / 实施指令书）逐份审核，并附 gateway 实况认证与 0379-World 掌握结论。

---

## 一、审核结论总览

| 文档 | 完整度 | 与总纲对齐 | 判定 |
|------|--------|-----------|------|
| YYC3-远程三仓-独立应用构建建议文档 | 高（双端盘点/三纽带/P0-P6/量化标准齐）| ✅ 锚点引用准确 | ✅ 通过（作为 SSOP 权威）|
| YYC3-gateway-闭环规划 | 高（时钟置换/四大职责映射/§4.5 浮窗八要素对照表）| ✅ | ✅ 通过（含 2 处补强，见 §3.1）|
| YYC3-digital-human-闭环规划 | 高 | ✅ | ✅ 通过（含 1 处补强）|
| YYC3-comic-drama-闭环规划 | 高（旗舰规格，人格正名涟漪意识）| ✅ | ✅ 通过（含 1 处补强）|
| YYC3-远程三仓-实施执行指令书 | 高（命令级 playbook + 闸门红线 + 浮窗核对单）| ✅ 范式编号引用准确 | ✅ 通过（含 3 处补强，见 §3.4）|

**总体判定**：四文档质量达到"可直接执行"级，与总纲形成完整引用链。以下为逐项审核发现的**补强项**（均为执行期风险前置，非方向性问题）。

---

## 二、实况掌握（审核证据基础）

### 2.1 yyc3-gateway 本地实况（认证快照 2026-10-06 11:45）

| 项 | 实测 |
|----|------|
| 身份 | name `yyc3-gateway` · 端口 3227 ✓ · 标准件/四件套齐 |
| 页面 | 8 网关页全数就位且 **RequirePermission 全守卫**：models/traffic/playground/embeddings/knowledge/canary + prometheus + settings/users/rbac/theme/performance |
| 测试 | **174 文件 3307/0 全绿** · tsc 0 · dist 已构建 |
| 发现① | `SPLIT-REPORT.md` 仍为 **monitor 克隆残留**（标题/内容未换）——P6 前必须按 §7.3 重写并归档 `验收报告/YYC3-验收报告-gateway.md` |
| 发现② | `src/app/lib/` 存在克隆残留（ai-family-*/alerting-manager 等与网关域无关件）——**范式 10 死代码三分类未跑**，P1 收尾项 |
| 发现③ | launchd 未挂（3627 未上线）；生产上线四件 = SPLIT-REPORT 重写 + 三分类 + launchd plist + 端口复验 |

### 2.2 0379-World 掌握结论（✅ 已远程拉取实勘，精确掌握）

**真身定位**：`github.com/YYC-Cube/YYC3-0379-World`（org=**YYC-Cube**，公开可克隆，HEAD 76533d6）——
**基于 FastAPI 的全链路 AI 模型网关与智能协同平台**（Python 3.11+/FastAPI/PostgreSQL 15/Redis 7/MIT，8.7M 源仓，400 pytest）。

**生产实况**（README 10-05 生产实况，与 gateway 规划逐条吻合 ✅）：
- 生产域名 **`https://api.0379.world`**（ECS Traefik v3 边缘 → NAS 网关 :8000 → DGX 双机推理池 N1:8001，TP=2 双 GB10）；
- 公网三能力全绿：chat(`deepseek-v4-flash`)/embeddings(1024 维)/rerank；响应头 `X-YYC3-Upstream` / `X-YYC3-Degraded` 契约；
- 上游池机制：优先级分层选择 + 熔断（连续 3 败摘除 30s 半开）+ 降级链 + base_url/fallback_url 双地址；
- Model Registry 心跳 Token 防伪造 · Canary/Shadow 半自动热切换（2min 失败≥5 自动回退）· P0 观测三件套（backend_requests/TTFT/rollback）· fluent-bit→Loki 30 天 · Alertmanager 分发 · CI safety/bandit HIGH 阻塞 · `health-full.sh` 17 项自检 · 400 pytest；
- **8 Agent = 八位家人 Python 化**（yanqi_qianhang/yujian_xianzhi/yushu_wanwu/yuanqi_tianshu/zhiyun_shouhu/chuangxiang_lingyun/gewu_zongshi/zhiyu_bole + orchestrator），容器化运行于 N2（:25600-07/:25700）——**家族人设服务端真身**；
- 冒烟工具现成：`core/scripts/model_smoke_test.py --base <gw> --model deepseek-v4-flash`（H0/连接测试可直接复用其断言语义）；
- 模型资产底座：DeepSeek-V4-Flash = 284B MoE / 1M 上下文 / 80 层 hidden 8192 / 256 experts(8+1) / MTP 1 / FP8_DYNAMIC 970GiB（yyc3-22·yyc3-45·DGX 三节点资产地图，M4 Max 主力 / DGX Spark 备用为 Family-Coder）。

**本机 :8000 澄清**：辅助开发机上的另一 OpenAI 兼容服务（样例注册表 llama3.2/gpt-4o/glm-4），**非生产 0379-World**。

**生产真连实测（api.0379.world）**：`/v1/models` → **401 Unauthorized**（"Missing authentication credentials"，要求 JWT 或 API Key）——生产网关**存活且鉴权开启** ✅；只读探活需 API Key（`core/scripts/api_key_manager.py` 签发，向 yyc3-22 运维索取）。H0 第四预设落地时：baseUrl=`https://api.0379.world` + apiKey 位（provider-slice 已有 apiKey 字段，天然契合）；探活断言维持双条件 + 鉴权头。

### 2.3 gateway「在跑」状态澄清

3227（dev）与 3627（生产 launchd）**当前均未监听**；dist 已构建但未挂载。"在跑"应指**远端 0379-World 网关服务本体**（ECS/N2/DGX 侧）——本地控制台应用尚未上线，与规划执行序一致（P6 后挂 launchd）。

---

## 三、逐文档补强指导（执行期风险前置）

### 3.1 gateway 规划（2 处补强）

| # | 补强 | 说明 |
|---|------|------|
| G-1 | **SPLIT-REPORT 重写入 P6 首项** | 现存文件为 monitor 克隆残留（已实勘确认）；P6 按总纲 §7.3 重写标题/保留裁剪清单/三大能力/量化实测，归档至验收报告目录 |
| G-2 | **lib 三分类补跑** | 克隆残留件（ai-family-*/alerting-manager 等）在 P1 死代码三分类时以"网关运行面"为新分母（范式 23 同源）；prometheus-adapter 属观测同构应**保留** |

### 3.2 digital-human 规划（1 处补强）

| # | 补强 |
|---|------|
| DH-1 | manifest 数据桥的 schema 快照契约测试建议对齐 ops `/docker` 先例（内置样例快照 + 模拟徽标 + capability 守卫），MiniMax-H3 真连留接口位——与三级降级链同构，避免"样例态被误读为生产态"（本轮 :8000 样例注册表误判即为前车之鉴，范式 30） |

### 3.3 comic-drama 规划（1 处补强）

| # | 补强 |
|---|------|
| CD-1 | 八 Agent 工位轮盘复用 ai-family 钟表布局时，注意 E1 记忆/E2 语音/EmotionRipple 等**家人域组件的语义剥离**（人格正名仅第一步）；建议以 ai-family 拆分时的 AIFamilyRouter 懒加载地图为裁剪基线，逐组件判定"承袭/重命名/删除"三态，防 family 语义残留（范式 10/26 联用） |

### 3.4 指令书（3 处补强）

| # | 补强 | 说明 |
|---|------|------|
| **R-1 ✅ 真源已锁定（2026-10-06 远程实勘）** | 生产 baseUrl = **`https://api.0379.world`**（YYC-Cube/YYC3-0379-World 公开仓，FastAPI 网关）；H0 第四预设直接填入；探活断言 = `X-YYC3-Upstream` 头存在 + `/v1/models` 含 `deepseek-v4-flash` 双条件；冒烟可直接复用上游 `core/scripts/model_smoke_test.py` |
| R-2 | **gateway P6 前置三项** | §2.1 发现①②③ 转为 gateway P4-P6 闸门项（SPLIT-REPORT 重写 / lib 三分类 / launchd 上线） |
| R-3 | **完成判定补 yyc3-gateway** | "十端口 3620-3629 全 200"应含 gateway 生产首上线的一次性 launchd 安装步（其余九端口为复验） |

---

## 四、家族路线影响（更新）

| 维度 | 更新 |
|------|------|
| 家族规模 | 七应用 → **十应用**（+gateway 3227/3627 已建成、digital-human 3228/3628、comic-drama 3229/3629 规划就绪）|
| 测试基线 | 18,914 + gateway 3307 = **22,221 / 0**（gateway 已并入认证池）|
| 端口段 | 3220-3229（dev）/ 3620-3629（生产），五维规范 3200-3500 段内 |
| 认证队列 | gateway P4-P6 三项（见 R-2）→ H0 分发 → DH/CD 依序 |

---

## 五、上文会话建议（重提）

1. **深化队列**（按杠杆序）：dev·E2 LLM 真接入（四通道底座就绪，AgentRunner `llm: null` 待换真）→ assistant·E2 会话跨设备 → monitor·UI 告警接线（alerting-manager → AlertBanner/RulesPanel）→ music·播放列表端点 → WebContainers 真集成 POC；
2. **RBAC 家族接入**：六应用 policy JSON 导入（admin 契约 v1 已就绪）；gateway/DH/CD 三新应用建议**出生即接**（规划已含 `/rbac` 页与守卫——gateway 已做到，DH/CD 保持）；
3. **归档观察期**：`_archive/` 3.3GB 建议保留 1-2 个月，期间如需回溯按 `_archive/README.md` 指引；观察期后可清理；
4. **生产运维**：3620-3626 七端口 launchd 常驻健康；gateway 3627 待 P6 上线；建议补 Playwright 四步冒烟进 CI 与 `health-full.sh` 17 项的定期执行；
5. **文档链维护**：总纲附录 E（范式 1-31）+ 七验收 + 七审核 + 全家族认证 + 本审核指导 = 完整证据链；三新应用 P6 时按范式 28 双向回填。

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物 · YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
