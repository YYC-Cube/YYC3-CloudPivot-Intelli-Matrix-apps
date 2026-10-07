# YYC3 企业知识中枢 · 工程衔接说明

> 版本 v1.0.0｜2026-10-07｜镜像文档：电商/营销两库工程衔接说明
> 定位：本文档体系 ↔ YYC³ 工程实况的双向映射（已实现锚点 + 待建清单）

## 一、文档 ↔ 代码双向锚点（已实现 ✅）

| 文档机制 | 工程锚点（yyc3-ai-family） | 状态 |
| --- | --- | --- |
| 八环编排底座（状态机/熔断/失败剪枝） | `orchestration/closed-loop-orchestrator.ts` | ✅ 复用 |
| 人机分级 + 关键动作人签 | `orchestration/human-approval.ts`（L1/L2/L3 + 强制接管） | ✅ 复用 |
| 角色权限画像（L0-L3/工具白名单） | `orchestration/role-registry.ts` | ✅ 复用 |
| 上下文留痕/审计 | `orchestration/unified-context.ts` + `tool-gateway.ts` | ✅ 复用 |
| 提问事件接入（去重抑制） | `orchestration/event-bus.ts` | ✅ 复用 |
| RAG 向量检索 | ai-assistant `lib/rag/`（embedding 1024 维升级位）+ Milvus | ✅ 复用 |
| RBAC 岗位权限 | yyc3-admin 八角色×路由×命令矩阵 | ✅ 复用（行字段级待扩展） |
| 域注册表范式 | `MARKETING_SCENARIO_TEMPLATES` 注入式域隔离（营销域已验证） | ✅ 范式沿用 |

## 二、文档机制 → 待建清单（按六步排布）

| 文档机制 | 待建项 | 建议落点 | 阶段 |
| --- | --- | --- | --- |
| 九环应答链路 | `KNOWLEDGE_HUB_SCENARIO_TEMPLATES` 注册（单问九环/批量入库六步/口径协商/坏例回流四模板）+ 测试护栏 | `orchestration/scenario-templates.ts` | 阶段一前 |
| chunk 溯源指针 | 分块元数据八字段（source_id/anchor/version/effective_at/…）| RAG 索引层 | 阶段三 |
| 口径字典 | kb_metric 集合 + PostgreSQL 口径/别名/台账表 | 数据层 | 阶段二 |
| 知识主人台账 | Owner/节奏/有效期三字段 + prophet 过期扫描 | 数据层 + prophet 域任务 | 阶段四 |
| 行字段级授权 | RBAC 扩展：岗位→知识域→行字段策略，检索前过滤执行器 | admin + gateway | 阶段三 |
| ERP/MES/CRM 直取 | 三系统只读契约适配器（snapshot_at 语义） | gateway 适配层 | 阶段一 |
| 拒答/转人工 | 拒答模板 + 置信度门控 + 转人工路径路由 | navigator 域服务 | 阶段四 |
| 问答留痕库 | 提问-应答-反馈留痕表（≥6 个月） | PostgreSQL | 阶段四 |
| 问答入口 | IM/浮窗/工作台接入（建议 dev 端口 3231） | yyc3-ai-assistant 扩展 | 阶段四 |

## 三、与双域的关系（同内核三域格局）

| 维度 | 电商运维域 | 内容营销域 | **知识中枢域（本库）** |
| --- | --- | --- | --- |
| 主场景 | 故障处置/大促保障 | 内容全生命周期 | 问答九环/知识六步 |
| 场景注册表 | `SCENARIO_TEMPLATES`（默认） | `MARKETING_SCENARIO_TEMPLATES` | `KNOWLEDGE_HUB_SCENARIO_TEMPLATES`（待建） |
| 角色 Prompt 域分册 | 运维域三件套 | 营销域三件套 | 知识中枢域三件套（待建） |
| 域特有机制 | 失败剪枝/执行门禁 | 过审凭证/失败剪枝复用 | **拒答机制/权限前置/口径门控** |

> 三域共享：编排内核、8 角色、权限画像、上下文、审计——差异只在场景模板与域 Prompt。知识中枢域模板注册参照营销域已验证范式（注入式 + 域隔离测试），内核零改动。

## 四、变更记录

| 日期 | 版本 | 变更 |
| --- | --- | --- |
| 2026-10-07 | v1.0.0 | 建立知识中枢域文档↔工程映射；登记复用锚点与六步排布的待建清单 |
