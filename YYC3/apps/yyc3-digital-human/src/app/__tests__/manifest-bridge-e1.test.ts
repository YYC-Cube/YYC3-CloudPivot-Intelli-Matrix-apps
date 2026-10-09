/**
 * @file: manifest-bridge-e1.test.ts
 * @description: DH E1 manifest 真连桥测试 —— URL 环境驱动解析 + 真连/降级双态（YYC3-PANEL-AUDIT 后续批）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-09
 * @status: active
 * @tags: [digital-human], [manifest], [e1], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  resolveDhManifestUrl,
  resolveDhEngineUrl,
  fetchDhManifest,
  SAMPLE_MANIFEST,
} from "../lib/manifest-bridge";

const meta = () => import.meta as unknown as { env: Record<string, string | undefined> };

describe("E1 真连桥 · URL 环境驱动", () => {
  const envBackup = { ...meta().env };
  afterEach(() => { Object.assign(meta().env, envBackup); vi.unstubAllGlobals(); });

  it("缺省回落同源反代路径", () => {
    delete meta().env.VITE_DH_MANIFEST_URL;
    delete meta().env.VITE_DH_ENGINE_URL;
    expect(resolveDhManifestUrl()).toBe("/api/dh/manifest");
    expect(resolveDhEngineUrl()).toBe("/api/dh/engine");
  });

  it("VITE_ 变量优先（跨域直连产线）", () => {
    meta().env.VITE_DH_MANIFEST_URL = "https://minimax-h3.prod/manifest.json";
    meta().env.VITE_DH_ENGINE_URL = "https://minimax-h3.prod/engine";
    expect(resolveDhManifestUrl()).toBe("https://minimax-h3.prod/manifest.json");
    expect(resolveDhEngineUrl()).toBe("https://minimax-h3.prod/engine");
  });
});

describe("E1 真连桥 · 真连/降级双态", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it("真连成功 → degraded:false 且字段回填", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      batchesToday: 8,
      batchesTotal: 20,
      lipsyncAvg: 0.91,
      currentBatchId: "batch-002",
      batches: [{ id: "batch-002", prompt: "测试批次", seed: 1, station: "lipsync", lipsyncScore: 0.9, createdAt: 1, failed: false }],
    }), { status: 200 })));
    const m = await fetchDhManifest();
    expect(m.degraded).toBe(false);
    expect(m.batchesToday).toBe(8);
    expect(m.currentBatchId).toBe("batch-002");
  });

  it("不可达 → 降级样例（degraded:true）", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    const m = await fetchDhManifest();
    expect(m.degraded).toBe(true);
    expect(m.batches.length).toBe(SAMPLE_MANIFEST.batches.length);
  });
});
