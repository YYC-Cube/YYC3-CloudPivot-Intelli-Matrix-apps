/**
 * @file: gateway-api.ts
 * @description: YYC³ Gateway API 客户端 · 三级降级链（真连 → 样例 → 报错）+ X-YYC3-Upstream 契约
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[api],[degradation]
 *
 * @details:
 * - 统一经同源反代 /api/gw/*（dev: vite proxy / prod: deploy/server.mjs）
 * - 每个探针返回 { degraded } 标记：false=真连，true=样例（UI 须显示模拟徽标）
 * - 契约：上游响应头 X-YYC3-Upstream 标识实际服务方，透传至调用方
 */

export const GW_API_BASE = "/api/gw";

/** 上游位健康态（时钟表盘色环语义） */
export type UpstreamHealth = "green" | "yellow" | "red";

export interface GatewayUpstream {
  id: string;
  name: string;
  role: "primary" | "standby" | "shadow" | "embed" | "rerank" | "governance";
  health: UpstreamHealth;
  ttftP95Ms: number | null;
  qps: number | null;
  upstream: string | null;
}

export interface GatewaySnapshot {
  degraded: boolean;
  capturedAt: number;
  qps: number;
  tokensToday: number;
  successRate: number;
  rollbacks24h: number;
  upstreams: GatewayUpstream[];
}

// ============================================================
// 样例数据（降级态 · 模拟徽标语义源）
// 拓扑对齐真源：0379-World/docs/0379-world多端设备模型API衔接文档.md
// （2026-09-03 设备实测基准：chat+models 现役；embeddings/rerank 恢复中）
// ============================================================

export const SAMPLE_SNAPSHOT: GatewaySnapshot = {
  degraded: true,
  capturedAt: 0,
  qps: 4280,
  tokensToday: 18_400_000,
  successRate: 0.997,
  rollbacks24h: 0,
  upstreams: [
    // N1 DGX 旗舰 :8001 · vllm-openai + ray TP=2 · deepseek-v4-flash（服务中）
    { id: "chat-primary", name: "deepseek-v4-flash (N1 :8001 TP=2)", role: "primary", health: "green", ttftP95Ms: 420, qps: 3200, upstream: "deepseek-v4-flash" },
    // NAS 本地池 :11434 ollama · CodeGeeX4-9B/Qwen3-14B（现役降级链第 3 环）
    { id: "chat-standby", name: "NAS Ollama 本地池 (:11434)", role: "standby", health: "green", ttftP95Ms: 860, qps: 760, upstream: "qwen3-14b" },
    // N2 :8100 vllm --task embed · Qwen3-Embedding-8B（systemd→容器迁移中）
    { id: "embed", name: "Qwen3-Embedding-8B (N2 :8100)", role: "embed", health: "yellow", ttftP95Ms: null, qps: null, upstream: "qwen3-embedding-8b" },
    // N2 :8101 vllm --task score · Qwen3-Reranker-8B（同上恢复中）
    { id: "rerank", name: "Qwen3-Reranker-8B (N2 :8101)", role: "rerank", health: "yellow", ttftP95Ms: null, qps: null, upstream: "qwen3-reranker-8b" },
    // GLM-5.3-Flash 306GB（Max+NAS 双节点，量化后 TP=2 轮换 #1 位）
    { id: "shadow", name: "GLM-5.3-Flash (Shadow 轮换位)", role: "shadow", health: "yellow", ttftP95Ms: 480, qps: 5, upstream: "glm-5.3-flash" },
    // Agent 编队治理 :25700（A2A 审计/预算闸门）
    { id: "governance", name: "A2A 治理中枢 (N2 :25700)", role: "governance", health: "green", ttftP95Ms: null, qps: 12, upstream: null },
  ],
};

// ============================================================
// 探针
// ============================================================

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
}

/** 后端 GET /v1/router/stats 的 upstream_pool[] 条目（0379-World upstream_registry.snapshot()） */
interface RouterStatsUpstream {
  name: string;
  capability?: string;
  models?: string[];
  status?: string; // 熔断态 closed / open / half_open
  ewma_latency_ms?: number | null;
  ewma_error_rate?: number | null;
  total_requests?: number;
  failed_requests?: number;
  consecutive_failures?: number;
}

