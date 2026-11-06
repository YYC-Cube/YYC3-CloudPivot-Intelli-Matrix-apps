/**
 * @file: family-voice-engine.v2.test.ts
 * @description: E2-V2 Whisper 本地适配器测试 —— 适配器链优先级/运行时切换/能力翻转/jsdom 回退
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [whisper], [test]
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  FamilyVoiceEngine,
  WhisperWorkerAdapter,
  WebSpeechAdapter,
  type VoiceAdapter,
} from "../lib/family-voice-engine";

// ─── 可开关的 Worker/MediaRecorder stub（jsdom 默认无）───

class StubWorker {
  static last: StubWorker | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  postMessage = vi.fn();
  constructor(public url: string | URL, public opts?: any) { StubWorker.last = this; }
}

class StubMediaRecorder {
  static last: StubMediaRecorder | null = null;
  state = "recording";
  mimeType = "audio/webm";
  ondataavailable: ((e: any) => void) | null = null;
  onstop: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => { this.onstop?.(); });
}

function installWorkerSupport() {
  (globalThis as any).Worker = StubWorker;
  (globalThis as any).MediaRecorder = StubMediaRecorder;
}

function removeWorkerSupport() {
  delete (globalThis as any).Worker;
  delete (globalThis as any).MediaRecorder;
}

/** 恒支持/恒不支持的测试适配器 */
function fakeAdapter(id: string, supported: boolean, online = false): VoiceAdapter {
  return {
    id: id as any,
    label: id,
    online,
    isSupported: () => supported,
    start: () => {},
    stop: () => {},
  };
}

describe("E2-V2 Whisper 本地适配器", () => {
  beforeEach(() => {
    removeWorkerSupport();
    localStorage.clear();
  });

  it("jsdom（无 Worker/MediaRecorder）→ V2 不支持，默认链回退 V1 或 unsupported", () => {
    const eng = new FamilyVoiceEngine();
    // 无 WebSpeech 时整体 unsupported；有 WebSpeech 时回退 V1 —— 两者都不是 whisper-worker
    expect(eng.capabilities().adapterId).not.toBe("whisper-worker");
  });

  it("Worker 可用 → 默认链选中 V2（离线优先），sttOnline=false", () => {
    installWorkerSupport();
    const eng = new FamilyVoiceEngine();
    expect(eng.capabilities().adapterId).toBe("whisper-worker");
    expect(eng.capabilities().sttOnline).toBe(false);
    expect(eng.adapterLabel).toBe("Whisper 本地");
  });

  it("switchTo 在 V2/V1 间切换并翻转 sttOnline", () => {
    installWorkerSupport();
    (globalThis as any).SpeechRecognition = class {};
    const eng = new FamilyVoiceEngine();
    expect(eng.capabilities().adapterId).toBe("whisper-worker");

    expect(eng.switchTo("webspeech")).toBe(true);
    expect(eng.capabilities().adapterId).toBe("webspeech");
    expect(eng.capabilities().sttOnline).toBe(true);

    expect(eng.switchTo("whisper-worker")).toBe(true);
    expect(eng.capabilities().sttOnline).toBe(false);

    // 不存在的 id → false 且不变
    expect(eng.switchTo("nope" as any)).toBe(false);
    expect(eng.capabilities().adapterId).toBe("whisper-worker");
  });

  it("availableAdapters 枚举含两个适配器及支持/激活标记", () => {
    installWorkerSupport();
    const eng = new FamilyVoiceEngine();
    const list = eng.availableAdapters();
    expect(list.map((x) => x.adapter.id).sort()).toEqual(["webspeech", "whisper-worker"]);
    expect(list.find((x) => x.adapter.id === "whisper-worker")!.active).toBe(true);
    expect(list.find((x) => x.adapter.id === "webspeech")!.supported).toBe(true);
  });

  it("显式注入优先级最高：注入 V1 即使 V2 可用", () => {
    installWorkerSupport();
    const eng = new FamilyVoiceEngine(new WebSpeechAdapter());
    expect(eng.capabilities().adapterId).toBe("webspeech");
  });

  it("V2 优先于 V1：两者都支持时选 Whisper（离线优先）", () => {
    installWorkerSupport();
    const eng = new FamilyVoiceEngine();
    expect(eng.capabilities().adapterId).toBe("whisper-worker");
  });

  it("WhisperWorkerAdapter 独立实例：环境不支持时 start 报 media-devices-unavailable 之前的 isSupported=false", () => {
    removeWorkerSupport();
    const adapter = new WhisperWorkerAdapter();
    expect(adapter.isSupported()).toBe(false);
    expect(adapter.online).toBe(false);
  });
});
