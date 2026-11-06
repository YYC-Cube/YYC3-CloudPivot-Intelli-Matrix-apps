/**
 * @file: ModelRegistry.manage.test.tsx
 * @description: E1 Registry 管控台页面测试 —— 三必显渲染/纳管/启停/注销确认/版本抽屉/降级徽标
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e1], [registry], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

// 数据层 mock（页面测试不触真实 fetch）
const mockApi = vi.hoisted(() => ({
  listRegistryModels: vi.fn(async () => ({
    degraded: true,
    capturedAt: Date.now(),
    models: [
      { modelId: "deepseek-v4-flash", displayName: "DeepSeek V4 Flash", backend: "local", enabled: true, version: "v2.3.0", lastHeartbeatAt: Date.now() - 10_000, health: "green" as const, maxConcurrency: 64, avgLatencyMs: 210, throughputTps: 88.5, costPer1kTokens: 0, baseUrl: "http://n1:8001", fallbackUrl: null, tags: ["chat"] },
      { modelId: "shadow-candidate", displayName: "Shadow 候选", backend: "local", enabled: false, version: "v0.9.0", lastHeartbeatAt: null, health: "unknown" as const, maxConcurrency: 8, avgLatencyMs: 0, throughputTps: 0, costPer1kTokens: 0, baseUrl: null, fallbackUrl: null, tags: [] },
    ],
  })),
  registerModel: vi.fn(async () => ({ ok: true, degraded: true, message: "已纳管 new-model（样例态本地生效）" })),
  setModelEnabled: vi.fn(async () => ({ ok: true, degraded: true, message: "已停用" })),
  deregisterModel: vi.fn(async () => ({ ok: true, degraded: true, message: "已注销" })),
  listModelVersions: vi.fn(async () => ({ degraded: true, versions: [
    { version: "v2.3.0", createdAt: Date.now() - 86400_000, note: "当前版" },
    { version: "v2.2.1", createdAt: Date.now() - 9 * 86400_000, note: "心跳版" },
  ] })),
  rollbackModel: vi.fn(async () => ({ ok: true, degraded: true, message: "已回滚" })),
  heartbeatFreshness: (ts: number | null) => (ts == null ? "none" : "fresh"),
}));
vi.mock("../lib/registry-api", () => mockApi);

const mockGatewayApi = vi.hoisted(() => ({
  fetchGatewaySnapshot: vi.fn(async () => ({ degraded: true, capturedAt: Date.now(), upstreams: [] })),
}));
vi.mock("../lib/gateway-api", () => mockGatewayApi);

import { ModelRegistry } from "../modules/gateway/ModelRegistry";

describe("ModelRegistry · E1 管控台", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("三必显渲染：心跳/健康/容量 + 模型行", async () => {
    render(<ModelRegistry />);
    expect(await screen.findByTestId("registry-row-deepseek-v4-flash")).toBeInTheDocument();
    expect(screen.getByTestId("registry-hb-deepseek-v4-flash").textContent).toMatch(/前$/);
    expect(screen.getByTestId("registry-health-shadow-candidate").textContent).toBe("未知");
    expect(screen.getByTestId("registry-row-deepseek-v4-flash").textContent).toContain("64 并发");
  });

  it("降级徽标如实显示", async () => {
    render(<ModelRegistry />);
    expect(await screen.findByTestId("gw-degraded-badge")).toBeInTheDocument();
    expect(screen.getByTestId("gw-degraded-badge").textContent).toContain("样例模式");
  });

  it("纳管：表单打开 → 提交 → toast + reload", async () => {
    render(<ModelRegistry />);
    fireEvent.click(await screen.findByTestId("registry-register-toggle"));
    const idInput = screen.getByTestId("registry-form-id");
    fireEvent.change(idInput, { target: { value: "new-model" } });
    fireEvent.change(screen.getByTestId("registry-form-name"), { target: { value: "新模型" } });
    fireEvent.click(screen.getByTestId("registry-form-submit"));
    expect(mockApi.registerModel).toHaveBeenCalledWith(expect.objectContaining({ modelId: "new-model" }));
    await screen.findByTestId("registry-toast");
    expect(screen.getByTestId("registry-toast").textContent).toContain("new-model");
  });

  it("启停：点击停用按钮 → setModelEnabled 取反", async () => {
    render(<ModelRegistry />);
    await screen.findByTestId("registry-row-deepseek-v4-flash");
    fireEvent.click(screen.getByTestId("registry-toggle-deepseek-v4-flash"));
    await waitFor(() => {
      expect(mockApi.setModelEnabled).toHaveBeenCalledWith("deepseek-v4-flash", false);
    });
  });

  it("注销：高危二次确认链", async () => {
    render(<ModelRegistry />);
    await screen.findByTestId("registry-row-shadow-candidate");
    // 先展开抽屉并等版本渲染完成（避开异步重排窗口），再点删除 → 确认
    fireEvent.click(screen.getByTestId("registry-expand-shadow-candidate"));
    await screen.findByTestId("registry-version-shadow-candidate-v2.3.0");
    fireEvent.click(screen.getByTestId("registry-del-shadow-candidate"));
    expect(await screen.findByTestId("registry-confirm-shadow-candidate")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("registry-confirm-btn-shadow-candidate"));
    await waitFor(() => {
      expect(mockApi.deregisterModel).toHaveBeenCalledWith("shadow-candidate");
    });
  });

  it("版本抽屉：展开 → 版本列表 + 回滚按钮", async () => {
    render(<ModelRegistry />);
    await screen.findByTestId("registry-row-deepseek-v4-flash");
    fireEvent.click(screen.getByTestId("registry-expand-deepseek-v4-flash"));
    expect(await screen.findByTestId("registry-version-deepseek-v4-flash-v2.3.0")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("registry-rollback-deepseek-v4-flash-v2.2.1"));
    await waitFor(() => {
      expect(mockApi.rollbackModel).toHaveBeenCalledWith("deepseek-v4-flash", "v2.2.1");
    });
  });

  it("服务商声明式目录保留（v1 资产不回归）", async () => {
    render(<ModelRegistry />);
    await screen.findByTestId("registry-provider-catalog");
    expect(screen.getByTestId("registry-catalog-total").textContent).toMatch(/\d+ 家/);
  });
});
