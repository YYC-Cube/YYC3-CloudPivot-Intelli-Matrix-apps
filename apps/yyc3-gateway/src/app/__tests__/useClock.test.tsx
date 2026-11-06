/**
 * @file: useClock.test.tsx
 * @description: useClock/useClockMinutes 定时器对齐与卸载清理（泄漏回归）测试
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-08
 * @status: active
 * @tags: [hook],[clock],[test]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useClock, useClockMinutes } from "../hooks/useClock";

describe("useClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("卸载后不再有残留 interval（泄漏回归）", () => {
    const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");
    const { unmount } = renderHook(() => useClock());
    // 越过对齐 setTimeout，interval 已创建
    act(() => { vi.advanceTimersByTime(1500); });
    unmount();
    // 卸载清理必须清到已创建的 interval，而非只 clearTimeout
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it("每秒走时：对齐后每个 interval 精确推进 1 秒", () => {
    const { result } = renderHook(() => useClock());
    // 先越过秒对齐 setTimeout，时钟进入 interval 节拍
    act(() => { vi.advanceTimersByTime(1100); });
    const t1 = result.current.getTime();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.getTime()).toBe(t1 + 1000);
  });
});

describe("useClockMinutes", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("卸载后不再有残留 interval（泄漏回归）", () => {
    const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");
    const { unmount } = renderHook(() => useClockMinutes());
    // 越过对齐 setTimeout（最长 60s），interval 已创建
    act(() => { vi.advanceTimersByTime(61_000); });
    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});
