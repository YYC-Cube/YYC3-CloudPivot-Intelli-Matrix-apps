/**
 * @file: useKeyboardShortcuts.test.tsx
 * @description: useKeyboardShortcuts.test.tsx description
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-03-31
 * @updated: 2026-03-31
 * @status: active
 * @tags: [component]
 */

// @vitest-environment jsdom
/**
 * useKeyboardShortcuts.test.tsx
 * ================
 * useKeyboardShortcuts Hook - 全局快捷键系统测试
 *
 * 覆盖范围:
 * - 快捷键列表
 * - Cmd/Ctrl+Shift+O → 六阶段流水线 /studio/pipeline
 * - Cmd/Ctrl+Shift+A → 门禁看板 /studio/gates
 * - Cmd/Ctrl+Shift+P → 一致性实验室 /studio/consistency
 * - Cmd/Ctrl+Shift+L → 集成终端（onToggleTerminal，不导航）
 * - Cmd/Ctrl+Shift+F → 漫剧工场 /studio
 * - Cmd/Ctrl+K → 搜索回调
 * - Esc → onEscape 回调
 * - enabled=false 时不响应
 * - 输入框内忽略快捷键
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { renderHook, cleanup } from "@testing-library/react";
import { useKeyboardShortcuts, SHORTCUT_LIST } from "../hooks/useKeyboardShortcuts";

const mockNavigate = vi.fn();

vi.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("sonner", () => ({
  toast: { info: vi.fn(), success: vi.fn() },
}));

function fireKeyDown(key: string, opts: Partial<KeyboardEventInit> = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...opts,
  });
  document.dispatchEvent(event);
}

describe("useKeyboardShortcuts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  describe("快捷键列表", () => {
    it("应返回 8 个快捷键", () => {
      renderHook(() => useKeyboardShortcuts());
      expect(SHORTCUT_LIST.length).toBe(8);
    });

    it("应包含六阶段流水线快捷键", () => {
      const found = SHORTCUT_LIST.find((s) => s.id === "operations");
      expect(found).toBeDefined();
      expect(found!.description).toContain("六阶段流水线");
    });

    it("应包含漫剧工场快捷键", () => {
      const found = SHORTCUT_LIST.find((s) => s.id === "files");
      expect(found).toBeDefined();
      expect(found!.description).toContain("漫剧工场");
    });
  });

  describe("导航快捷键", () => {
    it("Ctrl+Shift+O 应导航到 /studio/pipeline", () => {
      renderHook(() => useKeyboardShortcuts());
      fireKeyDown("O", { ctrlKey: true, shiftKey: true });
      expect(mockNavigate).toHaveBeenCalledWith("/studio/pipeline");
    });

    it("Ctrl+Shift+A 应导航到 /studio/gates", () => {
      renderHook(() => useKeyboardShortcuts());
      fireKeyDown("A", { ctrlKey: true, shiftKey: true });
      expect(mockNavigate).toHaveBeenCalledWith("/studio/gates");
    });

    it("Ctrl+Shift+P 应导航到 /studio/consistency", () => {
      renderHook(() => useKeyboardShortcuts());
      fireKeyDown("P", { ctrlKey: true, shiftKey: true });
      expect(mockNavigate).toHaveBeenCalledWith("/studio/consistency");
    });

    it("Ctrl+Shift+L 应触发 onToggleTerminal 且不导航", () => {
      const onToggleTerminal = vi.fn();
      renderHook(() => useKeyboardShortcuts({ onToggleTerminal }));
      fireKeyDown("L", { ctrlKey: true, shiftKey: true });
      expect(onToggleTerminal).toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("Ctrl+Shift+F 应导航到 /studio", () => {
      renderHook(() => useKeyboardShortcuts());
      fireKeyDown("F", { ctrlKey: true, shiftKey: true });
      expect(mockNavigate).toHaveBeenCalledWith("/studio");
    });
  });

  describe("搜索快捷键", () => {
    it("Ctrl+K 应触发 onSearch 回调", () => {
      const onSearch = vi.fn();
      renderHook(() => useKeyboardShortcuts({ onSearch }));
      fireKeyDown("k", { ctrlKey: true });
      expect(onSearch).toHaveBeenCalled();
    });
  });

  describe("Escape 键", () => {
    it("Esc 应触发 onEscape 回调", () => {
      const onEscape = vi.fn();
      renderHook(() => useKeyboardShortcuts({ onEscape }));
      fireKeyDown("Escape");
      expect(onEscape).toHaveBeenCalled();
    });
  });

  describe("enabled=false", () => {
    it("禁用时不应响应快捷键", () => {
      renderHook(() => useKeyboardShortcuts({ enabled: false }));
      fireKeyDown("O", { ctrlKey: true, shiftKey: true });
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("输入框内", () => {
    it("输入框内应忽略导航快捷键", () => {
      renderHook(() => useKeyboardShortcuts());

      const input = document.createElement("input");
      document.body.appendChild(input);

      const event = new KeyboardEvent("keydown", {
        key: "O",
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
      });
      Object.defineProperty(event, "target", { value: input });
      document.dispatchEvent(event);

      expect(mockNavigate).not.toHaveBeenCalled();
      document.body.removeChild(input);
    });

    it("输入框内 Esc 仍应触发 onEscape", () => {
      const onEscape = vi.fn<() => void>();
      renderHook(() => useKeyboardShortcuts({ onEscape }));

      const input = document.createElement("input");
      document.body.appendChild(input);

      const event = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      });
      Object.defineProperty(event, "target", { value: input });
      document.dispatchEvent(event);

      expect(onEscape).toHaveBeenCalled();
      document.body.removeChild(input);
    });
  });
});
