/**
 * @file: gateway-pages.test.tsx
 * @description: Gateway 正身页冒烟 · 八路由可达 + 时钟核心页 + 降级徽标（三级降级链 UI 语义）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[pages],[smoke]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { GatewayOverview } from "../modules/gateway/GatewayOverview";
import { ModelRegistry } from "../modules/gateway/ModelRegistry";
import { TrafficMetrics } from "../modules/gateway/TrafficMetrics";
import { CanaryBoard } from "../modules/gateway/CanaryBoard";
import { Playground } from "../modules/gateway/Playground";
import { EmbeddingLab } from "../modules/gateway/EmbeddingLab";
import { KnowledgeBase } from "../modules/gateway/KnowledgeBase";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubFetchDown() {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
}

describe("Gateway 正身页", () => {
  it("时钟核心页：降级态渲染表盘/指针/中央心跳/三徽标/降级徽标", async () => {
    stubFetchDown();
    render(<GatewayOverview />);
    expect(screen.getByTestId("gateway-overview-page")).toBeInTheDocument();
    expect(screen.getByTestId("gw-clock")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("gw-clock-hand")).toBeInTheDocument();
    });
    expect(screen.getByTestId("gw-center-qps")).toBeInTheDocument();
    expect(screen.getByTestId("gw-center-clock")).toBeInTheDocument();
    expect(screen.getByTestId("gw-badge-online")).toBeInTheDocument();
    expect(screen.getByTestId("gw-badge-tokens")).toBeInTheDocument();
    expect(screen.getByTestId("gw-badge-success")).toBeInTheDocument();
    expect(screen.getByTestId("gw-degraded-badge")).toBeInTheDocument();
    // 六个上游位健康点（样例数据 id：chat-primary 等）
    expect(screen.getByTestId("gw-upstream-dot-chat-primary")).toBeInTheDocument();
    expect(screen.getByTestId("gw-upstream-dot-shadow")).toBeInTheDocument();
    // 上游明细卡
    expect(screen.getByTestId("gw-card-chat-primary")).toBeInTheDocument();
  });

  it("模型注册表页：降级态渲染管控表与徽标（E1 v2，原上游卡断言随有意变更更新）", async () => {
    stubFetchDown();
    render(<ModelRegistry />);
    expect(screen.getByTestId("gateway-models-page")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("registry-manage-table")).toBeInTheDocument();
    });
    expect(screen.getByTestId("gw-degraded-badge")).toBeInTheDocument();
  });

  it("流量观测页：三件套指标 + 预算水位线", async () => {
    stubFetchDown();
    render(<TrafficMetrics />);
    expect(screen.getByTestId("gateway-traffic-page")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("traffic-metric-req")).toBeInTheDocument();
    });
    expect(screen.getByTestId("traffic-metric-ttft")).toBeInTheDocument();
    expect(screen.getByTestId("traffic-metric-rollback")).toBeInTheDocument();
    expect(screen.getByTestId("traffic-budget")).toBeInTheDocument();
    expect(screen.getByTestId("traffic-budget-bar")).toBeInTheDocument();
  });

  it("灰度看板页：只读边界 + 事件时间线降级样例", async () => {
    stubFetchDown();
    render(<CanaryBoard />);
    expect(screen.getByTestId("gateway-canary-page")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("canary-timeline")).toBeInTheDocument();
    });
    expect(screen.getByTestId("canary-event-0")).toBeInTheDocument();
    expect(screen.getByTestId("gw-degraded-badge")).toBeInTheDocument();
  });

  it("调试台/向量实验室/知识库页可达（占位含 testid）", () => {
    stubFetchDown();
    render(<Playground />);
    expect(screen.getByTestId("gateway-playground-page")).toBeInTheDocument();
    cleanup();
    render(<EmbeddingLab />);
    expect(screen.getByTestId("gateway-embeddings-page")).toBeInTheDocument();
    cleanup();
    render(<KnowledgeBase />);
    expect(screen.getByTestId("gateway-knowledge-page")).toBeInTheDocument();
  });
});
