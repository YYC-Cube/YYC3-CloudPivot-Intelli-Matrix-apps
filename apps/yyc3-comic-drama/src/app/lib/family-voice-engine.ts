/**
 * @file: family-voice-engine.ts
 * @description: E2 家人语音引擎 —— 统一 STT/TTS 入口（V1 WebSpeech 即时层；V2 Whisper Worker / V3 whisper.cpp 侧车为后续适配器）
 *               状态机：idle / listening / recognizing / speaking / unsupported；三级降级链见 E2 实施方案。
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [voice], [engine]
 * @trace_id: YYC3-aifamily-voice-engine-20261006-001
 *
 * @brief: listen() → transcript → VoiceCommandParser；speak(text) → speechSynthesis
 * @details:
 * - V1 WebSpeechAdapter：webkitSpeechRecognition（Chromium，联网语音，UI 需标注"在线"）
 * - TTS：speechSynthesis（系统本地音色）；开关持久化 yyc3:comic-drama:voice:tts_enabled
 * - 零硬编码云 key；jsdom/无 API 环境自动降级 unsupported
 */

// ============================================================
// Types
// ============================================================

export type VoiceEngineState =
  | "idle"
  | "listening"
  | "recognizing"
  | "speaking"
  | "unsupported";

export interface VoiceAdapter {
  id: "webspeech" | "whisper-worker" | "whisper-sidecar";
  /** 展示名 */
  label: string;
  /** 是否依赖网络（V1 的 Chromium 语音为在线服务，V2/V3 为 false） */
  online: boolean;
  isSupported(): boolean;
  start(handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onEnd: (error?: string) => void;
  }): void;
  stop(): void;
}

export interface VoiceCapabilities {
  stt: boolean;
  /** STT 是否走在线服务（V1=true） */
  sttOnline: boolean;
  tts: boolean;
  adapterId: string | null;
}

// ============================================================
// V1 Adapter — Web Speech API
// ============================================================

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = globalThis as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class WebSpeechAdapter implements VoiceAdapter {
  id = "webspeech" as const;
  label = "Web 语音（在线）";
  online = true;
  private rec: SpeechRecognitionLike | null = null;

  isSupported(): boolean {
    return getRecognitionCtor() !== null;
  }

  start(handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onEnd: (error?: string) => void;
  }): void {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      handlers.onEnd("unsupported");
      return;
    }
    const rec = new Ctor();
    rec.lang = "zh-CN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalText += r[0].transcript;
        } else {
          interimText += r[0].transcript;
        }
      }
      if (finalText) {
        handlers.onTranscript(finalText.trim(), true);
      } else if (interimText) {
        handlers.onTranscript(interimText.trim(), false);
      }
    };
    rec.onerror = (e: any) => {
      handlers.onEnd(e?.error ?? "speech-error");
    };
    rec.onend = () => {
      handlers.onEnd();
    };
    this.rec = rec;
    rec.start();
  }

  stop(): void {
    try {
      this.rec?.stop();
    } catch {
      // 已停止/未启动时静默
    }
    this.rec = null;
  }
}

// ============================================================
// V2 Adapter — Whisper Worker（Transformers.js 本地推理，全离线）
// ============================================================

