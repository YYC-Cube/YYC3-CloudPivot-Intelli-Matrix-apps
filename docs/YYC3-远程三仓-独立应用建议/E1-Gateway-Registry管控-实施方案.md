---
@file: YYC3-E1-Gateway-Registry管控-实施方案.md
@description: yyc3-gateway E1 演进项落地方案 —— Model Registry 管控（纳管/启停/心跳可视化/版本回滚，三级降级链）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [gateway], [E1], [registry], [管控]
@trace_id: YYC3-GW-E1-REGISTRY-20261007-001
---

# yyc3-gateway · E1 Registry 管控 · 落地方案

> **衔接链**：[gateway 闭环规划 §九 演进序](YYC3-gateway-五高五标五化五维闭环规划.md) E1 首项 + 活清单 P3。
> **真源对齐**：0379-World `core/api/api/model_registry.py` 实勘端点——GET/POST `/registry/v1/models`、
> PATCH/DELETE `/{model_id}`、GET `/{model_id}/versions`、POST `/{model_id}/rollback`、POST `/{model_id}/heartbeat`（心跳 Token 独立鉴权）、GET/PUT `/registry/v1/canary/{alias}`。

---

## 一、实况勘察结论（2026-10-07）

| 项 | 实况 | 判定 |
|----|------|------|
| ModelRegistry.tsx | 93 行只读骨架（上游卡 + 24 家服务商目录 + 样例徽标）| 升级为管控正身 |
| gateway-api.ts | 快照层已有三级降级 + X-YYC3-Upstream 提取 | 扩展 registry CRUD 通道 |
| deploy/server.mjs | `/api/gw/*` 反代**透传全部动词与契约头** | 零改动可用 |
| RBAC | `registry:read`(low) / `registry:write`(high 仅 super-admin) 已注册 | 前端消费即可 |
| 既有测试 | gateway-api.test.ts | 扩展 |

## 二、八要素

1. **角色**：资深 API 网关控制台工程师，精通 Registry 生命周期管控与降级链设计。
2. **背景**：上述实况；远端 Registry 字段（005 SQL）：model_id/display_name/backend/enabled/version/cost_per_1k_tokens/avg_latency_ms/throughput_tps/max_concurrency/base_url/fallback_url/tags。
3. **任务**：ModelRegistry 页升级为管控台——① 远端 Registry 模型全字段表（心跳时间/健康态/容量三必显，规划 §五 规范化）；② 纳管（POST）/启停（PATCH enabled）/注销（DELETE，二次确认）；③ 版本历史 + 回滚；④ 心跳时间可视化（新鲜度分色）；⑤ 降级链三级（真连→样例→Mock 徽标如实）。
4. **范围**：做 registry-store（状态+CRUD+降级）+ ModelRegistry 管控 UI + 测试；不做：Canary 切换（E2）、心跳上报（服务端职责，前端只读展示）、zod 运行时校验（TS 类型已够，规划已注明）。
5. **步骤**：P1 lib/registry-api.ts（类型+CRUD+样例注册表）→ P2 ModelRegistry.tsx 升级（三区：管控表/纳管表单/版本抽屉）→ P3 测试 → P4 闭环回归 → P5 回写。
6. **输出**：`lib/registry-api.ts` · ModelRegistry.tsx v2 · `__tests__/registry-api.test.ts` + `ModelRegistry.test.tsx` 增量 · 本文档。
7. **验收**：✅ 模型表全字段+三必显；✅ 纳管表单→列表新增（样例态本地生效）；✅ 启停/注销带确认且 RBAC 高危语义呈现；✅ 版本抽屉+回滚按钮；✅ 心跳新鲜度三色；✅ 降级徽标如实；✅ tsc 0/全量绿/build/dev 3227=200。
8. **迭代**：不过→修复→复测→§四回填；Key 就位后同代码真连（仅 degraded 翻转）。

## 三、技术设计

```
ModelRegistry.tsx ──► lib/registry-api.ts
   listModels()  GET  /api/gw/registry/v1/models        ┐
   register()    POST /api/gw/registry/v1/models        │ fetch + 4s 超时
   setEnabled()  PATCH /api/gw/registry/v1/models/{id}  │ 失败→样例注册表
   deregister()  DELETE .../{id}                        │ (degraded:true)
   versions()    GET  .../{id}/versions                 │
   rollback()    POST .../{id}/rollback                 ┘
心跳新鲜度：lastHeartbeatAt 距今 <60s 绿 / <300s 黄 / 其余红（"—" 灰=未上报）
```

## 四、落地记录 ✅（2026-10-07）

| 项 | 结果 |
|----|------|
| 数据层 | ✅ `lib/registry-api.ts`（RegistryModel 全字段对齐 005 SQL / 样例注册表 4 行含 shadow 候选 / heartbeatFreshness 三色 60s-300s 阈值 / list·register·setEnabled·deregister·versions·rollback 六通道三级降级，MutationResult.degraded 明示真源/本地）|
| 管控台 | ✅ ModelRegistry.tsx v2（93→300+ 行）：管控表三必显（心跳 ago+图标 / 健康徽章 / 容量并发+tps）+ 纳管表单（六字段）+ 启停/注销（高危二次确认条）+ 版本抽屉（历史+回滚）+ v1 服务商目录原样保留 |
| RBAC 语义 | ✅ 页头明示 registry:write 高危·仅 super-admin（命令位早已注册，无 schema 改动）|
| 测试 | ✅ 新增 21 项全绿（registry-api 14：新鲜度四档/normalize 秒转毫秒/裸数组/六 CRUD 降级与真连载荷；ModelRegistry.manage 7：三必显/降级徽标/纳管 toast/启停取反/二次确认链/版本回滚/目录保留）|
| 闭环 | 见下方回归行 |
| 坑 | 确认条 testid 须挂按钮而非容器 div（fireEvent.click(div) 不触发按钮 onClick）——已加 `registry-confirm-btn-*` |

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
