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
import { render, screen, cleanup, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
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
    render(<MemoryRouter><GatewayOverview /></MemoryRouter>);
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

  it("仪表盘化（monitor 范式）：告警横幅/状态条/KPI 六卡/趋势图/环形/真实资产/端点矩阵/A2A 编队", async () => {
    stubFetchDown();
    render(<MemoryRouter><GatewayOverview /></MemoryRouter>);
    // 告警横幅 + 状态条（降级态黄横幅 + 样例徽标复用）
    await waitFor(() => {
      expect(screen.getByTestId("gw-alert-banner")).toBeInTheDocument();
    });
    expect(screen.getByTestId("gw-status-strip")).toBeInTheDocument();
    // KPI 统计卡行（六卡，监控中心范式）
    expect(screen.getByTestId("gw-kpi-row")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-qps")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-ttft")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-online")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-tokens")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-success")).toBeInTheDocument();
    expect(screen.getByTestId("gw-kpi-rollback")).toBeInTheDocument();
    // 趋势图与负载环形（recharts 容器）
    expect(screen.getByTestId("gw-trend-chart")).toBeInTheDocument();
    expect(screen.getByTestId("gw-donut")).toBeInTheDocument();
    // 真实模型资产表（真源：YYC3-MODELS-HUB du 实测）
    expect(screen.getByTestId("gw-assets-table")).toBeInTheDocument();
    expect(screen.getByTestId("gw-asset-deepseek-v4-flash")).toBeInTheDocument();
    expect(screen.getByTestId("gw-asset-glm-5.3-flash")).toBeInTheDocument();
    expect(screen.getByTestId("gw-asset-qwen3-embedding-8b")).toBeInTheDocument();
    // 对外端点矩阵（X-API-Key · chat+models 现役）
    expect(screen.getByTestId("gw-endpoints-strip")).toBeInTheDocument();
    expect(screen.getByText("/v1/chat/completions")).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.textContent === "X-API-Key · 2/6 现役")).toBeInTheDocument();
    // A2A Agent 编队（八位 + 治理 25700）
    expect(screen.getByTestId("gw-a2a-strip")).toBeInTheDocument();
    expect(screen.getByTestId("gw-agent-yanqi_qianhang")).toBeInTheDocument();
    expect(screen.getByTestId("gw-agent-zhiyu_bole")).toBeInTheDocument();
  });

  it("样例拓扑对齐真实（API 衔接文档）：NAS Ollama 备用位 + embed/rerank 恢复中 + GLM Shadow 轮换位", async () => {
    stubFetchDown();
    render(<MemoryRouter><GatewayOverview /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByTestId("gw-card-chat-standby")).toBeInTheDocument();
    });
    // 备用位 = NAS Ollama 本地池（降级链第 3 环，非虚构排队位）
    expect(screen.getByText("NAS Ollama 本地池 (:11434)")).toBeInTheDocument();
    expect(screen.getByText("deepseek-v4-flash (N1 :8001 TP=2)")).toBeInTheDocument();
    expect(screen.getByText("Qwen3-Embedding-8B (N2 :8100)")).toBeInTheDocument();
    expect(screen.getByText("Qwen3-Reranker-8B (N2 :8101)")).toBeInTheDocument();
    expect(screen.getByText("GLM-5.3-Flash (Shadow 轮换位)")).toBeInTheDocument();
    expect(screen.getByText("A2A 治理中枢 (N2 :25700)")).toBeInTheDocument();
    // embed/rerank 恢复中 = 劣化（黄）健康点（fill 为 SVG 属性）
    const embedDot = screen.getByTestId("gw-upstream-dot-embed");
    expect(embedDot.getAttribute("fill")).toBe("#ffdd00");
  });

  it("模型注册表页：降级态渲染管控表与徽标（E1 v2，原上游卡断言随有意变更更新）", async () => {
    stubFetchDown();
    render(<ModelRegistry />);
    expect(screen.getByTestId("gateway-models-page")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("registry-manage-table")).toBeInTheDocument();
      // 徽标与管控表同为异步批次渲染（CI 慢调度下分帧出现）
      expect(screen.getByTestId("gw-degraded-badge")).toBeInTheDocument();
    });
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
      // 事件行异步渲染（CI 慢调度下 timeline 先于 event-0 出现）
      expect(screen.getByTestId("canary-event-0")).toBeInTheDocument();
    });
    expect(screen.getByTestId("gw-degraded-badge")).toBeInTheDocument();
  });

  it("调试台/向量实验室/知识库页可达（占位含 testid）", async () => {
    stubFetchDown();
    render(<Playground />);
    expect(screen.getByTestId("gateway-playground-page")).toBeInTheDocument();
    cleanup();
    render(<EmbeddingLab />);
    expect(screen.getByTestId("gateway-embeddings-page")).toBeInTheDocument();
    cleanup();
    render(<KnowledgeBase />);
    expect(screen.getByTestId("gateway-knowledge-page")).toBeInTheDocument();
    // 收敛异步 reload：防 jsdom 环境销毁后 setDocs 触发 "window is not defined"（CI 慢调度暴露）
    await act(async () => {});
  });
});
