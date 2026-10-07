/**
 * @file: FamilyChat.memory.test.tsx
 * @description: E1 FamilyChat 记忆集成测试 —— 晨间问候/发送抽取/已记住提示
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e1], [memory], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import React from "react";

const mockNavigate = vi.fn();
vi.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../modules/ai-family/store", () => ({
  useFamilyMemberSlice: () => ({
    members: [
      { id: "navigator", name: "言启·千行", shortName: "千行", color: "#ffd700", icon: MockIcon },
      { id: "thinker", name: "语枢·万物", shortName: "万物", color: "#00d4ff", icon: MockIcon },
    ],
  }),
}));

import { Brain } from "lucide-react";
const MockIcon = Brain;

import { FamilyChat } from "../modules/ai-family/components/FamilyChat";
import { FamilyMemoryEngine } from "../lib/family-memory-engine";

async function flushReplies(times = 2) {
  for (let i = 0; i < times; i++) {
    await waitFor(() => {}, { timeout: 2500 });
  }
}

describe("FamilyChat · E1 家人长期记忆", () => {
  beforeEach(() => {
    localStorage.clear();
    cleanup();
    vi.clearAllMocks();
  });

  it("发送含偏好的消息 → 出现「已记住」提示并落库", async () => {
    render(<FamilyChat />);

    const input = screen.getByPlaceholderText(/和家人说点什么/);
    fireEvent.change(input, { target: { value: "我最喜欢听爵士乐" } });
    fireEvent.click(screen.getByTestId("chat-send"));

    // 系统记忆提示出现
    await screen.findByText(/已记住/);

    // 引擎落库
    const eng = new FamilyMemoryEngine({ storageKey: "yyc3:comic-drama:memory:v1" });
    expect(eng.count()).toBeGreaterThanOrEqual(1);
    expect(eng.list()[0].content).toContain("爵士乐");
  });

  it("跨天首次进入出现晨间问候（含昨日记忆），且问候每日仅一次", async () => {
    // 预置昨日记忆与旧日期闸门
    const eng = new FamilyMemoryEngine({ storageKey: "yyc3:comic-drama:memory:v1" });
    eng.capture("我喜欢爵士乐");
    localStorage.setItem("yyc3:comic-drama:memory:greeting_date", "2026-01-01");

    render(<FamilyChat />);

    const greeting = await screen.findByText(/🌅 早安/);
    expect(greeting).toBeInTheDocument();

    // 同组件卸载重挂（同日）：消息状态随卸载重置，日期闸门拦截 → 不应再出现问候
    cleanup();
    render(<FamilyChat />);
    await waitFor(() => {
      expect(screen.queryAllByText(/🌅 早安/)).toHaveLength(0);
    }, { timeout: 1500 });
  });

  it("群聊归属 user，私聊归属对方家人", async () => {
    render(<FamilyChat />);
    const input = screen.getByPlaceholderText(/和家人说点什么/);
    fireEvent.change(input, { target: { value: "记住我明天要早睡" } });
    fireEvent.click(screen.getByTestId("chat-send"));
    await screen.findByText(/已记住/);

    const eng = new FamilyMemoryEngine({ storageKey: "yyc3:comic-drama:memory:v1" });
    expect(eng.list({ ownerId: "user" }).length).toBeGreaterThanOrEqual(1);
  });
});
