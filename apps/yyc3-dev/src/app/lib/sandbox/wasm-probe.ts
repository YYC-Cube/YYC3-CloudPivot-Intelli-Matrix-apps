/**
 * @file: wasm-probe.ts
 * @description: E4 WASM 沙箱能力探针 —— WebGPU/WASM/跨域隔离探测与运行时选型（WebContainers vs Nodebox 选型留 POC 记录）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [dev], [e4], [sandbox], [wasm]
 * @trace_id: YYC3-dev-wasm-probe-20261006-001
 */

export type SandboxRuntime = "webgpu" | "wasm" | "unsupported";

export interface SandboxCapabilities {
  webgpu: boolean;
  wasm: boolean;
  /** 跨域隔离（SharedArrayBuffer/多线程推理的前提） */
  crossOriginIsolated: boolean;
  /** 推荐运行时：WebGPU 优先（吞吐），WASM 兜底（兼容），两者皆无 → unsupported */
  runtime: SandboxRuntime;
  /** 选型记录：E4 POC 结论（WebContainers 商业授权 vs Nodebox 框架支持） */
  notes: string[];
}

export function probeSandbox(globals: {
  navigator?: any;
  WebAssembly?: any;
} = {}): SandboxCapabilities {
  const nav = globals.navigator ?? (globalThis as any).navigator;
  // 显式传 null 视为「禁用」（测试覆盖 globalThis 兜底）
  const wasm = globals.WebAssembly !== undefined
    ? globals.WebAssembly
    : (globalThis as any).WebAssembly;
  const wasmDisabled = globals.WebAssembly === null;
  const webgpu = typeof nav?.gpu?.requestAdapter === "function";
  const hasWasm = !wasmDisabled && typeof wasm?.validate === "function" && wasm.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
  const crossOriginIsolated = (globalThis as any).crossOriginIsolated === true;

  const runtime: SandboxRuntime = webgpu ? "webgpu" : hasWasm && !wasmDisabled ? "wasm" : "unsupported";
  const notes = [
    "E4 选型记录：WebContainers（StackBlitz，商业授权）vs Nodebox（CodeSandbox，Next/Vite/Astro 支持）——POC 后选型",
    "验收基线：Vite 项目预览冷启动 < 3s；推理须在 Worker（范式：主线程零阻塞）",
  ];

  return { webgpu, wasm: hasWasm, crossOriginIsolated, runtime, notes };
}
