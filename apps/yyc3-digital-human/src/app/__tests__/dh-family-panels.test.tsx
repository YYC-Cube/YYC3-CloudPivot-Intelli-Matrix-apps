/**
 * @file: dh-family-panels.test.tsx
 * @description: DH 首页家族面板接入测试 —— QuickActionGrid 快捷阵 + FadeIn 错峰（审计 D4 整改）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-09
 * @status: active
 * @tags: [digital-human], [family-panels], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router";

vi.mock("../lib/manifest-bridge", () => ({
  fetchDhManifest: vi.fn(async () => ({
    degraded: true,
    batchesToday: 3,
    batchesTotal: 12,
    lipsyncAvg: 0.92,
    currentBatchId: "b1",
    batches: [
      { id: "b1", station: "lipsync", failed: false },
      { id: "b2", station: "generate", failed: false },
    ],
  })),
  STATION_SEQUENCE: ["generate", "lipsync", "review", "analyze", "seed", "archive", "export", "engine"],
  STATION_LABEL: { generate: "生成", lipsync: "口型", review: "复核", analyze: "分析", seed: "种子", archive: "归档", export: "导出", engine: "引擎" },
}));

import { ProductionLine } from "../modules/digitalhuman/ProductionLine";
import { FadeIn } from "../modules/shared/FadeIn";

describe("DH 首页家族面板接入（审计 D4）", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); });

  it("快捷操作阵渲染六项 DH 语义操作", async () => {
    render(<MemoryRouter><ProductionLine /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("dh-production-page")).toBeInTheDocument());
    expect(screen.getByText("批次管理")).toBeInTheDocument();
    expect(screen.getAllByText("口型评分").length).toBeGreaterThan(0);
    expect(screen.getByText("引擎舱")).toBeInTheDocument();
    expect(screen.getByText("交付物")).toBeInTheDocument();
  });

  it("产线时钟与站点明细在 FadeIn 面板内呈现", async () => {
    render(<MemoryRouter><ProductionLine /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("dh-clock")).toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId("dh-batch-card-b1")).toBeInTheDocument());
  });

  it("FadeIn 组件同源可用（透明度入场）", () => {
    render(<FadeIn delay={0} data-testid="fi"><span>面板</span></FadeIn>);
    expect(screen.getByText("面板")).toBeInTheDocument();
  });
});
