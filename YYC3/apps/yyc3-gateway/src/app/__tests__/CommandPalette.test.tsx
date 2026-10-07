/**
 * @file: CommandPalette.test.tsx
 * @description: CommandPalette 测试 · gateway 命令面板新结构断言（范式 12 改写）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-03-31
 * @updated: 2026-10-07
 * @status: active
 * @tags: [component],[palette],[gateway]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import * as React from "react";
import { CommandPalette } from "../modules/shared/CommandPalette";

import { useI18n } from "../hooks/useI18n";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";

const mockNavigate = vi.fn();
const mockTriggerShortcut = vi.fn();

vi.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../hooks/useI18n", () => ({
  useI18n: vi.fn(() => ({
    t: (key: string) => key,
    locale: "zh-CN",
    setLocale: vi.fn(),
  })),
}));

vi.mock("../hooks/useKeyboardShortcuts", () => ({
  useKeyboardShortcuts: vi.fn(() => ({
    shortcutKeys: "Ctrl+K",
    triggerShortcut: mockTriggerShortcut,
    SHORTCUT_LIST: [
      { id: "search", keys: "Ctrl+K", description: "快速搜索", category: "全局" },
      { id: "traffic", keys: "Ctrl+Shift+T", description: "流量观测", category: "全局" },
    ],
  })),
}));

describe("CommandPalette", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("should render command palette when open", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByPlaceholderText("palette.placeholder")).toBeInTheDocument();
  });

  it("should render search input via test id", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByTestId("palette-input")).toBeInTheDocument();
  });

  it("should render search placeholder", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByPlaceholderText("palette.placeholder")).toBeInTheDocument();
  });

  it("should render navigation items", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByText("nav.gatewayOverview")).toBeInTheDocument();
  });

  it("should render shortcut help button", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByTestId("shortcuts-toggle")).toBeInTheDocument();
  });

  it("should render models registry item", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByText("nav.models")).toBeInTheDocument();
  });

  it("should render canary board item", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    expect(screen.getByText("nav.canary")).toBeInTheDocument();
  });

  it("should filter items by query", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    const searchInput = screen.getByPlaceholderText("palette.placeholder");
    // Use a specific term that only matches one item
    fireEvent.change(searchInput, { target: { value: "nav.canary" } });
    expect(screen.getByText("nav.canary")).toBeInTheDocument();
    expect(screen.queryByText("nav.models")).not.toBeInTheDocument();
  });

  it("should call onClose when close button is clicked", () => {
    const onClose = vi.fn();
    render(React.createElement(CommandPalette, { isOpen: true, onClose }));
    const closeButtons = screen.getAllByRole("button");
    // The close button is the last button (not a palette navigation item)
    expect(closeButtons.length).toBeGreaterThan(0);
    fireEvent.click(closeButtons[closeButtons.length - 1]);
    expect(onClose).toHaveBeenCalled();
  });

  it("should call navigate when item is clicked", () => {
    render(React.createElement(CommandPalette, { isOpen: true, onClose: vi.fn() }));
    const item = screen.getByText("nav.gatewayOverview");
    fireEvent.click(item);
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("should not render when closed", () => {
    render(React.createElement(CommandPalette, { isOpen: false, onClose: vi.fn() }));
    expect(screen.queryByTestId("command-palette")).not.toBeInTheDocument();
  });
});
