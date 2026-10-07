# YYC3 电商运维 · 系统对接契约规范

> 版本 v1.0.0｜2026-10-07｜定位：《开发者指导文档》§5.4 四类对接的规格化契约（唯一事实源）
> 工程落点：yyc3-gateway（接入协议转换与统一鉴权）、yyc3-monitor（指标采集）、yyc3-ops（日志中心）

## 一、契约总则

1. **统一入口**：电商业务系统与运维平台的全部四类对接均经 yyc3-gateway，禁止旁路直连。
2. **统一鉴权**：API Key（HMAC 签名 + 时间戳防重放），密钥经 gateway KeysPanel 签发/轮换/吊销。
3. **版本策略**：契约 URL 携带版本（`/v1/`），破坏性变更升版本并保留旧版 3 个月。
4. **可观测**：所有对接调用记录至 tool_calls 审计（caller=对接系统，全程可回放）。

## 二、指标接入契约（业务系统 → monitor）

```yaml
端点: POST /v1/metrics/push
频率: 15s ~ 60s（核心链路 15s）
格式: Prometheus remote-write 兼容
必填标签: service, env, link(交易链路标识), instance
必传核心指标: order_create_total, order_success_total,
            payment_request_total, payment_success_total,
            api_latency_ms{quantile}, error_total
响应: 204 成功；429 限流（携带 Retry-After）
```

**约束**：指标名必须先登记《数据底座与指标字典》；单系统序列数上限 5000，超限须聚合后上报。

## 三、日志接入契约（业务系统 → ops 日志中心）

```yaml
端点: POST /v1/logs/batch
批量: ≤ 5MB / 批，或 2s 触发一次
格式: JSON Lines，必填字段 timestamp, level, service, trace_id
分级: ERROR 及以上实时投递；INFO 聚合 30s
回执: 返回本批落库 ID 与分区位置，支持按 ID 补查
```

**约束**：日志中的用户手机号/身份证/卡号必须在生产端脱敏（正则见《安全与合规专项》§2）；trace_id 与链路追踪同源，供 thinker 根因串联。

## 四、告警对接契约（双向）

### 4.1 订阅运维平台告警（平台 → 业务系统 webhook）

```json
POST {业务系统注册的 webhook URL}
{
  "alert_id": "alt-xxxx", "tier": "P1",
  "type": "payment_error_rate_surge",
  "summary": "支付错误率 0.8% 持续 90s",
  "impact": { "link": "payment", "ratio": 0.15 },
  "runbook": "https://ops.yyc3.local/runbook/RB-01",
  "occurred_at": 1760000000, "signature": "hmac-sha256(...)"
}
```

要求：接收方 5s 内回 200；连续 3 次失败自动降级邮件通道并告警。

### 4.2 业务系统自主上报事件（业务系统 → 平台）

```yaml
端点: POST /v1/events
字段: type, source(business-event), summary, core_link,
      impact_ratio, evidence{}, links[]
响应: { accepted: true, event_id: "evt-x" }
```

上报事件直接进入 event-bus 标准化与 P0-P3 分级（重复上报自动抑制）。

## 五、操作执行契约（平台 → 业务系统，高危）

```yaml
端点: POST /v1/actions/{action_type}
action_type 枚举: rate_limit | degrade | traffic_switch | rollback
请求体: { target, params, execution_id, approval_token, expires_at }
约束:
  - execution_id 幂等键，重复提交返回首次结果
  - approval_token 由 gateway 签发（对应人工审批单），单次有效
  - expires_at 默认 10 分钟，超时拒绝
响应: { accepted, execution_id, verify_url }
```

**铁律**：限流/切流/回滚只允许平台侧 bolero 通道调用；业务系统收到无 approval_token 的执行请求一律拒绝并上报安全事件。

## 六、对接验收清单（新系统接入必过）

| # | 项 | 标准 |
| --- | --- | --- |
| 1 | 密钥签发 | KeysPanel 签发并绑定系统责任人 |
| 2 | 指标联调 | 核心指标 15 分钟内可见于 monitor 大盘 |
| 3 | 日志联调 | ERROR 日志端到端延迟 ≤ 10s，trace_id 可串联 |
| 4 | 告警联调 | 测试事件能触发 webhook 并收到签名回执 |
| 5 | 操作联调 | 沙箱环境验证幂等 + 令牌过期拒绝 |
| 6 | 字典登记 | 新增指标/事件类型完成字典登记 |
