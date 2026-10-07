# YYC3 内容营销 · 工程衔接说明

> 版本 v1.0.0｜2026-10-07｜镜像文档：《电商-十应用工程衔接说明》（同衔接范式）
> 定位：本文档体系 ↔ YYC³ 工程实况的双向映射（文档机制 → 代码锚点 + 待建清单）

## 一、文档 ↔ 代码双向锚点（已实现 ✅）

| 文档机制 | 工程锚点（yyc3-ai-family） | 状态 |
| --- | --- | --- |
| 8 角色权限画像（L0-L3/工具白名单） | `orchestration/role-registry.ts` | ✅ 复用（域不变） |
| 事件标准化/分级/去重 | `orchestration/event-bus.ts` | ✅ 复用 |
| 统一上下文七段/按需授权/归档 | `orchestration/unified-context.ts` | ✅ 复用 |
| 熔断/超时/循环检测 | `orchestration/resilience.ts` | ✅ 复用 |
| 人机协同 L1/L2/L3 + 强制接管 | `orchestration/human-approval.ts` | ✅ 复用 |
| 营销域五场景模板 | `orchestration/scenario-templates.ts` → `MARKETING_SCENARIO_TEMPLATES` + `matchMarketingScenario` | ✅ 已注册 |
| 六阶段闭环 + 失败剪枝 | `orchestration/closed-loop-orchestrator.ts` | ✅ 已验证 |
| 模块出口 | `agent/index.ts`（导出营销域符号） | ✅ |
| 测试护栏 | `__tests__/lib/orchestration-marketing-scenarios.test.ts`（13 项）+ 全量回归 | ✅ 3,001/3,001 |

## 二、文档机制 → 待建清单（按落地阶段排布）

| 文档机制 | 待建项 | 建议落点 | 阶段 |
| --- | --- | --- | --- |
| 内容工作台 | yyc3-content-marketing 应用（家族骨架裁剪，dev 3230） | `YYC3/apps/` | 阶段二 |
| 渠道适配器 | wechat-mp / xiaohongshu / email 三适配器（契约见对接规范 §二/§三/§五） | gateway 适配层 | 阶段二 |
| 工具目录扩展 | image_generate / video_script / cms_publish / ad_deploy 注册进 `ToolGateway` | `orchestration/tool-gateway.ts` BUILTIN_TOOLS | 阶段二 |
| RAG 知识库 | brand_kb / cases_kb / hotspot_kb 三集合（Milvus） | ai-assistant RAG 扩展 | 阶段一~三 |
| 过审凭证 | sentinel 凭证签发器 + navigator 凭证校验器（指纹绑定） | 域服务层 | 阶段一 |
| 调用审计落库 | tool_calls 持久化（当前内存态 → PostgreSQL） | orchestration + 数据层 | 阶段三 |
| 效果看板 | LoopReport/指标渲染 | 工作台前端 | 阶段二 |

## 三、与电商运维域的关系（同内核双域）

| 维度 | 电商运维域 | 内容营销域 |
| --- | --- | --- |
| 文档库 | `yyc3-intelli-commerce-docs/`（38 份） | 本库（39 份） |
| 场景模板 | `SCENARIO_TEMPLATES`（默认注册表） | `MARKETING_SCENARIO_TEMPLATES`（注入式） |
| 角色 Prompt | `docs/YYC3-AI-Family-Agent/` | `docs/02-智能体体系/YYC3-AI-Family-内容营销/` |
| 编排实例 | 默认 `matchScenario` | `templates` 选项注入 + `matchMarketingScenario` |
| 隔离保证 | 关键词互不重叠 + 双向域隔离测试 | 同左 |

## 四、命名与红线（继承家族约定）

1. 端口：工作台建议 dev **3230**（十应用终验后正式分配；生产端口待定）。
2. 质量：tsc 0 / 测试 0 失败 / build 通过——新应用纳入家族链式终验（V2）。
3. 命名：远端 Comic-Drama ≠ 本域；本应用建议名 `yyc3-content-marketing`，注册前查重。
4. 供应链：pnpm minimumReleaseAge 冷却期设置随家族统一。

## 五、变更记录

| 日期 | 版本 | 变更 |
| --- | --- | --- |
| 2026-10-07 | v1.0.0 | 建立营销域文档↔工程映射；登记已实现锚点与待建清单 |
