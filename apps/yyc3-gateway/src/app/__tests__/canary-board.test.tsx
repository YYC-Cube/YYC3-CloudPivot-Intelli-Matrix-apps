/**
 * @file: canary-board.test.tsx
 * @description: E2 Canary 切换台页面测试 —— 状态卡/切换/步进/摘除确认/时间线（数据层已 mock）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e2], [canary], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

const mockCanaryApi = vi.hoisted(() => ({
  getCanary: vi.fn(async () => ({
    degraded: true, capturedAt: Date.now(),
    config: { alias: "chat-primary", baseline: "deepseek-v4-flash", canary: "shadow-candidate", weight: 10, shadow: "shadow-candidate", autoRollbacks: 1, updatedAt: Date.now() - 30_000 },
  })),
  setCanary: vi.fn(async () => ({ ok: true, live: false, message: "chat-primary 灰度已更新（weight=30% 样例态本地生效）" })),
  deleteCanary: vi.fn(async () => ({ ok: true, live: false, message: "已摘除（样例态）" })),
  nextStageWeight: (w: number) => (w < 5 ? 5 : w < 10 ? 10 : w < 30 ? 30 : w < 50 ? 50 : 100),
  precheckCanary: () => ({ ok: true, reason: null }),
  CANARY_STAGES: [5, 10, 30, 50, 100],
}));
vi.mock("../lib/canary-api", () => mockCanaryApi);

const mockEvents = vi.hoisted(() => ({
  fetchCanaryEvents: vi.fn(async () => ({
    degraded: true,
    events: [
      { ts: 1, kind: "window-open" as const, detail: "灰度窗口开启（10%）" },
      { ts: 2, kind: "rollback" as const, detail: "2min 失败≥5 自动回退" },
    ],
  })),
}));
vi.mock("../lib/gateway-api", () => mockEvents);

import { CanaryBoard } from "../modules/gateway/CanaryBoard";

describe("CanaryBoard · E2 切换台", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); });

  it("状态卡：baseline→weight%→canary 链 + 回退计数 + 流量条", async () => {
    render(<CanaryBoard />);
    const body = await screen.findByTestId("canary-config-body");
    expect(body.textContent).toContain("deepseek-v4-flash");
    expect(body.textContent).toContain("shadow-candidate");
    expect(screen.getByTestId("canary-rollback-line").textContent).toContain("自动回退 1 次");
    expect(screen.getByTestId("canary-weight-bar")).toBeInTheDocument();
  });

  it("降级徽标 + 高危 RBAC 标识", async () => {
    render(<CanaryBoard />);
    expect(await screen.findByTestId("gw-degraded-badge")).toBeInTheDocument();
    expect(screen.getByTestId("gateway-canary-page").textContent).toContain("canary:switch 高危");
  });

  it("切换：表单预填 → 修改 weight → 二次确认执行", async () => {
    render(<CanaryBoard />);
    await screen.findByTestId("canary-config-body");
    fireEvent.change(screen.getByTestId("canary-form-weight"), { target: { value: "30" } });
    fireEvent.click(screen.getByTestId("canary-set-btn"));
    expect(await screen.findByTestId("canary-confirm")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("canary-confirm-btn"));
    await waitFor(() => {
      expect(mockCanaryApi.setCanary).toHaveBeenCalledWith("chat-primary",
        expect.objectContaining({ weight: 30 }));
    });
    expect(await screen.findByTestId("canary-toast")).toBeInTheDocument();
  });

  it("步进：一键 10%→30% 带确认", async () => {
    render(<CanaryBoard />);
    await screen.findByTestId("canary-config-body");
    fireEvent.click(screen.getByTestId("canary-stepup-btn"));
    expect(await screen.findByTestId("canary-confirm")).toBeInTheDocument();
    expect(screen.getByTestId("canary-confirm").textContent).toContain("30%");
    fireEvent.click(screen.getByTestId("canary-confirm-btn"));
    await waitFor(() => {
      expect(mockCanaryApi.setCanary).toHaveBeenCalledWith("chat-primary",
        expect.objectContaining({ weight: 30 }));
    });
  });

  it("摘除：高危确认链", async () => {
    render(<CanaryBoard />);
    await screen.findByTestId("canary-config-body");
    fireEvent.click(screen.getByTestId("canary-delete-btn"));
    expect(await screen.findByTestId("canary-confirm")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("canary-confirm-btn"));
    await waitFor(() => { expect(mockCanaryApi.deleteCanary).toHaveBeenCalledWith("chat-primary"); });
  });

  it("事件时间线渲染（含自动回退事件）", async () => {
    render(<CanaryBoard />);
    await screen.findByTestId("canary-event-1");
    expect(screen.getByTestId("canary-event-1").textContent).toContain("自动回退");
  });
});
