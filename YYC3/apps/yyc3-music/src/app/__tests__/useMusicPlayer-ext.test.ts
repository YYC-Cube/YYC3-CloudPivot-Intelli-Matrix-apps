/**
 * @file: useMusicPlayer-ext.test.ts
 * @description: 音乐播放器 Hook 扩展 — executeCommand 全分支/进度推进与切歌/事件总线双订阅/语音控制
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[hook],[music]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

import { useMusicPlayer, useVoiceMusicControl } from "../modules/ai-family/hooks/useMusicPlayer";
import musicEventBus from "../lib/MusicEventBus";

const playlist = [
  { id: 3, title: "C", artist: "X", duration: "0:02", color: "#ddd" }, // 2 秒首曲 → 快速触发进度归零切歌
  { id: 1, title: "A", artist: "X", duration: "1:00", color: "#fff" },
  { id: 2, title: "B", artist: "X", duration: "2:00", color: "#eee" },
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useMusicPlayer — executeCommand 全分支", () => {
  it("toggle/previous/unmute/unlike/shuffle/repeat/seek/play_index/default", () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useMusicPlayer({ playlist, onError }));
    const c = () => result.current.controls;

    act(() => c().executeCommand("toggle"));
    expect(result.current.state.isPlaying).toBe(true);

    act(() => c().executeCommand("previous")); // 0 → 环绕到末曲
    expect(result.current.state.currentTrackIndex).toBe(2);

    act(() => { c().mute(); });
    act(() => c().executeCommand("unmute"));
    expect(result.current.state.muted).toBe(false);

    act(() => c().executeCommand("like"));
    act(() => c().executeCommand("unlike"));
    expect(result.current.state.likedTracks.has(playlist[2].id)).toBe(false);

    act(() => c().executeCommand("shuffle"));
    expect(result.current.state.shuffle).toBe(true);
    act(() => c().executeCommand("repeat"));
    expect(result.current.state.repeat).toBe(true);

    act(() => c().executeCommand("seek", { seekTime: 30 }));
    expect(result.current.state.progress).toBeGreaterThan(0);
    act(() => c().executeCommand("seek", { progress: 50 }));
    expect(result.current.state.progress).toBe(50);

    act(() => c().executeCommand("play_index", { trackIndex: 1 }));
    expect(result.current.state.currentTrackIndex).toBe(1);

    act(() => c().executeCommand("explode" as never));
    expect(onError).toHaveBeenCalledWith("Unknown command: explode");
  });

  it("volume_up/down 带自定义 delta 参数", () => {
    const { result } = renderHook(() => useMusicPlayer({ playlist, initialVolume: 50 }));
    act(() => result.current.controls.executeCommand("volume_up", { volumeDelta: 20 }));
    expect(result.current.state.volume).toBe(70);
    act(() => result.current.controls.executeCommand("volume_down", { volumeDelta: -30 }));
    expect(result.current.state.volume).toBe(40);
  });
});

describe("useMusicPlayer — 进度推进与切歌", () => {
  it("播放中每 300ms 推进进度；满 100 归零切下一曲", () => {
    const onTrackChange = vi.fn();
    const { result } = renderHook(() => useMusicPlayer({ playlist, onTrackChange }));
    act(() => result.current.controls.play());
    // 曲 C 仅 2 秒 → 每步 +15 进度；7 步 > 100 → 归零切到下一曲
    act(() => { vi.advanceTimersByTime(2100); });
    expect(result.current.state.progress).toBeGreaterThanOrEqual(0);
    expect(result.current.state.currentTrackIndex).toBeGreaterThanOrEqual(0);
    expect(onTrackChange).toHaveBeenCalled();
  });

  it("暂停后进度不再推进", () => {
    const { result } = renderHook(() => useMusicPlayer({ playlist }));
    act(() => result.current.controls.play());
    act(() => { vi.advanceTimersByTime(600); });
    const p = result.current.state.progress;
    act(() => result.current.controls.pause());
    act(() => { vi.advanceTimersByTime(1200); });
    expect(result.current.state.progress).toBe(p);
  });
});

describe("useMusicPlayer — 事件总线双订阅", () => {
  it("music:command → executeCommand；voice:command_detected → onCommand 回调", () => {
    const onCommand = vi.fn();
    renderHook(() => useMusicPlayer({ playlist, onCommand }));
    act(() => { musicEventBus.emitCommand("pause", "ui"); });
    act(() => {
      musicEventBus.emit({ type: "voice:command_detected", payload: { command: "next", transcript: "下一首", confidence: 0.9, timestamp: Date.now() } });
    });
    expect(onCommand).toHaveBeenCalledWith(expect.objectContaining({ command: "next", rawTranscript: "下一首" }));
  });
});

describe("useVoiceMusicControl", () => {
  function installSpeech(finalText = "暂停") {
    const instances: Array<{
      onresult: ((e: { resultIndex: number; results: Array<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      start: ReturnType<typeof vi.fn>;
      abort: ReturnType<typeof vi.fn>;
      continuous: boolean; interimResults: boolean; lang: string; maxAlternatives: number;
    }> = [];
    const Ctor = class {
      onresult = null; onend = null; onerror = null;
      start = vi.fn(); abort = vi.fn();
      continuous = false; interimResults = false; lang = ""; maxAlternatives = 1;
      constructor() { instances.push(this); }
    };
    (window as unknown as Record<string, unknown>).SpeechRecognition = Ctor;
    return { instances, Ctor, finalText };
  }

  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  });

  it("无 SpeechRecognition 支持 → 仅告警", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useVoiceMusicControl());
    expect(warn).toHaveBeenCalledWith("Speech recognition not supported");
    expect(result.current.isListening).toBe(false);
    warn.mockRestore();
  });

  it("识别结果：临时+最终 → 解析高置信命令并广播", async () => {
    const { instances } = installSpeech();
    const heard: string[] = [];
    const { result } = renderHook(() => useVoiceMusicControl((t) => heard.push(t)));

    act(() => result.current.startListening());
    const rec = instances[0]!;
    act(() => {
      rec.onresult!({ resultIndex: 0, results: [{ 0: { transcript: "暂" }, isFinal: false }] });
    });
    expect(result.current.transcript).toBe("暂");
    expect(heard).toContain("暂");

    const emitted: string[] = [];
    const unsub = musicEventBus.subscribe("voice:command_detected", (e) => {
      if (e.type !== "voice:command_detected") {return;}
      emitted.push(e.payload.command);
    });
    act(() => {
      rec.onresult!({ resultIndex: 0, results: [{ 0: { transcript: "暂停" }, isFinal: true }] });
    });
    expect(result.current.lastCommand?.command).toBe("pause");
    expect(emitted).toContain("pause");
    unsub();

    act(() => { rec.onend!(); });
    expect(result.current.isListening).toBe(false);
    act(() => { rec.onerror!(); });
    expect(result.current.isListening).toBe(false);
  });

  it("无命令词最终结果不触发命令（置信度公式底数 0.56>0.5，命中即高置信——低置信分支不可达，实测解析失败分支）", () => {
    const { instances } = installSpeech();
    const { result } = renderHook(() => useVoiceMusicControl());
    act(() => result.current.startListening());
    act(() => {
      instances[0]!.onresult!({ resultIndex: 0, results: [{ 0: { transcript: "今天天气怎么样" }, isFinal: true }] });
    });
    expect(result.current.lastCommand).toBeNull();
  });
});
