/**
 * @file: keys-usage.test.tsx
 * @description: KeysPanel usage 用量视图测试 —— 抽屉打开（样例降级）/关闭/今日 tokens+调用+近7日条形
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [keys], [usage], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

const KEY_ROW = {
  keys: [{
    id: "vk-1", name: "vk-monitor", owner: "yanyu", model_whitelist: [],
    monthly_budget_usd: 5, spent_usd: 1.2, rate_limit_tpm: 0,
    status: "active", expires_at: null, created_at: "2026-10-07", key_hint: "sk-abc***",
  }],
};

import { GatewayKeysPanel } from "../modules/gateway/GatewayKeysPanel";

describe("KeysPanel · usage 用量视图", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

  it("打开抽屉：列表 200 + usage 失败 → 样例降级徽标 + 今日 tokens/调用 + 近7日条形", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/usage")) {
        throw new Error("usage-down"); // usage 端点失败 → 样例
      }
      return new Response(JSON.stringify(KEY_ROW), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GatewayKeysPanel />);
    await screen.findByText("vk-monitor");

    fireEvent.click(screen.getByTestId("keys-usage-btn-vk-monitor"));
    expect(await screen.findByTestId("keys-usage-drawer")).toBeInTheDocument();
    expect(await screen.findByTestId("keys-usage-degraded")).toBeInTheDocument();
    expect(screen.getByTestId("keys-usage-today-tokens").textContent).toMatch(/[\d,]+/);
    expect(screen.getByTestId("keys-usage-today-calls").textContent).toMatch(/\d+/);
    expect(screen.getByTestId("keys-usage-chart")).toBeInTheDocument();
    expect(screen.getByTestId("keys-usage-bar-10-05")).toBeInTheDocument();
  });

  it("真连 usage：今日数据来自远端字段（today_tokens/today_calls）", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/usage")) {
        return new Response(JSON.stringify({
          today_tokens: 999, today_calls: 7,
          last_7d: [{ day: "10-07", tokens: 999, calls: 7 }],
        }), { status: 200 });
      }
      return new Response(JSON.stringify(KEY_ROW), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GatewayKeysPanel />);
    await screen.findByText("vk-monitor");
    fireEvent.click(screen.getByTestId("keys-usage-btn-vk-monitor"));
    await waitFor(() => {
      expect(screen.getByTestId("keys-usage-today-tokens")).toHaveTextContent("999");
      expect(screen.getByTestId("keys-usage-today-calls")).toHaveTextContent("7");
    });
    expect(screen.queryByTestId("keys-usage-degraded")).not.toBeInTheDocument();
  });

  it("关闭抽屉：再次点击用量按钮收起", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/usage")) { throw new Error("down"); }
      return new Response(JSON.stringify(KEY_ROW), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<GatewayKeysPanel />);
    await screen.findByText("vk-monitor");
    fireEvent.click(screen.getByTestId("keys-usage-btn-vk-monitor"));
    await screen.findByTestId("keys-usage-drawer");
    fireEvent.click(screen.getByTestId("keys-usage-btn-vk-monitor"));
    await waitFor(() => {
      expect(screen.queryByTestId("keys-usage-drawer")).not.toBeInTheDocument();
    });
  });
});