interface RouterStatsResponse {
  upstream_pool?: RouterStatsUpstream[];
}

/** 后端 GET /v1/models/stats 条目（DB 聚合用量，DB 不可达时 total_tokens=0） */
interface ModelStatEntry {
  model_id: string;
  total_tokens?: number;
}

function mapRole(capability: string | undefined, chatIndex: number): GatewayUpstream["role"] {
  const cap = (capability || "chat").toLowerCase();
  if (cap.startsWith("embed")) { return "embed"; }
  if (cap.startsWith("rerank")) { return "rerank"; }
  if (cap === "chat") {
    return chatIndex === 0 ? "primary" : chatIndex === 1 ? "standby" : chatIndex === 2 ? "shadow" : "standby";
  }
  return "standby";
}

function mapHealth(status: string | undefined, errRate: number | null, consecutiveFailures: number): UpstreamHealth {
  if (status === "open") { return "red"; }
  if (status === "half_open") { return "yellow"; }
  if ((errRate != null && errRate > 0.2) || consecutiveFailures >= 2) { return "yellow"; }
  return "green";
}

/**
 * 网关快照：GET {GW_API_BASE}/v1/router/stats（上游池真实熔断态/EWMA 延迟/错误率/负载）
 *          + GET {GW_API_BASE}/v1/models/stats（DB 聚合 tokens；失败不阻塞快照）
 * 真连成功 → degraded:false；router/stats 不可达 → SAMPLE_SNAPSHOT（degraded:true）
 * qps 由 total_requests 差分推导（窗口内首次采样为 0）
 */
let lastPoolSample: { at: number; totalRequests: number } | null = null;

export async function fetchGatewaySnapshot(): Promise<GatewaySnapshot> {
  try {
    const [poolR, usageR] = await Promise.allSettled([
      fetchWithTimeout(`${GW_API_BASE}/v1/router/stats`),
      fetchWithTimeout(`${GW_API_BASE}/v1/models/stats`),
    ]);
    if (poolR.status === "rejected") { throw new Error("router/stats unreachable"); }
    if (!poolR.value.ok) { throw new Error(`HTTP ${poolR.value.status}`); }
    const data = (await poolR.value.json()) as RouterStatsResponse;
    const pool = data.upstream_pool || [];
    if (pool.length === 0) { throw new Error("empty upstream pool"); }

    let tokensToday = 0;
    if (usageR.status === "fulfilled" && usageR.value.ok) {
      try {
        const stats = (await usageR.value.json()) as ModelStatEntry[];
        tokensToday = stats.reduce((acc, s) => acc + (s.total_tokens || 0), 0);
      } catch { /* tokens 缺失不阻塞快照 */ }
    }

    let chatIndex = 0;
    const upstreams: GatewayUpstream[] = pool.map((u) => {
      const role = mapRole(u.capability, chatIndex);
      if ((u.capability || "chat") === "chat") { chatIndex += 1; }
      return {
        id: u.name,
        name: u.models && u.models.length > 0 ? `${u.name} · ${u.models[0]}` : u.name,
        role,
        health: mapHealth(u.status, u.ewma_error_rate ?? null, u.consecutive_failures ?? 0),
        ttftP95Ms: u.ewma_latency_ms ?? null,
        qps: null,
        upstream: u.name,
      };
    });

    const totalRequests = pool.reduce((a, u) => a + (u.total_requests || 0), 0);
    const failedRequests = pool.reduce((a, u) => a + (u.failed_requests || 0), 0);
    const now = Date.now();
    let qps = 0;
    if (lastPoolSample && now > lastPoolSample.at) {
      qps = Math.max(0, (totalRequests - lastPoolSample.totalRequests) / ((now - lastPoolSample.at) / 1000));
    }
    lastPoolSample = { at: now, totalRequests };
    const successRate = totalRequests > 0 ? 1 - failedRequests / totalRequests : 1;

    return {
      degraded: false,
      capturedAt: now,
      qps: Math.round(qps * 10) / 10,
      tokensToday,
      successRate: Math.round(successRate * 10000) / 10000,
      rollbacks24h: 0,
      upstreams,
    };
  } catch {
    return { ...SAMPLE_SNAPSHOT, capturedAt: Date.now() };
  }
}

