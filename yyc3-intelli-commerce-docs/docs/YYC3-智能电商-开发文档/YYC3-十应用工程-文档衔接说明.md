# YYC3-十应用工程-文档衔接说明

| 项目 | 说明 |
| --- | --- |
| 文档版本 | v1.0.0 |
| 创建日期 | 2026-10-07 |
| 文档性质 | 衔接文档：本文档体系（智能电商运维文档 + AI-Family-Agent 全套）↔ 十应用工程实况 |
| 实况依据 | `/Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/` 逐项核验（package.json 实读）+ 拆分指导文档权威来源 |
| 更新范围 | 本目录 3 篇主文档 + AI-Family-Agent 25 份文档，共 28 份全量对齐 |

---

## 一、十应用家族实况（2026-10-07 核验）

| # | 应用 | 定位（源自各应用 package.json） | dev 端口 | 生产端口 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | yyc3-ai-family | 八魂归一的家庭智能中枢（8 位家人 = 8 Agent 角色） | 3220 | 3620 | ✅ 生产上线（launchd 常驻） |
| 2 | yyc3-monitor | 监控中心 · 本地闭环多端推理矩阵数据看盘系统 | 3221 | 3621 | ✅ 生产上线 |
| 3 | yyc3-ops | Ops · 运维管理（巡查/操作/日志） | 3222 | 3622 | ✅ 生产上线 |
| 4 | yyc3-dev | IDE · 开发者工作站（AI-IDE/低码预览/终端/设计系统） | 3223 | 3623 | ✅ 生产上线 |
| 5 | yyc3-admin | Admin · 系统管理全量后台 | 3224 | 3624 | ✅ 生产上线 |
| 6 | yyc3-music | Music · 音乐空间（播放器/可视化/AI 歌词） | 3225 | 3625 | ✅ 生产上线 |
| 7 | yyc3-ai-assistant | AI Assistant · 智能助理（对话主界面/命令中心/Prompt 库） | 3226 | 3626 | ✅ 生产上线 |
| 8 | yyc3-gateway | Gateway · 0379-World 控制台（全链路 AI 模型网关管控台，含 KeysPanel/Registry） | 3227 | 待定 | ✅ 拆分完成 · 待 0379-World 真连验证（V1） |
| 9 | yyc3-digital-human | Digital Human · MiniMax-H3 数字人工作台 | 3228 | 待定 | ✅ 拆分完成（E1 真连数据桥待接） |
| 10 | yyc3-comic-drama | Comic Drama · 言启象限漫剧工场（8 拟人 Agent 生产线控制面） | 3229 | 待定 | ✅ 拆分完成（E2 SSE 回放待接） |

> 七应用家族基线：**18,914 测试 / 0 失败、tsc 全 0、build 全过**；十应用链式终验（V2）后家族红线目标 ≈ **25,837 测试**。

---

## 二、文档命名 → 实际项目映射（本次更新依据）

| 文档原称 | 实际项目 | 处理方式 | 更新处数 |
| --- | --- | --- | --- |
| yyc3-ai-monitor | **yyc3-monitor** | 全局替换 | 16 |
| yyc3-ai-ops | **yyc3-ops** | 全局替换 | 13 |
| yyc3-ai-gateway | **yyc3-gateway** | 全局替换（实身升级：0379-World 网关控制台，能力远超文档原设定） | 14 |
| yyc3-ai-admin | **yyc3-admin** | 全局替换 | 8 |
| yyc3-ai-family | yyc3-ai-family | ✅ 名称一致，无需变更 | — |
| yyc3-ai-assistant | yyc3-ai-assistant | ✅ 名称一致，无需变更 | — |
| yyc3-ai-desktop | **（无独立应用）** | 改写为「家族多端承载（PWA/Capacitor）」：桌面/移动端为各应用内置配置位，非独立拆分项；Electron 真机验证为家族级未闭环项 V3 | 5 处改写 |

同步校正：开发端口（monitor 3218→3221 等，全量对齐 3220-3229 实际分配）、docker-compose 镜像名与端口、git clone 地址、《开发者指导文档》版本升至 v1.1.0。

---

## 三、新增应用与电商运维主线的关系

| 应用 | 与电商运维主线关系 | 说明 |
| --- | --- | ---|
| yyc3-gateway | **主线成员（接入层实身）** | 原文档「统一模型与业务网关」的落地实体。对接 0379-World（OpenAI 兼容统一 API：chat/embeddings/rerank），十应用 AI 浮窗经其统一真连；KeysPanel 管控密钥，E1 Registry/Canary 规划中 |
| yyc3-dev | 支撑类 | 运维工具与预案脚本的开发工作站（AI-IDE/低码/终端），为 ops 模板与巡检脚本提供生产力 |
| yyc3-music / yyc3-digital-human / yyc3-comic-drama | 非主线（家族成员） | 内容生产域应用，不承担电商运维职能；其中 comic-drama 的 8 拟人 Agent 与 ai-family 八家人「七全同一近义」同源，Agent 编排范式可互鉴 |

---

## 四、拆分指导文档索引（权威来源）

