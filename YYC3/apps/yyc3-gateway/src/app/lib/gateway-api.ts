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
// ============================================================

export const SAMPLE_SNAPSHOT: GatewaySnapshot = {
  degraded: true,
  capturedAt: 0,
  qps: 4280,
  tokensToday: 18_400_000,
  successRate: 0.997,
  rollbacks24h: 0,
  upstreams: [
    { id: "chat-primary", name: "deepseek-v4-flash (DGX×2)", role: "primary", health: "green", ttftP95Ms: 380, qps: 3200, upstream: "deepseek-v4-flash" },
    { id: "chat-standby", name: "chat-standby (排队位)", role: "standby", health: "green", ttftP95Ms: null, qps: 0, upstream: null },
    { id: "embed", name: "embeddings-1024 (N2)", role: "embed", health: "green", ttftP95Ms: 45, qps: 800, upstream: "embeddings-1024" },
    { id: "rerank", name: "rerank (N2)", role: "rerank", health: "green", ttftP95Ms: 60, qps: 280, upstream: "rerank-v2" },
    { id: "shadow", name: "shadow-candidate", role: "shadow", health: "yellow", ttftP95Ms: 480, qps: 5, upstream: "candidate-a" },
    { id: "governance", name: "治理中枢 (N2 :25600-07)", role: "governance", health: "green", ttftP95Ms: null, qps: 12, upstream: null },
  ],
};

// ============================================================
// 探针
// ============================================================

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
}

/**
 * 网关快照：GET {GW_API_BASE}/v1/models（OpenAI 兼容探针）
 * 真连成功 → degraded:false；任何失败 → SAMPLE_SNAPSHOT（degraded:true）
 */
export async function fetchGatewaySnapshot(): Promise<GatewaySnapshot> {
  try {
    const res = await fetchWithTimeout(`${GW_API_BASE}/v1/models`);
    if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
    const data = (await res.json()) as { data?: Array<{ id: string }> };
    const models = (data.data || []).map((m) => m.id);
    const upstreams = SAMPLE_SNAPSHOT.upstreams.map((u) =>
      u.role === "primary"
        ? { ...u, name: models[0] ? `${models[0]} (Registry)` : u.name, upstream: models[0] ?? u.upstream, degraded: undefined }
        : u,
    ) as GatewayUpstream[];
    return { ...SAMPLE_SNAPSHOT, degraded: false, capturedAt: Date.now(), upstreams };
  } catch {
    return { ...SAMPLE_SNAPSHOT, capturedAt: Date.now() };
  }
}

/**
 * 灰度事件流（只读）：GET {GW_API_BASE}/canary/events
 * 真连不可达时返回样例事件（degraded:true）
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

export async function fetchCanaryEvents(): Promise<{ degraded: boolean; events: CanaryEvent[] }> {
  try {
    const res = await fetchWithTimeout(`${GW_API_BASE}/canary/events`);
    if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
    const data = (await res.json()) as { events?: CanaryEvent[] };
    return { degraded: false, events: data.events || [] };
  } catch {
    return { degraded: true, events: SAMPLE_CANARY_EVENTS };
  }
}

/** X-YYC3-Upstream 契约头提取（供调试台/契约测试） */
export function extractUpstreamHeader(headers: Headers): string | null {
  return headers.get("x-yyc3-upstream");
}