export class WhisperWorkerAdapter implements VoiceAdapter {
  id = "whisper-worker" as const;
  label = "Whisper 本地";
  online = false;
  private worker: Worker | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onEnd: (error?: string) => void;
  } | null = null;

  isSupported(): boolean {
    // 需要模块 Worker + MediaRecorder（jsdom 均无 → 自动回退 V1）
    return typeof Worker !== "undefined" && typeof MediaRecorder !== "undefined";
  }

  /** 按住说话：开始录音；stop() 后解码→送 Worker 转写→终稿回调 */
  start(handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onEnd: (error?: string) => void;
  }): void {
    this.handlers = handlers;
    const md = (navigator as any).mediaDevices;
    if (!md?.getUserMedia) {
      handlers.onEnd("media-devices-unavailable");
      return;
    }
    md.getUserMedia({ audio: true })
      .then((stream: MediaStream) => {
        this.chunks = [];
        this.recorder = new MediaRecorder(stream);
        this.recorder.ondataavailable = (e: BlobEvent) => {
          if (e.data.size > 0) { this.chunks.push(e.data); }
        };
        this.recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          this.transcribeChunks();
        };
        this.recorder.start();
      })
      .catch((err: any) => handlers.onEnd(err?.message ?? "mic-denied"));
  }

  /** 停止录音并触发转写 */
  stop(): void {
    try {
      if (this.recorder && this.recorder.state !== "inactive") {
        this.recorder.stop();
      }
    } catch {
      // 静默
    }
  }

  /** 录音块 → 16kHz PCM → Worker 转写 */
  private async transcribeChunks(): Promise<void> {
    const handlers = this.handlers;
    if (!handlers) { return; }
    try {
      this.ensureWorker();
      const blob = new Blob(this.chunks, { type: this.recorder?.mimeType || "audio/webm" });
      const arrayBuf = await blob.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      await ctx.close();
      // 重采样至 16kHz 单声道
      const pcm = await this.resampleTo16k(decoded);
      this.worker!.postMessage({ type: "transcribe", audio: pcm });
    } catch (err: any) {
      handlers.onEnd(err?.message ?? "decode-failed");
    }
  }

  private async resampleTo16k(decoded: AudioBuffer): Promise<Float32Array> {
    const targetRate = 16000;
    if (decoded.sampleRate === targetRate) {
      return decoded.getChannelData(0);
    }
    const OfflineCtx = (globalThis as any).OfflineAudioContext;
    const offline = new OfflineCtx(1, Math.ceil(decoded.duration * targetRate), targetRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  }

  private ensureWorker(): void {
    if (this.worker) { return; }
    this.worker = new Worker(new URL("../workers/whisper-worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (e: MessageEvent) => {
      const msg = e.data;
      const handlers = this.handlers;
      if (!handlers) { return; }
      if (msg?.type === "transcript") {
        handlers.onTranscript(msg.text, true);
        handlers.onEnd();
      } else if (msg?.type === "error") {
        handlers.onEnd(msg.message);
      }
      // "ready" 由引擎内部消费（无需打扰调用方）
    };
    this.worker.onerror = () => {
      this.handlers?.onEnd("worker-error");
    };
  }

  /** 供状态卡显示模型设备（ready 消息后更新） */
  lastDevice = "";
}

// ============================================================
// Engine
// ============================================================

const TTS_TOGGLE_KEY = "yyc3:comic-drama:voice:tts_enabled";

export class FamilyVoiceEngine {
  private adapter: VoiceAdapter | null;
  private state: VoiceEngineState = "idle";
  private subscribers = new Set<(s: VoiceEngineState) => void>();

  constructor(adapter?: VoiceAdapter) {
    // 默认链：V2 Whisper 本地（离线优先）→ V1 WebSpeech（在线）→ 无
    const chosen = adapter ?? [new WhisperWorkerAdapter(), new WebSpeechAdapter()].find((a) => a.isSupported()) ?? null;
    this.adapter = chosen && chosen.isSupported() ? chosen : null;
    if (!this.adapter) {
      this.state = "unsupported";
    }
  }

  /** 运行时切换适配器（状态卡 V1/V2 切换） */
  setAdapter(a: VoiceAdapter): void {
    this.stopListening();
    this.stopSpeaking();
    this.adapter = a.isSupported() ? a : null;
    this.setState(this.adapter ? "idle" : "unsupported");
  }

  /** 枚举可切换的适配器（含当前未激活者） */
  availableAdapters(): Array<{ adapter: VoiceAdapter; active: boolean; supported: boolean }> {
    const all: VoiceAdapter[] = [new WhisperWorkerAdapter(), new WebSpeechAdapter()];
    return all.map((a) => ({ adapter: a, active: a.id === this.adapter?.id, supported: a.isSupported() }));
  }

  /** 直接按 id 切换（状态卡便捷方法） */
  switchTo(id: VoiceAdapter["id"]): boolean {
    const found = this.availableAdapters().find((x) => x.adapter.id === id);
    if (!found || !found.supported) { return false; }
    this.setAdapter(found.adapter);
    return true;
  }

  // ── 能力 ──

  capabilities(): VoiceCapabilities {
    return {
      stt: this.adapter !== null,
      sttOnline: this.adapter?.online ?? false,
      tts: typeof globalThis.speechSynthesis !== "undefined"
        && typeof (globalThis as any).SpeechSynthesisUtterance !== "undefined",
      adapterId: this.adapter?.id ?? null,
    };
  }

  get adapterLabel(): string {
    return this.adapter?.label ?? "不可用";
  }

  // ── 状态订阅 ──

  getState(): VoiceEngineState {
    return this.state;
  }

  subscribe(cb: (s: VoiceEngineState) => void): () => void {
    this.subscribers.add(cb);
    return () => this.subscribers.delete(cb);
  }

  private setState(s: VoiceEngineState): void {
    this.state = s;
    this.subscribers.forEach((cb) => cb(s));
  }

  // ── STT ──

  /** 开始聆听；返回 false 表示不支持或状态机不允许 */
  listen(onTranscript: (text: string, isFinal: boolean) => void, onDone?: (error?: string) => void): boolean {
    if (!this.adapter || this.state === "listening" || this.state === "recognizing") {
      return false;
    }
    this.setState("listening");
    this.adapter.start({
      onTranscript: (text, isFinal) => {
        if (isFinal) {
          this.setState("recognizing");
        }
        onTranscript(text, isFinal);
      },
      onEnd: (error) => {
        this.setState("idle");
        onDone?.(error);
      },
    });
    return true;
  }

  stopListening(): void {
    this.adapter?.stop();
    if (this.state === "listening" || this.state === "recognizing") {
      this.setState("idle");
    }
  }

  // ── TTS ──

  get ttsEnabled(): boolean {
    try {
      return localStorage.getItem(TTS_TOGGLE_KEY) !== "off";
    } catch {
      return true;
    }
  }

  setTtsEnabled(on: boolean): void {
    try {
      localStorage.setItem(TTS_TOGGLE_KEY, on ? "on" : "off");
    } catch {
      // 忽略持久化失败
    }
  }

  /** 合成播报；返回 false 表示 TTS 不可用或已关闭（剥离 emoji 后播报） */
  speak(text: string, onEnd?: () => void): boolean {
    const cap = this.capabilities();
    if (!cap.tts || !this.ttsEnabled || !text) {
      onEnd?.();
      return false;
    }
    const synth = globalThis.speechSynthesis;
    const Utterance = (globalThis as any).SpeechSynthesisUtterance;
    // 剥离 emoji/符号，仅保留可读文本
    const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
    if (!clean) {
      onEnd?.();
      return false;
    }
    const u = new Utterance(clean);
    u.lang = "zh-CN";
    u.onstart = () => this.setState("speaking");
    u.onend = () => {
      this.setState("idle");
      onEnd?.();
    };
    u.onerror = () => {
      this.setState("idle");
      onEnd?.();
    };
    try {
      synth.cancel();
      synth.speak(u);
      return true;
    } catch {
      this.setState("idle");
      onEnd?.();
      return false;
    }
  }

  stopSpeaking(): void {
    try {
      globalThis.speechSynthesis?.cancel();
    } catch {
      // 静默
    }
    if (this.state === "speaking") {
      this.setState("idle");
    }
  }
}

/** 应用级默认实例（FamilyChat / VoiceSystem 共用） */
export const familyVoiceEngine = new FamilyVoiceEngine();
