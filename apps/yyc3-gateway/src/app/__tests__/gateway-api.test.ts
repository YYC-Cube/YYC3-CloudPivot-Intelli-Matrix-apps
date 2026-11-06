/**
 * @file: gateway-api.test.ts
 * @description: gateway-api 三级降级链 + router/stats 快照映射 + registry SSE 事件流测试
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-08
 * @status: active
 * @tags: [gateway],[api],[test]
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchGatewaySnapshot,
  fetchCanaryEvents,
  extractUpstreamHeader,
  SAMPLE_SNAPSHOT,
  SAMPLE_CANARY_EVENTS,
} from "../lib/gateway-api";

const ROUTER_STATS_PAYLOAD = {
  upstream_pool: [
    {
      name: "flagship-dsv4",
      capability: "chat",
      models: ["deepseek-v4-flash"],
      status: "closed",
      ewma_latency_ms: 380,
      ewma_error_rate: 0.01,
      total_requests: 1000,
      failed_requests: 10,
      consecutive_failures: 0,
    },
    {
      name: "backup-dsv4",
      capability: "chat",
      models: ["deepseek-v4-flash"],
      status: "half_open",
      ewma_latency_ms: 900,
      ewma_error_rate: 0.3,
      total_requests: 100,
      failed_requests: 30,
      consecutive_failures: 2,
    },
    {
      name: "embed-1024",
      capability: "embedding",
      models: ["embeddings-1024"],
      status: "closed",
      ewma_latency_ms: 45,
      ewma_error_rate: 0,
      total_requests: 5000,
      failed_requests: 0,
      consecutive_failures: 0,
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("gateway-api 快照（/v1/router/stats 映射）", () => {
  it("真连成功：degraded=false，角色/健康/延迟按后端熔断态映射，tokens 求和", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (String(url).includes("/v1/router/stats")) {
        return new Response(JSON.stringify(ROUTER_STATS_PAYLOAD), { status: 200 });
      }
      return new Response(JSON.stringify([
        { model_id: "deepseek-v4-flash", total_tokens: 1200 },
        { model_id: "embeddings-1024", total_tokens: 800 },
      ]), { status: 200 });
    }));
    const snap = await fetchGatewaySnapshot();
    expect(snap.degraded).toBe(false);
    expect(snap.upstreams).toHaveLength(3);
    expect(snap.upstreams[0].role).toBe("primary");
    expect(snap.upstreams[0].upstream).toBe("flagship-dsv4");
    expect(snap.upstreams[0].name).toContain("deepseek-v4-flash");
    expect(snap.upstreams[0].health).toBe("green");
    expect(snap.upstreams[0].ttftP95Ms).toBe(380);
    expect(snap.upstreams[1].role).toBe("standby");
    expect(snap.upstreams[1].health).toBe("yellow");
    expect(snap.upstreams[2].role).toBe("embed");
    expect(snap.tokensToday).toBe(2000);
    expect(snap.successRate).toBeCloseTo(1 - 40 / 6100, 3);
  });

  it("qps 由 total_requests 差分推导：首采样 0，窗口内有增量则 >0", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-08T00:00:00Z"));
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify(ROUTER_STATS_PAYLOAD), { status: 200 })));
    const first = await fetchGatewaySnapshot();
    expect(first.qps).toBe(0);

    vi.setSystemTime(new Date("2026-10-08T00:00:05Z"));
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({
        upstream_pool: ROUTER_STATS_PAYLOAD.upstream_pool.map((u) => ({
          ...u,
          total_requests: (u.total_requests || 0) + 100,
        })),
      }), { status: 200 })));
    const second = await fetchGatewaySnapshot();
    expect(second.qps).toBe(60); // Σ+300 / 5s
  });

  it("HTTP 500 → 降级样例：degraded=true 且返回完整上游位", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("err", { status: 500 })));
    const snap = await fetchGatewaySnapshot();
    expect(snap.degraded).toBe(true);
    expect(snap.upstreams.length).toBe(SAMPLE_SNAPSHOT.upstreams.length);
  });

  it("网络异常（fetch 抛错）→ 降级样例", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    const snap = await fetchGatewaySnapshot();
    expect(snap.degraded).toBe(true);
    expect(snap.qps).toBe(SAMPLE_SNAPSHOT.qps);
  });

  it("models/stats 失败不阻塞快照：tokens=0 但 degraded=false", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (String(url).includes("/v1/models/stats")) { throw new Error("down"); }
      return new Response(JSON.stringify(ROUTER_STATS_PAYLOAD), { status: 200 });
    }));
    const snap = await fetchGatewaySnapshot();
    expect(snap.degraded).toBe(false);
    expect(snap.tokensToday).toBe(0);
  });
});

describe("gateway-api registry SSE 事件流", () => {
  /** 可编程 EventSource 替身：测试中手动派发帧 */
  class FakeEventSource {
    static instances: FakeEventSource[] = [];
    url: string;
    onmessage: ((ev: { data: string }) => void) | null = null;
    onerror: ((ev: unknown) => void) | null = null;
    closed = false;
    constructor(url: string) {
      this.url = url;
      FakeEventSource.instances.push(this);
    }
    close(): void { this.closed = true; }
    emit(data: unknown): void { this.onmessage?.({ data: JSON.stringify(data) }); }
    fail(): void { this.onerror?.(new Error("sse down")); }
  }

  it("SSE 收集到事件 → degraded=false 且按 event_type 映射 kind", async () => {
    vi.stubGlobal("EventSource", FakeEventSource as unknown as typeof EventSource);
    const pending = fetchCanaryEvents({ collectMs: 30 });
    const es = FakeEventSource.instances[FakeEventSource.instances.length - 1];
    es.emit({ event_type: "canary.updated", model_id: "chat-primary", version: 3 });
    es.emit({ event_type: "alias_switched", model_id: "chat-primary" });
    es.emit({ event_type: "canary.auto_rollback", model_id: "chat-primary" });
    es.emit({ event_type: "registered", model_id: "new-model", version: "1" });
    const result = await pending;
    expect(result.degraded).toBe(false);
    expect(result.events.map((e) => e.kind)).toEqual(["window-open", "promoted", "rollback", "observe"]);
    expect(result.events[0].detail).toContain("chat-primary");
    expect(es.closed).toBe(true);
  });

  it("SSE 出错且零事件 → 降级样例", async () => {
    vi.stubGlobal("EventSource", FakeEventSource as unknown as typeof EventSource);
    const pending = fetchCanaryEvents({ collectMs: 30 });
    FakeEventSource.instances[FakeEventSource.instances.length - 1].fail();
    const result = await pending;
    expect(result.degraded).toBe(true);
    expect(result.events).toEqual(SAMPLE_CANARY_EVENTS);
  });

  it("collectMs 窗口内零事件（网关静默）→ 降级样例并关闭连接", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("EventSource", FakeEventSource as unknown as typeof EventSource);
    const pending = fetchCanaryEvents({ collectMs: 30 });
    vi.advanceTimersByTime(31);
    const result = await pending;
    expect(result.degraded).toBe(true);
    expect(FakeEventSource.instances[FakeEventSource.instances.length - 1].closed).toBe(true);
  });

  it("无 EventSource 环境（SSR/老内核）→ 降级样例", async () => {
    vi.stubGlobal("EventSource", undefined);
    const result = await fetchCanaryEvents();
    expect(result.degraded).toBe(true);
    expect(result.events).toEqual(SAMPLE_CANARY_EVENTS);
  });
});

describe("X-YYC3-Upstream 契约", () => {
  it("extractUpstreamHeader 提取契约头（大小写不敏感）", () => {
    const headers = new Headers({ "X-YYC3-Upstream": "deepseek-v4-flash@dgx-2" });
    expect(extractUpstreamHeader(headers)).toBe("deepseek-v4-flash@dgx-2");
    expect(extractUpstreamHeader(new Headers())).toBeNull();
  });
});
