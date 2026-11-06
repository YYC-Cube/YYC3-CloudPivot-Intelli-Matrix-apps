/**
 * @file: whisper-worker.ts
 * @description: E2-V2 Whisper 本地转写 Worker —— Transformers.js 懒加载 pipeline（WebGPU→WASM 降级），全离线推理
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [whisper], [worker]
 * @trace_id: YYC3-aifamily-whisper-worker-20261006-001
 *
 * 消息协议：
 *   ← { type: "transcribe", audio: Float32Array }   16kHz 单声道 PCM
 *   → { type: "ready", device }                      模型就绪（首次转写前加载）
 *   → { type: "transcript", text }                   转写结果
 *   → { type: "error", message }                     加载/推理失败
 *
 * 说明：模型（onnx-community/whisper-base，q8 量化 ~40MB）经浏览器 Cache 缓存，首载后离线可用。
 */

export type WorkerRequest = { type: "transcribe"; audio: Float32Array };
export type WorkerResponse =
  | { type: "ready"; device: string }
  | { type: "transcript"; text: string }
  | { type: "error"; message: string };

let pipelineFn: ((audio: Float32Array, opts?: Record<string, unknown>) => Promise<{ text: string }>) | null = null;
let currentDevice = "wasm";
let loading: Promise<void> | null = null;

/** 懒加载 ASR pipeline：WebGPU 优先，失败降级 WASM */
async function ensurePipeline(): Promise<void> {
  if (pipelineFn) { return; }
  if (loading) { return loading; }

  loading = (async () => {
    // 运行时懒加载：仅在 Worker 内引入，不进主包
    const mod: any = await import("@huggingface/transformers");
    mod.env.allowLocalModels = false;

    const hasWebGPU = typeof (globalThis as any).navigator?.gpu !== "undefined";
    const attempts: Array<{ device: "webgpu" | "wasm"; dtype: string }> = hasWebGPU
      ? [{ device: "webgpu", dtype: "fp32" }, { device: "wasm", dtype: "q8" }]
      : [{ device: "wasm", dtype: "q8" }];

    let lastErr: unknown = null;
    for (const attempt of attempts) {
      try {
        const pipe = await mod.pipeline("automatic-speech-recognition", "onnx-community/whisper-base", {
          device: attempt.device,
          dtype: attempt.dtype,
        });
        pipelineFn = (audio: Float32Array, opts?: Record<string, unknown>) =>
          pipe(audio, { language: "zh", task: "transcribe", return_timestamps: false, ...opts });
        currentDevice = attempt.device;
        (self as unknown as Worker).postMessage({ type: "ready", device: currentDevice } satisfies WorkerResponse);
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr ?? new Error("pipeline-load-failed");
  })();

  try {
    await loading;
  } catch (err: any) {
    loading = null;
    (self as unknown as Worker).postMessage({ type: "error", message: err?.message ?? "load-failed" } satisfies WorkerResponse);
  }
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  if (e.data?.type !== "transcribe") { return; }
  try {
    await ensurePipeline();
    if (!pipelineFn) {
      (self as unknown as Worker).postMessage({ type: "error", message: "pipeline-unavailable" } satisfies WorkerResponse);
      return;
    }
    const out = await pipelineFn(e.data.audio);
    (self as unknown as Worker).postMessage({ type: "transcript", text: (out?.text ?? "").trim() } satisfies WorkerResponse);
  } catch (err: any) {
    (self as unknown as Worker).postMessage({ type: "error", message: err?.message ?? "transcribe-failed" } satisfies WorkerResponse);
  }
};
