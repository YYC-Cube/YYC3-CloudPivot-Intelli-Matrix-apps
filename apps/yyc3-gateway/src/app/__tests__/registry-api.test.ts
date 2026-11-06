/**
 * @file: registry-api.test.ts
 * @description: E1 Registry 管控数据层测试 —— 心跳新鲜度/样例注册表/降级 CRUD（mock fetch）/normalize
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e1], [registry], [test]
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  SAMPLE_REGISTRY, SAMPLE_VERSIONS,
  heartbeatFreshness,
  listRegistryModels, registerModel, setModelEnabled, deregisterModel,
  listModelVersions, rollbackModel,
} from "../lib/registry-api";

// ─── fetch stub（降级链测试）───

function mockFetchOk(body: unknown) {
  return vi.stubGlobal("fetch", vi.fn(async () =>
    new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }),
  ));
}

function mockFetchFail() {
  return vi.stubGlobal("fetch", vi.fn(async () => {
    throw new Error("network-down");
  }));
}

describe("heartbeatFreshness（心跳三色）", () => {
  const now = 1_000_000_000_000;
  it("null → none", () => {
    expect(heartbeatFreshness(null, now)).toBe("none");
  });
  it("<60s → fresh", () => {
    expect(heartbeatFreshness(now - 30_000, now)).toBe("fresh");
  });
  it("60-300s → aging", () => {
    expect(heartbeatFreshness(now - 200_000, now)).toBe("aging");
  });
  it(">300s → stale", () => {
    expect(heartbeatFreshness(now - 600_000, now)).toBe("stale");
  });
});

describe("listRegistryModels", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it("真连：远端 snake_case 行 normalize 为前端模型", async () => {
    mockFetchOk({ data: [{
      model_id: "minimax-h3-t2v", display_name: "H3 文生视频", backend: "local",
      enabled: true, version: "v1.2.0", last_heartbeat_at: 1_700_000_000,
      max_concurrency: 4, avg_latency_ms: 3800, throughput_tps: 0.3,
      cost_per_1k_tokens: 0.02, base_url: "http://m4max:9000", tags: ["video"],
    }] });
    const r = await listRegistryModels();
    expect(r.degraded).toBe(false);
    expect(r.models).toHaveLength(1);
    const m = r.models[0];
    expect(m.modelId).toBe("minimax-h3-t2v");
    expect(m.displayName).toBe("H3 文生视频");
    expect(m.lastHeartbeatAt).toBe(1_700_000_000_000); // 秒 → 毫秒
    expect(m.maxConcurrency).toBe(4);
    expect(m.tags).toEqual(["video"]);
  });

  it("真连（裸数组形态）", async () => {
    mockFetchOk([{ model_id: "x", display_name: "X" }]);
    const r = await listRegistryModels();
    expect(r.degraded).toBe(false);
    expect(r.models[0].modelId).toBe("x");
  });

  it("降级：网络失败 → 样例注册表 + degraded:true", async () => {
    mockFetchFail();
    const r = await listRegistryModels();
    expect(r.degraded).toBe(true);
    expect(r.models.length).toBeGreaterThanOrEqual(4);
    expect(r.models.some((m) => m.modelId === "deepseek-v4-flash")).toBe(true);
  });
});

describe("管控 CRUD 降级链", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    // 恢复样例注册表初态（降级态操作会原地改）
    SAMPLE_REGISTRY.splice(0, SAMPLE_REGISTRY.length,
      ...[
        { modelId: "probe-a", displayName: "A", backend: "local", enabled: true, version: "v1", lastHeartbeatAt: null, health: "unknown" as const, maxConcurrency: 1, avgLatencyMs: 0, throughputTps: 0, costPer1kTokens: 0, baseUrl: null, fallbackUrl: null, tags: [] },
        { modelId: "probe-b", displayName: "B", backend: "local", enabled: true, version: "v1", lastHeartbeatAt: null, health: "unknown" as const, maxConcurrency: 1, avgLatencyMs: 0, throughputTps: 0, costPer1kTokens: 0, baseUrl: null, fallbackUrl: null, tags: [] },
      ]);
  });

  it("纳管真连：POST 成功 → degraded:false", async () => {
    mockFetchOk({});
    const r = await registerModel({ modelId: "new-model", displayName: "新模型", backend: "local" });
    expect(r.ok).toBe(true);
    expect(r.degraded).toBe(false);
    expect(r.message).toContain("真源生效");
  });

  it("纳管降级：失败 → 样例表头部新增（本地生效）", async () => {
    mockFetchFail();
    const before = SAMPLE_REGISTRY.length;
    const r = await registerModel({ modelId: "local-only", displayName: "本地态", backend: "custom" });
    expect(r.degraded).toBe(true);
    expect(SAMPLE_REGISTRY.length).toBe(before + 1);
    expect(SAMPLE_REGISTRY[0].modelId).toBe("local-only");
  });

  it("启停降级：失败 → 样例表对应项翻转", async () => {
    mockFetchFail();
    const r = await setModelEnabled("probe-a", false);
    expect(r.degraded).toBe(true);
    expect(SAMPLE_REGISTRY.find((m) => m.modelId === "probe-a")?.enabled).toBe(false);
  });

  it("注销降级：失败 → 样例表移除", async () => {
    mockFetchFail();
    const r = await deregisterModel("probe-b");
    expect(r.degraded).toBe(true);
    expect(SAMPLE_REGISTRY.some((m) => m.modelId === "probe-b")).toBe(false);
  });

  it("版本历史降级：失败 → 样例三版本", async () => {
    mockFetchFail();
    const r = await listModelVersions("any");
    expect(r.degraded).toBe(true);
    expect(r.versions.length).toBeGreaterThanOrEqual(3);
    expect(r.versions[0].version).toBe(SAMPLE_VERSIONS[0].version);
  });

  it("回滚降级：失败 → 模拟成功 + degraded:true", async () => {
    mockFetchFail();
    const r = await rollbackModel("probe-a", "v0.9");
    expect(r.ok).toBe(true);
    expect(r.degraded).toBe(true);
  });

  it("启停真连：PATCH 载荷含 enabled", async () => {
    const f = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", f);
    await setModelEnabled("probe-a", true);
    const body = JSON.parse(String(f.mock.calls[0][1]?.body));
    expect(body).toEqual({ enabled: true });
    expect(String(f.mock.calls[0][0])).toContain("/registry/v1/models/probe-a");
  });
});
