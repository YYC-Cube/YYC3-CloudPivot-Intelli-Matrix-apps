# YYC3 企业知识中枢 · 系统对接契约规范

> 版本 v1.0.0｜2026-10-07｜镜像文档：电商/营销两库契约规范（同契约总则）
> 核心立场：**取自系统才可靠**——实时类知识唯一合规通道是契约直取，人工导表不作为知识来源
> 工程落点：yyc3-gateway（统一鉴权与协议转换）、PostgreSQL（留痕）

## 一、契约总则

1. **统一入口**：ERP/MES/CRM/OA 等业务系统对接均经 yyc3-gateway，禁止旁路直连与个人密钥。
2. **统一鉴权**：服务账号 API Key（HMAC 签名 + 时间戳防重放），密钥经 KeysPanel 托管轮换，最小权限只读。
3. **只读铁律**：中枢对业务系统**只读**，不回写——知识中枢不是业务系统的前端。
4. **可观测**：全部调用进 tool_calls 审计（caller=编排环节，可回放）。

## 二、实时数据直取契约（④实时知识源）

### 2.1 库存与在制排产（ERP/MES）

```yaml
端点: GET /v1/erp/inventory?sku=&warehouse=
      GET /v1/mes/wip?order=&line=
频率: 按需实时（问答触发）+ 5 分钟缓存
响应字段: { sku, warehouse, qty_available, qty_reserved,
            wip_orders[], eta, snapshot_at }        # snapshot_at 必返回
时效语义: snapshot_at 超 5 分钟的响应标注「非实时快照」
```

### 2.2 订单与应收账款（ERP/财务）

```yaml
端点: GET /v1/erp/orders?customer=&status=
      GET /v1/fin/receivables?customer=&aging=
约束: 应收账龄属敏感数据，行级权限过滤在网关执行（岗位不符直接 403，不返回脱敏值）
```

**直取失败降级语义**（九环应答联动）：直取失败 → 应答降级为「XX 数据暂不可用（自 XX 时起），以下为最近可信时点数据（snapshot_at），已标注」——**禁止用旧数冒充实时**。

## 三、文档类知识源接入契约（OA/网盘/文档库）

```yaml
端点: POST /v1/docs/ingest（批量收拢）
请求体: { source: netdisk|oa|mail, files[{path, content_hash, meta}] }
处理: 指纹去重 → thinker 权威裁定建议 → 治理层确认 → 切分入库
回执: { accepted[], duplicates[{hash, kept, superseded}], rejected[] }
```

**约束**：新版本入库自动携带 effective_at；被裁定 superseded 的版本隔离保留（可回溯不删除）。

## 四、CRM 客户数据契约（③客户往来）

```yaml
端点: GET /v1/crm/customers/{id}/timeline?since=
      GET /v1/crm/quotes?customer=
      GET /v1/contracts/{id}/clauses
权限: 客户数据行级隔离（销售仅见自己客户 + 授权大客户），网关按岗位过滤
脱敏: 联系方式等个人字段返回掩码；应答层禁止输出个人隐私原文
```

## 五、模型调用契约（经 yyc3-gateway → 0379-World/Ollama）

| 环节 | 调用 | 路由策略 |
| --- | --- | --- |
| 召回 | embeddings 1024 维 + rerank | 0379-World（V1 后）；词法哈希兜底 |
| 组织答复 | chat | 常规→本地 Ollama；长答案/复杂推理→云端 |
| 沉淀撰写 | chat（四段式访谈整理） | 云端优先 |
| **出域红线** | 涉客户隐私/报价底线的上下文 | **强制本地 Ollama，禁止出域** |

## 六、问答留痕与回执契约（应答层 ↔ 记账层）

```yaml
每次应答产出留痕记录（PostgreSQL）:
  question_id, asker(岗位/ID), question_text(脱敏),
  retrieved[{source_id, section_anchor, version, score}],
  answer_digest, citations[], confidence,
  action: answered | refused | escalated_to_human,
  human_sign: {signer, at}?,          # 人签记录（关键动作）
  feedback: {thumb, comment}?,        # 用户反馈（坏例入口）
保留: ≥6 个月，全程可审计回放
```

## 七、对接验收清单（新系统接入必过）

| # | 项 | 标准 |
|---|-----|------|
| 1 | 服务账号 | KeysPanel 签发、最小只读、责任人绑定 |
| 2 | 直取联调 | 实时字段 snapshot_at 返回且时效语义正确 |
| 3 | 降级联调 | 断源场景降级应答文案正确（不冒充实时） |
| 4 | 权限联调 | 行级权限 403 场景 + 脱敏字段核验 |
| 5 | 留痕联调 | 全链路留痕落库且可回放 |
| 6 | 审计核验 | tool_calls 全量覆盖新通道 |
