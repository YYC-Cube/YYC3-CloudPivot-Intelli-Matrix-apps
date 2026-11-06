/**
 * @file: assistant-pages.test.tsx
 * @description: AI Assistant 正身页面 — Prompt 库 CRUD/持久化/应用跳转 + 命令中心过滤/路由分发
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[assistant],[pages]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";

const mockNavigate = vi.fn();
vi.mock("react-router", async () => {
  const actual = await vi.importActual<typeof import("react-router")>("react-router");
  return { ...actual, useNavigate: () => mockNavigate };
});

import { PromptLibraryPage } from "../modules/assistant/PromptLibraryPage";
import { CommandCenterPage } from "../modules/assistant/CommandCenterPage";
import { ASSISTANT_COMMANDS, ASSISTANT_COMMAND_CATEGORIES } from "../modules/assistant/ai-assistant-config";

const byId = (id: string) => screen.getByTestId(`assistant-cmd-${id}`);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

function renderPage(el: React.ReactElement) {
  return render(<MemoryRouter>{el}</MemoryRouter>);
}

describe("PromptLibraryPage", () => {
  it("渲染预设提示词列表", () => {
    renderPage(<PromptLibraryPage />);
    expect(screen.getByTestId("assistant-prompt-library")).toBeTruthy();
  });

  it("自定义 Prompt：空草稿不添加；合法草稿添加并持久化", async () => {
    renderPage(<PromptLibraryPage />);
    const nameInput = screen.getByPlaceholderText(/名称|prompt/i) ?? screen.getByRole("textbox");
    // 先空添加（无效果）
    const addBtn = screen.getByRole("button", { name: /添加|新建|\+/i });
    fireEvent.click(addBtn);
    expect(JSON.parse(localStorage.getItem("yyc3:ai-assistant:custom_prompts") ?? "[]")).toHaveLength(0);

    fireEvent.change(nameInput, { target: { value: "我的模板" } });
    const textareas = screen.getAllByRole("textbox");
    fireEvent.change(textareas[textareas.length - 1], { target: { value: "帮我总结" } });
    fireEvent.click(addBtn);
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("yyc3:ai-assistant:custom_prompts")!);
      expect(saved).toHaveLength(1);
      expect(saved[0].name).toBe("我的模板");
      expect(saved[0].category).toBe("自定义");
    });
  });

  it("损坏的 localStorage 数据容错为空数组", () => {
    localStorage.setItem("yyc3:ai-assistant:custom_prompts", "{broken");
    expect(() => renderPage(<PromptLibraryPage />)).not.toThrow();
  });

  it("应用预设 → 携带 prompt 跳转对话页", () => {
    renderPage(<PromptLibraryPage />);
    const useBtns = screen.getAllByRole("button", { name: /使用|应用/ });
    expect(useBtns.length).toBeGreaterThan(0);
    fireEvent.click(useBtns[0]);
    expect(mockNavigate).toHaveBeenCalledWith(expect.stringContaining("/chat?preset="));
  });
});

describe("CommandCenterPage", () => {
  it("默认渲染全部命令卡片", () => {
    renderPage(<CommandCenterPage />);
    for (const cmd of ASSISTANT_COMMANDS) {
      expect(byId(cmd.id)).toBeTruthy();
    }
  });

  it("分类过滤：只保留该类命令", () => {
    renderPage(<CommandCenterPage />);
    const cat = ASSISTANT_COMMAND_CATEGORIES.find((c) => c.key !== "all")!;
    fireEvent.click(screen.getByTestId(`cmd-filter-${cat.key}`));
    const inCat = ASSISTANT_COMMANDS.filter((c) => c.category === cat.key);
    for (const cmd of inCat) {
      expect(byId(cmd.id)).toBeTruthy();
    }
    const outCat = ASSISTANT_COMMANDS.filter((c) => c.category !== cat.key);
    for (const cmd of outCat.slice(0, 3)) {
      expect(screen.queryByTestId(`assistant-cmd-${cmd.id}`)).toBeNull();
    }
  });

  it("已知路由命令直接导航（cmd-06/07/08）", () => {
    renderPage(<CommandCenterPage />);
    fireEvent.click(byId("cmd-06"));
    expect(mockNavigate).toHaveBeenCalledWith("/prompts");
    fireEvent.click(byId("cmd-08"));
    expect(mockNavigate).toHaveBeenCalledWith("/chat");
  });

  it("其余命令携 q 参数跳对话页", () => {
    renderPage(<CommandCenterPage />);
    fireEvent.click(byId("cmd-01"));
    expect(mockNavigate).toHaveBeenCalledWith(`/chat?q=${encodeURIComponent("cmd-01")}`);
  });
});
