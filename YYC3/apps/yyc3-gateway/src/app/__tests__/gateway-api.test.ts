/**
 * @file: gateway-api.test.ts
 * @description: gateway-api 三级降级链 + X-YYC3-Upstream 契约测试
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("gateway-api 降级链", () => {
  it("真连成功：degraded=false 且主用位携带 Registry 模型名", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ data: [{ id: "deepseek-v4-flash" }, { id: "embeddings-1024" }] }), { status: 200 }),
    ));
    const snap = await fetchGatewaySnapshot();
    expect(snap.degraded).toBe(false);
    expect(snap.upstreams[0].upstream).toBe("deepseek-v4-flash");
    expect(snap.upstreams[0].name).toContain("Registry");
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

  it("canary 事件：真连与降级两态", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ events: [{ ts: 1, kind: "promoted", detail: "x" }] }), { status: 200 }),
    ));
    const ok = await fetchCanaryEvents();
    expect(ok.degraded).toBe(false);
    expect(ok.events).toHaveLength(1);

    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    const bad = await fetchCanaryEvents();
    expect(bad.degraded).toBe(true);
    expect(bad.events).toEqual(SAMPLE_CANARY_EVENTS);
  });
});

describe("X-YYC3-Upstream 契约", () => {
  it("extractUpstreamHeader 提取契约头（大小写不敏感）", () => {
    const headers = new Headers({ "X-YYC3-Upstream": "deepseek-v4-flash@dgx-2" });
    expect(extractUpstreamHeader(headers)).toBe("deepseek-v4-flash@dgx-2");
    expect(extractUpstreamHeader(new Headers())).toBeNull();
  });
});
