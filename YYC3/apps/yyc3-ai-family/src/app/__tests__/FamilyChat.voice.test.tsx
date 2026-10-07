/**
 * @file: FamilyChat.voice.test.tsx
 * @description: E2 FamilyChat 语音集成测试 —— 麦克风按钮/聆听切换/问候 TTS 播报/播报开关
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [voice], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import React from "react";
import { Brain } from "lucide-react";

// 语音引擎 mock：vi.hoisted 保证提升安全；路径与 FamilyChat 的 import 解析一致（src/app/lib）
const mockEngine = vi.hoisted(() => {
  return {
    getState: vi.fn(() => "idle" as string),
    subscribe: vi.fn((cb: (s: string) => void) => {
      void cb;
      return vi.fn();
    }),
    capabilities: vi.fn(() => ({ stt: true, sttOnline: true, tts: true, adapterId: "webspeech" as string | null })),
    adapterLabel: "Web 语音（在线）",
    listen: vi.fn(),
    stopListening: vi.fn(),
    speak: vi.fn(),
    ttsEnabled: true,
    setTtsEnabled: vi.fn(),
  };
});

vi.mock("../lib/family-voice-engine", () => ({
  familyVoiceEngine: mockEngine,
}));

const mockNavigate = vi.fn();
vi.mock("react-router", () => ({ useNavigate: () => mockNavigate }));

vi.mock("../modules/ai-family/store", () => ({
  useFamilyMemberSlice: () => ({
    members: [
      { id: "navigator", name: "言启·千行", shortName: "千行", color: "#ffd700", icon: Brain },
    ],
  }),
}));

import { FamilyChat } from "../modules/ai-family/components/FamilyChat";

describe("FamilyChat · E2 语音管线（V1）", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      "yyc3:ai-family:memory:greeting_date",
      new Date().toISOString().slice(0, 10),
    ); // 默认关闭问候干扰
    cleanup();
    vi.clearAllMocks();
    mockEngine.ttsEnabled = true;
    mockEngine.capabilities.mockReturnValue({ stt: true, sttOnline: true, tts: true, adapterId: "webspeech" });
    mockEngine.getState.mockReturnValue("idle");
  });

  it("STT 可用时渲染麦克风按钮，点击进入聆听并回调 listen", () => {
    render(<FamilyChat />);
    fireEvent.click(screen.getByTestId("chat-voice"));
    expect(mockEngine.listen).toHaveBeenCalledTimes(1);
  });

  it("聆听中再点击 → stopListening", () => {
    mockEngine.getState.mockReturnValue("listening");
    render(<FamilyChat />);
    fireEvent.click(screen.getByTestId("chat-voice"));
    expect(mockEngine.stopListening).toHaveBeenCalled();
  });

  it("TTS 开关按钮切换 setTtsEnabled(false)", () => {
    render(<FamilyChat />);
    fireEvent.click(screen.getByTestId("chat-tts-toggle"));
    expect(mockEngine.setTtsEnabled).toHaveBeenCalledWith(false);
  });

  it("跨天晨间问候触发 TTS 播报（E1+E2 衔接）", () => {
    localStorage.setItem("yyc3:ai-family:memory:greeting_date", "2026-01-01");
    render(<FamilyChat />);
    expect(mockEngine.speak).toHaveBeenCalled();
    const spoken = mockEngine.speak.mock.calls[0][0] as string;
    expect(spoken).toContain("早安");
  });

  it("能力不可用时隐藏麦克风与开关按钮", () => {
    mockEngine.capabilities.mockReturnValue({ stt: false, sttOnline: false, tts: false, adapterId: null });
    render(<FamilyChat />);
    expect(screen.queryByTestId("chat-voice")).not.toBeInTheDocument();
    expect(screen.queryByTestId("chat-tts-toggle")).not.toBeInTheDocument();
  });
});
