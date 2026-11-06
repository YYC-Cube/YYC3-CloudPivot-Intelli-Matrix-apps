/**
 * @file: aiconsole-pages.test.tsx
 * @description: AI 智能三页移植测试 —— ModelProviderPanel（API 矩阵）/ AISuggestionPanel（AI 辅助决策）/ AIDiagnostics（AI 诊断）
 *               设计完全复用 Token-Console（YYC3-PANEL-AUDIT-20261008-001）；zh-dict 文案解析为断言核心
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-08
 * @status: active
 * @tags: [gateway], [aiconsole], [token-console], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router";

import { ModelProviderPanel } from "../modules/aiconsole/ModelProviderPanel";
import { AISuggestionPanel } from "../modules/aiconsole/AISuggestionPanel";
import { AIDiagnostics } from "../modules/aiconsole/AIDiagnostics";
import { zhT } from "../modules/aiconsole/zh-dict";
import { FadeIn } from "../modules/shared/FadeIn";
import { QuickActionGrid } from "../modules/shared/QuickActionGrid";
import { GatewayOverview } from "../modules/gateway/GatewayOverview";
import type { OperationItem } from "../types";

describe("AI 智能三页（Token-Console 设计移植）", () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });

  it("ModelProviderPanel：标题文案经 zh-dict 解析为中文（非键名回退）", async () => {
    render(<ModelProviderPanel />);
    expect(screen.getByTestId("model-provider-panel")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(zhT("modelProvider.title"))).toBeInTheDocument();
    });
    // 键名不得裸露（垫片 walking 生效）
    expect(screen.queryByText("modelProvider.title")).not.toBeInTheDocument();
  });

  it("AISuggestionPanel：分析/对话双 Tab + 自动分析开关", () => {
    render(<AISuggestionPanel />);
    expect(screen.getByTestId("tab-analysis")).toBeInTheDocument();
    expect(screen.getByTestId("tab-chat")).toBeInTheDocument();
    expect(screen.getByTestId("toggle-auto")).toBeInTheDocument();
    expect(screen.getByText(zhT("ai.title"))).toBeInTheDocument();
  });

  it("AIDiagnostics：标题 + WS 样例桩喂入（非键名回退）", async () => {
    render(<AIDiagnostics />);
    await waitFor(() => {
      expect(screen.getByText(zhT("aiDiag.title"))).toBeInTheDocument();
    });
    expect(screen.queryByText("aiDiag.title")).not.toBeInTheDocument();
  });

  it("zhT 垫片：插值 {n} 生效、缺失键回退键名", () => {
    expect(zhT("common.minutesAgo", { n: 5 })).toContain("5");
    expect(zhT("totally.absent.key")).toBe("totally.absent.key");
  });
});

describe("GatewayOverview 家族面板完整呈现", () => {
  beforeEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("QuickActionGrid 渲染快捷操作阵并响应导航", () => {
    const actions: OperationItem[] = [
      { id: "a1", category: "model", label: "API 矩阵", description: "测试", icon: "Terminal", status: "pending" },
    ];
    const fired: string[] = [];
    render(<QuickActionGrid actions={actions} isExecuting={null} onExecute={(id) => fired.push(id)} />);
    fireEvent.click(screen.getByText("API 矩阵"));
    expect(fired).toEqual(["a1"]);
  });

  it("Overview：快捷阵 + KPI 行在 FadeIn 面板内呈现（家族面板接入）", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 503 })));
    render(
      <MemoryRouter>
        <GatewayOverview />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByTestId("gateway-overview-page")).toBeInTheDocument();
    });
    expect(screen.getByTestId("gw-kpi-row")).toBeInTheDocument();
    expect(screen.getByText("API 矩阵")).toBeInTheDocument();
    expect(screen.getByText("AI 诊断")).toBeInTheDocument();
  });
});
