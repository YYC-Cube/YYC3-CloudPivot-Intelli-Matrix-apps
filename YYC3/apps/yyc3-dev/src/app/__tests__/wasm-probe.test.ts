/**
 * @file: wasm-probe.test.ts
 * @description: E4 WASM 沙箱探针测试 —— WebGPU/WASM/跨域隔离探测与运行时选型
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [dev], [e4], [sandbox], [test]
 */

import { describe, it, expect } from "vitest";
import { probeSandbox } from "../lib/sandbox/wasm-probe.ts";

const WASM_MAGIC = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);

describe("probeSandbox", () => {
  it("WebGPU 可用 → 推荐 webgpu", () => {
    const cap = probeSandbox({
      navigator: { gpu: { requestAdapter: () => {} } },
      WebAssembly: { validate: (b: Uint8Array) => b[0] === 0 },
    });
    expect(cap.webgpu).toBe(true);
    expect(cap.wasm).toBe(true);
    expect(cap.runtime).toBe("webgpu");
    expect(cap.notes.length).toBeGreaterThanOrEqual(2);
  });

  it("无 WebGPU 有 WASM → 推荐 wasm", () => {
    const cap = probeSandbox({ navigator: {}, WebAssembly: { validate: (b: Uint8Array) => b.length === 8 } });
    expect(cap.webgpu).toBe(false);
    expect(cap.wasm).toBe(true);
    expect(cap.runtime).toBe("wasm");
  });

  it("真 WASM 魔数校验通过（WASM_MAGIC）", () => {
    const cap = probeSandbox({ navigator: {}, WebAssembly: { validate: (b: Uint8Array) => b.every((v, i) => v === WASM_MAGIC[i]) } });
    expect(cap.wasm).toBe(true);
  });

  it("全无 → unsupported", () => {
    const cap = probeSandbox({ navigator: {}, WebAssembly: null }); // 显式禁用（vitest 全局有真 WebAssembly）
    expect(cap.runtime).toBe("unsupported");
  });

  it("跨域隔离标志透传", () => {
    const isolated = probeSandbox({ navigator: {}, WebAssembly: { validate: () => true } });
    expect(typeof isolated.crossOriginIsolated).toBe("boolean");
  });
});
