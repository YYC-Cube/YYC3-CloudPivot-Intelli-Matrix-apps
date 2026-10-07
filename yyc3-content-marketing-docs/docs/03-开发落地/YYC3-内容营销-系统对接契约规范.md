# YYC3 内容营销 · 系统对接契约规范

> 版本 v1.0.0｜2026-10-07｜镜像文档：《电商运维-系统对接契约规范》（同契约总则，域切换为渠道/模型/数据三类对接）
> 工程落点：yyc3-gateway（统一鉴权与协议转换）、yyc3-ai-family orchestration（调用审计）

## 一、契约总则

1. **统一入口**：全部渠道平台、模型服务、数据源对接均经 yyc3-gateway，禁止旁路直连。
2. **统一鉴权**：API Key（HMAC 签名 + 时间戳防重放），渠道密钥经 KeysPanel 签发/轮换（90 天）/吊销，密钥不落地。
3. **版本策略**：契约 URL 携带版本（`/v1/`），渠道适配器隔离层消化平台政策变化，破坏性变更升版本保旧 3 个月。
4. **可观测**：所有对接调用进 tool_calls 审计（caller=智能体，全程可回放）。

## 二、渠道发布契约（平台 → 渠道平台）

```yaml
端点: POST /v1/channels/{channel}/publish
channel 枚举: wechat-mp | xiaohongshu | email | community（首期）
请求体:
  content_fingerprint: "sha256(...)"        # 与过审凭证绑定
  review_cert_id: "cert-xxxx"               # sentinel 过审凭证（必填）
  payload: { title, body, media[], tags[] } # 按平台规范库适配后的变体
  idempotency_key: "pub-xxxx"               # 幂等键，重复提交返回首次结果
  scheduled_at: 1760000000                  # 定时发布（可选）
响应: { accepted, platform_id, publish_url? }
失败语义: 401 凭证失效 | 422 规范不符（附规范条目）| 429 限流（Retry-After）
```

**铁律**：网关在转发前二次校验 review_cert_id 与 content_fingerprint 绑定关系——即使适配器被绕过，未过审内容也无法触达渠道。

### 撤回契约

```yaml
端点: POST /v1/channels/{channel}/retract
请求体: { platform_id, reason, approval_token }   # approval_token = 人工审批标记
SLA: 全渠道撤回 ≤ 10 分钟
```

## 三、渠道数据回收契约（渠道平台 → 平台）

```yaml
端点: GET /v1/channels/{channel}/metrics?since=&until=
频率: T+1 全量 + 热点期小时级增量
字段: exposure, read/play, like, comment, share, favorite, follow, conversion
响应: JSON Lines，附采集时间与口径版本号
约束: 断流 > 2h 由采集器触发 P2 事件进入编排（数据也是故障）
```

## 四、模型调用契约（智能体 → yyc3-gateway → 模型）

| 智能体 | 调用类型 | 路由策略 | 配额 |
| --- | --- | --- | --- |
| creative | 文案生成/改写（chat） | 日常→本地 Ollama；重点/长文→云端（智谱/DeepSeek） | 按角色+场景限速 |
| creative | 图像生成 | comic-drama 产线（ComfyUI/SDXL/Flux） | 队列制 |
| prophet/thinker | 摘要/解读（chat） | 本地优先 | 共享池 |
| thinker/bolero | 语义检索（embeddings 1024 维 + rerank） | 0379-World（V1 后激活；此前词法兜底） | 共享池 |
| 全部 | 涉用户个人信息上下文 | **强制本地 Ollama，禁止出域** | — |

统一响应契约沿用 0379-World OpenAI 兼容格式（`X-YYC3-Upstream` 头标识上游），超时/重试由编排层 resilience 统一治理。

## 五、互动回传契约（渠道平台 → 平台）

```yaml
端点: POST /v1/channels/{channel}/interactions/webhook
事件: comment.created | dm.received | mention.detected | follow.changed
请求体: { channel, content_ref, user_ref(脱敏), text(脱敏), sentiment_hint, occurred_at }
处理: 进入 navigator 互动分级器 → 白名单自动回复 / 转人工 / 舆情升级
约束: 平台回调 5s 内 200；连续 3 次失败降级轮询模式
```

## 六、内部服务契约（营销工作台 ↔ 编排内核）

| 契约 | 方向 | 要点 |
| --- | --- | --- |
| Campaign 提交 | 工作台 → ClosedLoopOrchestrator | `run(rawEvent)` 入参对齐 OpsEvent；templates 注入 MARKETING_SCENARIO_TEMPLATES |
| LoopReport 回传 | 编排 → 工作台 | 六阶段 phases + dispatches + decisions 全量，前端按阶段渲染进度 |
| 审核凭证 | sentinel → navigator | cert_id + content_fingerprint 绑定，有效期覆盖排期窗口 |
| 发布回执 | navigator → 工作台/编排 | 幂等键、平台 ID、状态三态（成功/失败/补偿中） |

## 七、对接验收清单（新渠道/新模型接入必过）

| # | 项 | 标准 |
|---|-----|------|
| 1 | 密钥签发 | KeysPanel 签发并绑定责任人 |
| 2 | 发布联调 | 沙箱账号发布成功 + 幂等重放验证 |
| 3 | 撤回联调 | 撤回 ≤10 分钟且带审批标记校验 |
| 4 | 数据联调 | T+1 指标入库且口径与字典一致 |
| 5 | 互动联调 | webhook 回调 + 脱敏字段核验 |
| 6 | 审计核验 | 全部调用可在 tool_calls 回放 |