| 文档 | 路径 | 用途 |
| --- | --- | --- |
| 应用拆分 · 提示词核心闭环总纲 | `YYC3/docs/YYC3-应用拆分-提示词闭环/YYC3-应用拆分-提示词核心闭环.md` | 拆分方法论唯一权威：基线架构、七应用定义、提示词八要素、独立运营闭环标准、十项量化验收 |
| 远程三仓 · 独立应用构建建议 | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-远程三仓-独立应用构建建议文档.md` | 7+3 十应用家族的权威建议来源：三仓档案、复用清单、P0-P6 实施路径 |
| 远程三仓 · 实施执行指令书 | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-远程三仓-实施执行指令书.md` | 三新应用（gateway/digital-human/comic-drama）实施指令 |
| 远程三仓 · 审核分析与完善指导 | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-远程三仓-审核分析与完善指导.md` | 范式 1-31 标尺审核指导 |
| 十应用家族 · 未执行项汇总（活文档） | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md` | 家族唯一未执行项活清单：V1-V3 验证类、清理类、演进类、归档类 |
| 三新应用闭环规划 | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-{gateway,digital-human,comic-drama}-五高五标五化五维闭环规划.md` | 各新应用 E1-E4 演进规划 |

> 路径前缀：`/Users/my/YYC3-CloudPivot-Intelli-Matrix/`。各会话接手工程前，先读未执行项活文档。

---

## 五、关键工程要求摘要（文档引用工程时以此为准则）

1. **独立运营闭环标准**：每个应用必须达到合格线方可视为拆分完成（详见核心闭环总纲 §2.3：README 徽章/顶图/全端 Logo/社区四件套、launchd 部署形态、测试/tsc/build/dev-200 全绿）。
2. **家族质量红线**：tsc 全 0、build 全过、测试 0 失败；七应用基线 18,914，十应用目标 ≈25,837（V2 链式终验后正式刷新）。
3. **生产形态**：launchd 常驻 3620-3626（七应用）；三新应用生产端口待十应用终验后分配。
4. **模型消费架构**：provider 四预设（智谱/DeepSeek/Ollama/YYC³ Gateway），**建议十应用经 yyc3-gateway 统一消费**而非逐应用铺开（provider-registry 24 家目录现仅落 gateway）。
5. **待验证卡点**：V1 0379-World 真连（API Key 待签发，涉及 H0 探活/KeysPanel 实操作/RAG 云端 embedding）；V2 十应用链式终验；V3 Playwright 冒烟 + Electron 真机。
6. **命名红线**：远端 YYC3-AI-Family-Comic-Drama（漫剧生产系统）≠ 本端 `yyc3-ai-family` 应用（家人智能中枢），文档与代码注释一律用全称区分；远端 MiniMax-H3 主仓 ≠ 漫剧子仓 Comic-minimax-h3。

---

## 六、本次文档更新记录

| 日期 | 版本 | 变更 |
| --- | --- | --- |
| 2026-10-07 | v1.0.0 | ① 依据 apps 实况全局更名 4 项共 51 处；② yyc3-ai-desktop 5 处改写为家族多端承载；③ 端口/镜像名/clone 地址对齐实际分配；④ 《开发者指导文档》升至 v1.1.0 并补十应用提示；⑤ 生成本衔接说明，收录十应用实况、命名映射、拆分指导索引与工程要求 |
| 2026-10-07 | v1.1.0 | **Agent 架构体系生产落地**：在 `yyc3-ai-family` 新增闭环编排层（见第七节），完成「文档 → 代码」闭环；验收 tsc 0 / 测试 2,978 全过（含新增 66 项）/ build 通过 |
| 2026-10-07 | v1.2.0 | **文档架构闭环补全**：对标行业同类项目（Google SRE/阿里双11/京东/Netflix/腾讯容量/AIOps 双主线）新增 8 篇缺口文档 + README 架构索引，文档体系达 15 篇（详见索引）；数据/质量/算法/契约/安全/Runbook/复盘/大促八个维度全部闭环 |

---

## 七、Agent 编排闭环层 · 生产实现对照（2026-10-07）

代码位置：`YYC3/apps/yyc3-ai-family/src/app/lib/agent/orchestration/`（在既有 v1.0 八 Agent 运行时之上新增框架层，零侵入）

| 框架文档章节 | 实现模块 | 生产能力 |
| --- | --- | --- |
| §四 角色职责与能力边界 | `role-registry.ts` | 8 角色权限画像（L0-L3）、工具分类白名单、能力边界声明 |
| §5.1 / sentinel SKILL 事件接入 | `event-bus.ts` | 事件标准化、P0-P3 自动分级、指纹去重抑制、订阅通知 |
| §六 统一上下文管理 | `unified-context.ts` | 七段结构（event_info…result_data）、只追加、版本留痕、按角色裁剪读取、归档冻结 |
| §七 工具调用体系与权限管控 | `tool-gateway.ts` | 15 内置工具目录、分类白名单鉴权、高危二次鉴权令牌、全量审计可回放 |
| §八 异常处理与熔断 | `resilience.ts` | 超时（TimeoutError）、只读/执行差分重试、循环检测（>3 次中断）、轻/中/重三级熔断与人工通知 |
| §九 人机协同分级 | `human-approval.ts` | L1/L2/L3 决策、§8.4 五类强制接管、24h 重复自动升级、成效跟踪 |
| §三/§10 编排模式与场景 | `scenario-templates.ts` | 层级指挥/并行协作/链式流转/自主协商四模式 × 支付故障/大促容量/库存对账/资源协商/通用兜底五模板 |
| §五 六阶段标准链路 | `closed-loop-orchestrator.ts` | 事件接入→分解分派→模式执行→聚合决策→分级门禁执行→校验归档全闭环，输出 LoopReport；附 AgentOrchestrator 生产适配器 |

测试：`src/app/__tests__/lib/orchestration-*.test.ts` 8 个文件 66 项用例（含支付故障端到端、人工审批门禁、强制接管、去重抑制、超时熔断、自动升级）。

---

> **使用约定**：本文档体系内一切项目名以本表第二节映射为准；工程实况与拆分要求以第四节权威来源为准；二者如有出入，以工程仓库实况为准并回写本衔接文档。
