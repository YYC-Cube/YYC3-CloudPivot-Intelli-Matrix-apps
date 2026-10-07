/**
 * @file: playground.test.tsx
 * @description: Playground 对话调试台页面测试 —— 种子语/发送链路/清空/禁用（数据层已 mock）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [playground], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

const mockChat = vi.hoisted(() => ({
  callChat: vi.fn(async () => ({
    ok: true, live: false, reply: "【样例回声 · deepseek-v4-flash】降级演示", upstream: null, latencyMs: 12, error: "down",
  })),
}));
vi.mock("../lib/playground-chat", () => mockChat);

const mockProvider = vi.hoisted(() => ({
  useProviderSlice: (sel?: (s: unknown) => unknown) =>
    sel ? sel({ configuredModels: [], addModel: () => {} }) : { configuredModels: [], addModel: () => {} },
}));
vi.mock("../store/slices/provider-slice", () => mockProvider);

import { Playground } from "../modules/gateway/Playground";

describe("Playground · 对话调试台", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); });

  it("种子欢迎语 + 工具栏（模型选择/缓存标注位）", () => {
    render(<Playground />);
    expect(screen.getByTestId("gateway-playground-page")).toBeInTheDocument();
    expect(screen.getByTestId("playground-model-select")).toBeInTheDocument();
    expect(screen.getByTestId("playground-toolbar").textContent).toContain("语义缓存");
  });

  it("发送链路：输入 → 回复入流 + 降级徽标出现", async () => {
    render(<Playground />);
    fireEvent.change(screen.getByTestId("playground-input"), { target: { value: "网关状态总览" } });
    fireEvent.click(screen.getByTestId("playground-send"));
    await waitFor(() => {
      expect(mockChat.callChat).toHaveBeenCalledWith(
        expect.arrayContaining([{ role: "user", content: "网关状态总览" }]),
        "deepseek-v4-flash",
      );
    });
    await screen.findByText(/样例回声 · deepseek-v4-flash/);
    expect(await screen.findByTestId("playground-degraded")).toBeInTheDocument();
  });

  it("清空按钮：消息流回到种子", async () => {
    render(<Playground />);
    fireEvent.change(screen.getByTestId("playground-input"), { target: { value: "x" } });
    fireEvent.click(screen.getByTestId("playground-send"));
    await screen.findByTestId("playground-degraded");
    fireEvent.click(screen.getByTestId("playground-clear"));
    // 种子消息不含「样例回声」文本（徽标与回复均随清空移除）
    await waitFor(() => {
      expect(screen.queryAllByTestId("playground-msg-assistant").length).toBe(1);
    });
  });

  it("空输入禁用发送", () => {
    render(<Playground />);
    expect(screen.getByTestId("playground-send")).toBeDisabled();
  });
});
