/**
 * @file: canary-api.test.ts
 * @description: E2 Canary 数据层测试 —— 步进序列/预检四规则/真连 normalize/降级 CRUD
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e2], [canary], [test]
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  CANARY_STAGES, nextStageWeight, precheckCanary, resetSampleCanary,
  getCanary, setCanary, deleteCanary, SAMPLE_CANARY_CONFIG,
} from "../lib/canary-api";

function mockFetchOk(body: unknown) {
  return vi.stubGlobal("fetch", vi.fn(async () =>
    new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } })));
}
function mockFetchFail() {
  return vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
}

describe("canary-api 数据层", () => {
  beforeEach(() => { vi.unstubAllGlobals(); resetSampleCanary(); });

  it("步进序列 5→10→30→50→100", () => {
    expect([...CANARY_STAGES]).toEqual([5, 10, 30, 50, 100]);
    expect(nextStageWeight(0)).toBe(5);
    expect(nextStageWeight(5)).toBe(10);
    expect(nextStageWeight(30)).toBe(50);
    expect(nextStageWeight(100)).toBe(100); // 已满
  });

  it("预检四规则", () => {
    expect(precheckCanary({ baseline: "", canary: "x", weight: 5 }, []).ok).toBe(false);
    expect(precheckCanary({ baseline: "a", canary: "a", weight: 5 }, []).ok).toBe(false);
    expect(precheckCanary({ baseline: "a", canary: "b", weight: 101 }, []).ok).toBe(false);
    expect(precheckCanary({ baseline: "a", canary: "b", weight: 5 }, ["b"]).ok).toBe(true);
    expect(precheckCanary({ baseline: "a", canary: "c", weight: 5 }, ["b"]).reason).toContain("ready");
  });

  it("getCanary 真连 normalize（snake_case + 秒转毫秒）", async () => {
    mockFetchOk({ alias: "chat-primary", baseline: "base-m", canary: "cand-m", weight: 30, shadow: "sh-m", auto_rollbacks: 2, updated_at: 1_700_000_000 });
    const r = await getCanary("chat-primary");
    expect(r.degraded).toBe(false);
    expect(r.config?.baseline).toBe("base-m");
    expect(r.config?.weight).toBe(30);
    expect(r.config?.autoRollbacks).toBe(2);
    expect(r.config?.updatedAt).toBe(1_700_000_000_000);
  });

  it("getCanary 降级 → 样例配置", async () => {
    mockFetchFail();
    const r = await getCanary("any");
    expect(r.degraded).toBe(true);
    expect(r.config?.baseline).toBe(SAMPLE_CANARY_CONFIG.baseline);
  });

  it("setCanary 真连：PUT 载荷含四字段", async () => {
    const f = vi.fn(async (_u: string, init?: RequestInit) => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", f);
    await setCanary("a", { baseline: "b", canary: "c", weight: 10, shadow: "s" });
    const body = JSON.parse(String(f.mock.calls[0][1]?.body));
    expect(body).toEqual({ baseline: "b", canary: "c", weight: 10, shadow: "s" });
    expect(String(f.mock.calls[0][0])).toContain("/registry/v1/canary/a");
  });

  it("setCanary 预检拦截 → 不发请求", async () => {
    mockFetchOk({});
    const r = await setCanary("a", { baseline: "x", canary: "x", weight: 5 });
    expect(r.ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("setCanary 降级 → 样例本地生效 + live:false", async () => {
    mockFetchFail();
    const r = await setCanary("alias-x", { baseline: "b1", canary: "c1", weight: 42 });
    expect(r.live).toBe(false);
    const after = await getCanary("alias-x");
    expect(after.config?.weight).toBe(42);
  });

  it("deleteCanary 降级 → weight 归零（全量回 baseline 语义）", async () => {
    mockFetchFail();
    const r = await deleteCanary("chat-primary");
    expect(r.live).toBe(false);
    const after = await getCanary("chat-primary");
    expect(after.config?.weight).toBe(0);
  });
});

