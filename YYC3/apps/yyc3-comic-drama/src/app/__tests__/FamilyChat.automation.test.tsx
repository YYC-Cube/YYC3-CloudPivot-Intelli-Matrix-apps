/**
 * @file: FamilyChat.automation.test.tsx
 * @description: E3 FamilyChat 自动化集成测试 —— 关键词触发进消息流/记忆触发/TTS 标记动作
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e3], [automation], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import React from "react";
import { Brain } from "lucide-react";

const mockNavigate = vi.fn();
vi.mock("react-router", () => ({ useNavigate: () => mockNavigate }));

// 语音引擎 mock（隔离 E2）
const mockEngine = vi.hoisted(() => ({
  getState: vi.fn(() => "idle"),
  subscribe: vi.fn(() => vi.fn()),
  capabilities: vi.fn(() => ({ stt: false, sttOnline: false, tts: false, adapterId: null })),
  adapterLabel: "不可用",
  listen: vi.fn(),
  stopListening: vi.fn(),
  speak: vi.fn(),
  ttsEnabled: true,
  setTtsEnabled: vi.fn(),
}));
vi.mock("../lib/family-voice-engine", () => ({ familyVoiceEngine: mockEngine }));

vi.mock("../modules/ai-family/store", () => ({
  useFamilyMemberSlice: () => ({
    members: [
      { id: "prophet", name: "预见·先知", shortName: "先知", color: "#00ff88", icon: Brain },
      { id: "navigator", name: "言启·千行", shortName: "千行", color: "#ffd700", icon: Brain },
    ],
  }),
}));

import { FamilyChat } from "../modules/ai-family/components/FamilyChat";
import { FamilyAutomationEngine } from "../lib/family-automation-engine";

function setup() {
  const eng = new FamilyAutomationEngine({ storageKey: "yyc3:comic-drama:automation:v1" });
  const send = (text: string) => {
    const input = screen.getByPlaceholderText(/和家人说点什么/);
    fireEvent.change(input, { target: { value: text } });
    fireEvent.click(screen.getByTestId("chat-send"));
  };
  return { eng, send };
}

describe("FamilyChat · E3 家族自动化", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("yyc3:comic-drama:memory:greeting_date", new Date().toISOString().slice(0, 10));
    cleanup();
    vi.clearAllMocks();
  });

  it("关键词规则：聊天含关键词 → 家人消息进入消息流", () => {
    const { eng, send } = setup();
    eng.add({ enabled: true, trigger: { type: "keyword", keyword: "天气" }, actorId: "prophet", template: "先知为您播报今日天气", speak: false });

    render(<FamilyChat />);
    send("今天天气怎么样");

    expect(screen.getByText("先知为您播报今日天气")).toBeInTheDocument();
  });

  it("记忆触发：发送含偏好消息 → 记忆规则产出确认", () => {
    const { eng, send } = setup();
    eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "navigator", template: "千行已把新偏好写进家庭记忆", speak: false });

    render(<FamilyChat />);
    send("我最喜欢古典音乐");

    expect(screen.getByText(/已记住/)).toBeInTheDocument();
    expect(screen.getByText("千行已把新偏好写进家庭记忆")).toBeInTheDocument();
  });

  it("停用规则不触发", () => {
    const { eng, send } = setup();
    eng.add({ enabled: false, trigger: { type: "keyword", keyword: "天气" }, actorId: "prophet", template: "不应出现", speak: false });

    render(<FamilyChat />);
    send("天气不错");

    expect(screen.queryByText("不应出现")).not.toBeInTheDocument();
  });

  it("speak=true 的动作触发语音播报（E2 衔接）", () => {
    const { eng, send } = setup();
    eng.add({ enabled: true, trigger: { type: "keyword", keyword: "晚安" }, actorId: "navigator", template: "晚安，好梦", speak: true });

    render(<FamilyChat />);
    send("我该说晚安了");

    expect(screen.getByText("晚安，好梦")).toBeInTheDocument();
    expect(mockEngine.speak).toHaveBeenCalledWith("晚安，好梦");
  });
});