/**
 * 灰度/注册事件流（只读）：SSE GET {GW_API_BASE}/registry/v1/events
 * （0379-World 唯一事件流：先回放在途事件再实时推送；无 REST 事件端点）
 * 短连收集 collectMs 毫秒内的帧；不可达/零事件 → 样例事件（degraded:true）
 * 帧 → CanaryEvent 映射：*rollback|deregistered|draining→rollback；
 * alias_switched|promot*→promoted；*canary*→window-open；其余→observe
 */
export interface CanaryEvent {
  ts: number;
  kind: "window-open" | "promoted" | "rollback" | "observe";
  detail: string;
}

export const SAMPLE_CANARY_EVENTS: CanaryEvent[] = [
  { ts: 0, kind: "window-open", detail: "shadow-candidate 灰度窗口开启（5% 流量）" },
  { ts: 0, kind: "observe", detail: "P0 三件套指标采集开始（backend_requests/TTFT/rollback）" },
];

/** 后端 SSE data 帧载荷（model_events 行或 Redis 实时推送） */
interface RegistryEventFrame {
  event_type?: string;
  model_id?: string;
  version?: string | number;
  created_at?: string;
}

function mapRegistryEvent(raw: RegistryEventFrame): CanaryEvent | null {
  const t = String(raw.event_type || "");
  if (!t) { return null; }
  let kind: CanaryEvent["kind"] = "observe";
  if (/rollback|deregistered|draining/.test(t)) { kind = "rollback"; }
  else if (/alias_switched|promot/.test(t)) { kind = "promoted"; }
  else if (/canary/.test(t)) { kind = "window-open"; }
  return {
    ts: raw.created_at ? (Date.parse(raw.created_at) || 0) : 0,
    kind,
    detail: `${t} · ${raw.model_id || "?"}${raw.version ? ` v${raw.version}` : ""}`,
  };
}

interface EventSourceLike {
  onmessage: ((ev: { data: string }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  close(): void;
}

export async function fetchCanaryEvents(opts: { collectMs?: number } = {}): Promise<{ degraded: boolean; events: CanaryEvent[] }> {
  const collectMs = opts.collectMs ?? 2500;
  const ESTransport = (globalThis as { EventSource?: new (url: string) => EventSourceLike }).EventSource;
  if (!ESTransport) { return { degraded: true, events: SAMPLE_CANARY_EVENTS }; }
  return new Promise((resolve) => {
    let es: EventSourceLike;
    try {
      es = new ESTransport(`${GW_API_BASE}/registry/v1/events`);
    } catch {
      resolve({ degraded: true, events: SAMPLE_CANARY_EVENTS });
      return;
    }
    const collected: CanaryEvent[] = [];
    let settled = false;
    const finish = () => {
      if (settled) { return; }
      settled = true;
      clearTimeout(timer);
      try { es.close(); } catch { /* 已关闭 */ }
      resolve(collected.length > 0
        ? { degraded: false, events: collected }
        : { degraded: true, events: SAMPLE_CANARY_EVENTS });
    };
    const timer = setTimeout(finish, collectMs);
    es.onmessage = (ev) => {
      try {
        const parsed = mapRegistryEvent(JSON.parse(ev.data) as RegistryEventFrame);
        if (parsed) { collected.push(parsed); }
      } catch { /* 忽略无法解析的帧 */ }
    };
    es.onerror = () => { finish(); };
  });
}

/** X-YYC3-Upstream 契约头提取（供调试台/契约测试） */
export function extractUpstreamHeader(headers: Headers): string | null {
  return headers.get("x-yyc3-upstream");
}
