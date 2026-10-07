/**
 * @file: inference-engine.test.ts
 * @description: 推理引擎全覆盖 — GPU 检测 / Ollama 后端(流式+非流式) / WebGPU 后端 / 统一路由与单例
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[engine],[inference]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

// WebGPU 动态依赖 mock（factory 拦截，无需真实包）
vi.mock("@mlc-ai/web-llm", () => ({ CreateMLCEngine: vi.fn() }));

// 每个用例动态 import，隔离模块级 GPU 缓存与单例
async function freshEngine() {
  const mod = await import("../lib/inference-engine");
  return mod;
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.resetModules();
  fetchMock = vi.fn();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function mockAdapter(over: Partial<{ vendor: string; architecture: string; deviceDescription: string; maxBufferSize: number; throwOnRequest: boolean }> = {}) {
  const requestAdapter = vi.fn(async () => {
    if (over.throwOnRequest) {throw new Error("gpu init failed");}
    return {
      info: over.vendor === undefined && over.architecture === undefined && over.deviceDescription === undefined
        ? undefined
        : { vendor: over.vendor ?? "apple", architecture: over.architecture ?? "m3", deviceDescription: over.deviceDescription ?? "" },
      limits: over.maxBufferSize === undefined ? undefined : { maxBufferSize: over.maxBufferSize },
    };
  });
  Object.defineProperty(navigator, "gpu", { value: { requestAdapter }, configurable: true });
  return requestAdapter;
}

// ============================================================
// GPU 检测
// ============================================================

describe("detectGPU", () => {
  it("无 navigator.gpu → 不可用", async () => {
    const { detectGPU } = await freshEngine();
    const info = await detectGPU();
    expect(info).toEqual({ available: false, vendor: "unknown", renderer: "unknown", memoryMB: 0, webgpuSupported: false });
  });

  it("适配器可用 → vendor/renderer/显存估算", async () => {
    const { detectGPU } = await freshEngine();
    mockAdapter({ vendor: "nvidia", architecture: "rtx4090", maxBufferSize: 24 * 1024 * 1024 * 1024 });
    const info = await detectGPU();
    expect(info.available).toBe(true);
    expect(info.webgpuSupported).toBe(true);
    expect(info.vendor).toBe("nvidia");
    expect(info.renderer).toBe("rtx4090");
    expect(info.memoryMB).toBe(24 * 1024);
  });

  it("适配器无 info/limits → unknown 兜底", async () => {
    const { detectGPU } = await freshEngine();
    mockAdapter({});
    const info = await detectGPU();
    expect(info.available).toBe(true);
    expect(info.vendor).toBe("unknown");
    expect(info.renderer).toBe("unknown");
    expect(info.memoryMB).toBe(0);
  });

  it("requestAdapter 抛错 → 不可用且不崩溃", async () => {
    const { detectGPU } = await freshEngine();
    mockAdapter({ throwOnRequest: true });
    const info = await detectGPU();
    expect(info.available).toBe(false);
  });

  it("结果缓存：第二次调用不再请求适配器", async () => {
    const { detectGPU } = await freshEngine();
    const req = mockAdapter({ maxBufferSize: 1024 * 1024 * 1024 });
    await detectGPU();
    await detectGPU();
    expect(req).toHaveBeenCalledTimes(1);
  });
});

// ============================================================
// Ollama 后端
// ============================================================

describe("OllamaBackend", () => {
  it("初始 idle 且 isReady，load 后 ready", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    expect(b.type).toBe("ollama");
    expect(b.status).toBe("idle");
    expect(b.isReady).toBe(true);
    await b.load("qwen2.5:7b");
    expect(b.status).toBe("ready");
  });

  it("非流式 generate：content/usage/latency", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ({ model: "qwen2.5:7b", message: { content: "你好" }, prompt_eval_count: 3, eval_count: 5 }),
    });
    const r = await b.generate([{ role: "user", content: "hi" }], { modelId: "qwen2.5:7b" } as never);
    expect(r.content).toBe("你好");
    expect(r.model).toBe("qwen2.5:7b");
    expect(r.finishReason).toBe("stop");
    expect(r.usage).toEqual({ promptTokens: 3, completionTokens: 5, totalTokens: 8 });
    expect(r.latencyMs).toBeGreaterThanOrEqual(0);
    expect(b.status).toBe("ready");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.model).toBe("qwen2.5:7b");
    expect(body.stream).toBe(false);
  });

  it("流式 generate：NDJSON 分片回调并拼接全文", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    const lines = [
      JSON.stringify({ message: { content: "你" } }),
      "not-json",
      JSON.stringify({ message: { content: "好" } }),
      JSON.stringify({ done: true }),
    ].join("\n");
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode(lines));
        c.close();
      },
    });
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, statusText: "OK", body: stream });
    const chunks: string[] = [];
    const r = await b.generate(
      [{ role: "user", content: "hi" }],
      { modelId: "qwen2.5:7b", onChunk: (t: string) => chunks.push(t) } as never,
    );
    expect(chunks).toEqual(["你", "好"]);
    expect(r.content).toBe("你好");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).stream).toBe(true);
  });

  it("HTTP 非 200 → 包装错误", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, statusText: "Internal Server Error" });
    await expect(b.generate([{ role: "user", content: "x" }], { modelId: "m" } as never))
      .rejects.toThrow("[OllamaBackend] Ollama 500: Internal Server Error");
    expect(b.status).toBe("error");
  });

  it("AbortError 原样上抛不包装", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    const abortErr = Object.assign(new Error("The operation was aborted"), { name: "AbortError" });
    fetchMock.mockRejectedValueOnce(abortErr);
    await expect(b.generate([{ role: "user", content: "x" }], { modelId: "m" } as never))
      .rejects.toBe(abortErr);
  });

  it("其他异常 → 包装为 [OllamaBackend]", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    fetchMock.mockRejectedValueOnce(new Error("boom"));
    await expect(b.generate([{ role: "user", content: "x" }], { modelId: "m" } as never))
      .rejects.toThrow("[OllamaBackend] boom");
  });

  it("abort 将 inferencing 状态复位为 ready，unload 归 idle", async () => {
    const { OllamaBackend } = await freshEngine();
    const b = new OllamaBackend();
    // 构造挂起请求以停留在 inferencing
    fetchMock.mockImplementationOnce(() => new Promise(() => undefined));
    const p = b.generate([{ role: "user", content: "x" }], { modelId: "m" } as never);
    await vi.waitFor(() => expect(b.status).toBe("inferencing"));
    b.abort();
    expect(b.status).toBe("ready");
    await b.unload();
    expect(b.status).toBe("idle");
    // 挂起的 generate 因 mock fetch 不响应 signal 而保持 pending，不在此断言其结局
    void p;
  });
});

// ============================================================
// WebGPU 后端
// ============================================================

describe("WebGPUBackend", () => {
  it("引擎未初始化直接 generate → 报错", async () => {
    const { WebGPUBackend } = await freshEngine();
    const b = new WebGPUBackend();
    expect(b.type).toBe("webgpu");
    expect(b.status).toBe("idle");
    await expect(b.generate([{ role: "user", content: "x" }], {} as never))
      .rejects.toThrow("引擎未初始化");
  });

  it("load 成功：进度回调阶段映射 + ready + loadedModel", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    let initCb: (p: { progress: number; text: string }) => void = () => undefined;
    createEngine.mockImplementationOnce(async (_id: string, opts: { initProgressCallback: (p: { progress: number; text: string }) => void }) => {
      initCb = opts.initProgressCallback;
      return { fake: "engine" };
    });
    const b = new WebGPUBackend();
    const events: Array<{ stage: string; progress: number }> = [];
    await b.load("SmolLM2", (p) => events.push({ stage: p.stage, progress: p.progress }));
    expect(b.status).toBe("ready");
    expect(b.loadedModel).toBe("SmolLM2");
    // 模拟 web-llm 进度：<1 → downloading，≥1 → loading
    initCb({ progress: 0.4, text: "下载中" });
    initCb({ progress: 1, text: "编译中" });
    // 实际顺序：load 自身 [loading, ready]，完成后模拟 web-llm 回调 [downloading, loading]
    expect(events.map((e) => e.stage)).toEqual(["loading", "ready", "downloading", "loading"]);
  });

  it("load 失败 → 状态归零并抛错", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockRejectedValueOnce(new Error("no gpu"));
    const b = new WebGPUBackend();
    await expect(b.load("SmolLM2")).rejects.toThrow("[WebGPUBackend] 模型加载失败: no gpu");
    expect(b.status).toBe("error");
    expect(b.loadedModel).toBeNull();
  });

  it("同一模型已 ready 时重复 load 直接返回", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockResolvedValue({ ok: true });
    const b = new WebGPUBackend();
    await b.load("m1");
    await b.load("m1");
    expect(createEngine).toHaveBeenCalledTimes(1);
  });

  it("流式 generate：delta 回调拼接", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockResolvedValue({
      chat: {
        completions: {
          create: async function* () {
            yield { choices: [{ delta: { content: "A" } }] };
            yield { choices: [{ delta: {} }] };
            yield { choices: [{ delta: { content: "B" } }] };
          },
        },
      },
    });
    const b = new WebGPUBackend();
    await b.load("m1");
    const chunks: string[] = [];
    const r = await b.generate([{ role: "user", content: "x" }], { onChunk: (t: string) => chunks.push(t) } as never);
    expect(chunks).toEqual(["A", "B"]);
    expect(r.content).toBe("AB");
    expect(r.model).toBe("m1");
    expect(r.id).toContain("webgpu-");
  });

  it("非流式 generate：取首个结果", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockResolvedValue({
      chat: {
        completions: {
          create: async function* () {
            yield { choices: [{ message: { content: "答案" } }] };
            yield { choices: [{ message: { content: "不应出现" } }] };
          },
        },
      },
    });
    const b = new WebGPUBackend();
    await b.load("m1");
    const r = await b.generate([{ role: "user", content: "x" }], {} as never);
    expect(r.content).toBe("答案");
  });

  it("generate 异常 → 包装 + status error", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockResolvedValue({
      chat: { completions: { create: async function* () { throw new Error("cuda oom"); } } },
    });
    const b = new WebGPUBackend();
    await b.load("m1");
    await expect(b.generate([{ role: "user", content: "x" }], {} as never))
      .rejects.toThrow("[WebGPUBackend] 推理失败: cuda oom");
    expect(b.status).toBe("error");
  });

  it("unload 调用引擎卸载并吞掉异常", async () => {
    const { WebGPUBackend } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    const unload = vi.fn(async () => {
      throw new Error("unload boom");
    });
    createEngine.mockResolvedValue({ unload });
    const b = new WebGPUBackend();
    await b.load("m1");
    await b.unload();
    expect(unload).toHaveBeenCalledTimes(1);
    expect(b.status).toBe("idle");
    expect(b.loadedModel).toBeNull();
    // 无引擎时 unload 直接归 idle
    await b.unload();
    expect(b.status).toBe("idle");
  });
});

// ============================================================
// 统一引擎 + 单例
// ============================================================

describe("InferenceEngine", () => {
  it("默认 ollama 后端，generate 路由 + 默认模型回退", async () => {
    const { InferenceEngine } = await freshEngine();
    const e = new InferenceEngine();
    expect(e.activeBackend).toBe("ollama");
    fetchMock.mockResolvedValueOnce({
      ok: true, status: 200, statusText: "OK",
      json: async () => ({ message: { content: "ok" } }),
    });
    const r = await e.generate([{ role: "user", content: "hi" }], { modelId: "qwen2.5:7b" });
    expect(r.content).toBe("ok");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.model).toBe("qwen2.5:7b");
  });

  it("切到 webgpu 未加载即推理 → 后端未就绪", async () => {
    const { InferenceEngine } = await freshEngine();
    const e = new InferenceEngine();
    await e.switchBackend("webgpu");
    expect(e.activeBackend).toBe("webgpu");
    await expect(e.generate([{ role: "user", content: "x" }], {})).rejects.toThrow("后端未就绪");
  });

  it("webgpu 就绪后路由到 WebGPU 后端", async () => {
    const { InferenceEngine } = await freshEngine();
    const webllm = await import("@mlc-ai/web-llm");
    const createEngine = webllm.CreateMLCEngine as ReturnType<typeof vi.fn>;
    createEngine.mockReset();
    createEngine.mockResolvedValue({
      chat: { completions: { create: async function* () { yield { choices: [{ message: { content: "gpu-ok" } }] }; } } },
    });
    const e = new InferenceEngine();
    await e.switchBackend("webgpu");
    await e.loadModel("m1");
    expect(e.webgpuModel).toBe("m1");
    const r = await e.generate([{ role: "user", content: "x" }], {});
    expect(r.content).toBe("gpu-ok");
  });

  it("ollama 后端 loadModel 为空操作", async () => {
    const { InferenceEngine } = await freshEngine();
    const e = new InferenceEngine();
    await e.loadModel("any");
    expect(e.getBackendStatus("ollama")).toBe("idle");
  });

  it("getStatus 汇总双后端状态", async () => {
    const { InferenceEngine } = await freshEngine();
    const e = new InferenceEngine();
    const s = e.getStatus();
    expect(s).toEqual({ activeBackend: "ollama", ollama: "idle", webgpu: "idle", webgpuModel: null });
    expect(e.getBackendStatus("webgpu")).toBe("idle");
  });

  it("getRecommendedModel：无 GPU → null；按显存推荐；显存未知选最大", async () => {
    const { InferenceEngine } = await freshEngine();
    const e = new InferenceEngine();
    // 显式清除前序用例残留在共享 navigator 上的 gpu（模块 reset 不清 navigator）
    Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true });
    expect(await e.getRecommendedModel()).toBeNull();

    const fresh = async () => {
      vi.resetModules();
      return import("../lib/inference-engine");
    };

    mockAdapter({ maxBufferSize: 2 * 1024 * 1024 * 1024 });
    const rec = await new (await fresh()).InferenceEngine().getRecommendedModel();
    expect(rec?.id).toBe("llama-3.2-1b"); // 2048MB 上限内最大

    mockAdapter({ maxBufferSize: 1 }); // memoryMB=0 → 无法判断选最大
    const mod3 = await fresh();
    expect((await new mod3.InferenceEngine().getRecommendedModel())?.id).toBe("phi-3.5-mini"); // 升序遍历取最后一个
  });

  it("abort/unloadAll 联动双后端；单例 get/reset", async () => {
    const mod = await freshEngine();
    const e1 = mod.getInferenceEngine();
    expect(mod.getInferenceEngine()).toBe(e1);
    e1.abort(); // 不崩溃即通过
    await e1.unloadAll();
    expect(e1.getStatus().ollama).toBe("idle");
    mod.resetInferenceEngine();
    const e2 = mod.getInferenceEngine();
    expect(e2).not.toBe(e1);
  });

  it("WEBGPU_PRESETS 预置模型完整性", async () => {
    const { WEBGPU_PRESETS } = await freshEngine();
    expect(WEBGPU_PRESETS).toHaveLength(5);
    expect(WEBGPU_PRESETS.map((p) => p.id)).toContain("qwen2-0.5b");
    expect(WEBGPU_PRESETS.every((p) => p.minMemoryMB > 0)).toBe(true);
  });
});
