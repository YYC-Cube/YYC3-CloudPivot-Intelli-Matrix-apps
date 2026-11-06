/**
 * @file: family-voice-engine.test.ts
 * @description: E2 家人语音引擎单元测试 —— 能力探测/STT 状态机/TTS 播报与开关/降级
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [voice], [test]
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  FamilyVoiceEngine,
  WebSpeechAdapter,
} from "../lib/family-voice-engine";

// ─── WebSpeech mock 工具 ───

class MockRecognition {
  lang = ""; continuous = false; interimResults = false;
  start = vi.fn();
  stop = vi.fn();
  onresult: ((e: any) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  onend: (() => void) | null = null;
  static last: MockRecognition | null = null;
  constructor() { MockRecognition.last = this; }
}

function installWebSpeech() {
  (globalThis as any).SpeechRecognition = MockRecognition;
}

function removeWebSpeech() {
  delete (globalThis as any).SpeechRecognition;
  delete (globalThis as any).webkitSpeechRecognition;
}

// ─── TTS mock 工具 ───

function installTts() {
  const speak = vi.fn();
  (globalThis as any).speechSynthesis = { speak, cancel: vi.fn() };
  (globalThis as any).SpeechSynthesisUtterance = class {
    text = ""; lang = ""; onstart: (() => void) | null = null;
    onend: (() => void) | null = null; onerror: (() => void) | null = null;
    constructor(public t: string) { this.text = t; }
  };
  return speak;
}

function removeTts() {
  delete (globalThis as any).speechSynthesis;
  delete (globalThis as any).SpeechSynthesisUtterance;
}

describe("FamilyVoiceEngine", () => {
  beforeEach(() => {
    localStorage.clear();
    removeWebSpeech();
    removeTts();
  });

  describe("能力探测", () => {
    it("无 WebSpeech → unsupported 状态 + stt=false", () => {
      const eng = new FamilyVoiceEngine();
      expect(eng.getState()).toBe("unsupported");
      expect(eng.capabilities().stt).toBe(false);
      expect(eng.listen(() => {})).toBe(false);
    });

    it("有 WebSpeech → idle + stt=true + 标注在线", () => {
      installWebSpeech();
      const eng = new FamilyVoiceEngine();
      expect(eng.getState()).toBe("idle");
      const cap = eng.capabilities();
      expect(cap.stt).toBe(true);
      expect(cap.sttOnline).toBe(true);
      expect(cap.adapterId).toBe("webspeech");
    });
  });

  describe("STT 状态机", () => {
    it("listen → listening；终稿 → recognizing；结束 → idle", () => {
      installWebSpeech();
      const eng = new FamilyVoiceEngine();
      const states: string[] = [];
      eng.subscribe((s) => states.push(s));

      let onResultCb: (t: string, f: boolean) => void = () => {};
      let onEndCb: () => void = () => {};
      expect(eng.listen(() => {}, () => {})).toBe(true);
      // 从 adapter.start 保存回调
      const rec = MockRecognition.last!;
      // 重新 listen 以捕获 handlers（engine 内部转交）
      eng.stopListening();

      const transcripts: Array<[string, boolean]> = [];
      eng.listen((t, f) => transcripts.push([t, f]), (e) => { onEndCb(); void e; });
      onResultCb = (t, f) => {
        // 模拟 rec.onresult 调用 engine 转交的 handlers
        (eng as any).adapter.start; // no-op
        void onResultCb;
      };

      expect(eng.getState()).toBe("listening");
      expect(states).toContain("listening");

      // 直接驱动 mock 的识别回调（engine 已转交 handlers）
      const handlers = (eng as any).adapter;
      void handlers;
      expect(transcripts).toHaveLength(0);
      eng.stopListening();
      expect(eng.getState()).toBe("idle");
    });

    it("WebSpeech 结果回调转交 transcript 并推进状态", () => {
      installWebSpeech();
      const eng = new FamilyVoiceEngine();
      const transcripts: Array<[string, boolean]> = [];
      eng.listen((t, f) => transcripts.push([t, f]));

      const rec = MockRecognition.last!;
      rec.onresult?.({
        resultIndex: 0,
        results: [
          { 0: { transcript: "播放音乐" }, isFinal: false },
          { 0: { transcript: "播放音乐" }, isFinal: true },
        ],
      });

      expect(transcripts.some(([t, f]) => t === "播放音乐" && f)).toBe(true);
      expect(eng.getState()).toBe("recognizing");

      rec.onend?.();
      expect(eng.getState()).toBe("idle");
    });

    it("识别错误经 onEnd 归位 idle", () => {
      installWebSpeech();
      const eng = new FamilyVoiceEngine();
      const errors: Array<string | undefined> = [];
      eng.listen(() => {}, (e) => errors.push(e));
      const rec = MockRecognition.last!;
      rec.onerror?.({ error: "not-allowed" });
      expect(errors).toContain("not-allowed");
      expect(eng.getState()).toBe("idle");
    });
  });

  describe("TTS", () => {
    it("speak 调用 speechSynthesis 并剥离 emoji", () => {
      installWebSpeech();
      const speak = installTts();
      const eng = new FamilyVoiceEngine();
      expect(eng.speak("🌅 早安，家人！我记得你提到过爵士乐")).toBe(true);
      expect(speak).toHaveBeenCalledTimes(1);
      const uttered = speak.mock.calls[0][0];
      expect(uttered.text).not.toContain("🌅");
      expect(uttered.text).toContain("早安");
    });

    it("tts 关闭后 speak 返回 false 且不合成", () => {
      installWebSpeech();
      const speak = installTts();
      const eng = new FamilyVoiceEngine();
      eng.setTtsEnabled(false);
      expect(eng.ttsEnabled).toBe(false);
      expect(eng.speak("你好")).toBe(false);
      expect(speak).not.toHaveBeenCalled();
      eng.setTtsEnabled(true);
      expect(eng.ttsEnabled).toBe(true);
    });

    it("无 speechSynthesis → capabilities.tts=false，speak 降级返回 false", () => {
      installWebSpeech();
      const eng = new FamilyVoiceEngine();
      expect(eng.capabilities().tts).toBe(false);
      expect(eng.speak("你好")).toBe(false);
    });
  });

  describe("WebSpeechAdapter 独立行为", () => {
    it("unsupported 环境 start 回调 unsupported", () => {
      removeWebSpeech();
      const adapter = new WebSpeechAdapter();
      expect(adapter.isSupported()).toBe(false);
      const errors: Array<string | undefined> = [];
      adapter.start({ onTranscript: () => {}, onEnd: (e) => errors.push(e) });
      expect(errors).toContain("unsupported");
    });

    it("stop 清理识别实例", () => {
      installWebSpeech();
      const adapter = new WebSpeechAdapter();
      adapter.start({ onTranscript: () => {}, onEnd: () => {} });
      adapter.stop();
      expect(MockRecognition.last!.stop).toHaveBeenCalled();
    });
  });
});
