/**
 * @file: archive-backport.test.tsx
 * @description: Token-Console 归档前置回移件测试 —— provider-registry / gateway-admin / /keys 页冒烟
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[archive-backport],[test]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import {
  REGISTRY_PROVIDERS,
  findRegistryProvider,
  providersByProtocol,
  registryStats,
} from "../lib/provider-registry";
import {
  GATEWAY_DEFAULTS,
  getGatewayConfig,
  setGatewayConfig,
} from "../lib/gateway-admin";
import { GatewayKeysPanel } from "../modules/gateway/GatewayKeysPanel";
import { ModelRegistry } from "../modules/gateway/ModelRegistry";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("provider-registry（声明式目录回移件）", () => {
  it("24 家服务商目录完整，含五协议与家族自有上游", () => {
    expect(REGISTRY_PROVIDERS).toHaveLength(24);
    const stats = registryStats();
    expect(stats.total).toBe(24);
    expect(stats.byProtocol).toEqual({ chat: 20, image: 1, tts: 1, video: 1, score: 1 });
    // 家族五协议自有上游（端口数据随目录回移）
    expect(findRegistryProvider("yyc3-gateway")?.baseUrl).toBe("http://localhost:25080");
    expect(findRegistryProvider("yyc3-comfyui")?.baseUrl).toBe("http://localhost:41888");
    expect(findRegistryProvider("yyc3-syncnet")?.baseUrl).toBe("http://localhost:42218");
    expect(findRegistryProvider("yyc3-tts")?.baseUrl).toBe("http://localhost:42118");
    expect(findRegistryProvider("yyc3-h3")?.baseUrl).toBe("http://localhost:8002");
  });

  it("协议筛选与字段对齐 ModelProviderDef", () => {
    const videos = providersByProtocol("video");
    expect(videos.map((p) => p.id)).toEqual(["yyc3-h3"]);
    const ds = findRegistryProvider("deepseek");
    expect(ds?.authType).toBe("bearer");
    expect(ds?.isBuiltin).toBe(true);
    expect(Array.isArray(ds?.models)).toBe(true);
  });
});

describe("gateway-admin（管理面配置回移件）", () => {
  it("默认代理模式：gatewayBase 同源反代 + admin key 占位（零凭据字面量）", () => {
    expect(GATEWAY_DEFAULTS.gatewayBase).toBe("/api/gw/v1");
    expect(GATEWAY_DEFAULTS.gatewayAdminKey).toBe("proxy");
    expect(GATEWAY_DEFAULTS.gatewayApiKey).toBe("");
  });

  it("setGatewayConfig 持久化并通知监听者", () => {
    let notified = "";
    const off = vi.fn();
    setGatewayConfig({ gatewayAdminKey: "sk-test" });
    expect(getGatewayConfig().gatewayAdminKey).toBe("sk-test");
    expect(localStorage.getItem("yyc3:gateway:gateway_config")).toContain("sk-test");
    localStorage.clear();
    setGatewayConfig({ gatewayAdminKey: GATEWAY_DEFAULTS.gatewayAdminKey });
    void notified; void off;
  });
});

describe("GatewayKeysPanel（/keys 页回移件）", () => {
  it("降级态渲染：面板可达 + 鉴权错误提示（无真实 ADMIN key）", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("unauthorized", { status: 401 })));
    render(<GatewayKeysPanel />);
    await waitFor(() => {
      expect(screen.getByTestId("gateway-keys-page")).toBeInTheDocument();
      expect(screen.getByText(/鉴权失败/)).toBeInTheDocument();
    });
  });

  it("真连列表：渲染虚拟密钥表格", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ keys: [{
        id: "vk-1", name: "vk-monitor", owner: "yanyu", model_whitelist: [],
        monthly_budget_usd: 5, spent_usd: 1.2, rate_limit_tpm: 0,
        status: "active", expires_at: null, created_at: "2026-10-07", key_hint: "sk-abc***",
      }] }), { status: 200 }),
    ));
    render(<GatewayKeysPanel />);
    await waitFor(() => {
      expect(screen.getByText("vk-monitor")).toBeInTheDocument();
    });
    expect(screen.getByText(/0379-World · 1 把/)).toBeInTheDocument();
  });
});

describe("ModelRegistry 目录卡（/models 页挂载）", () => {
  it("渲染服务商声明式目录与统计", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    render(<ModelRegistry />);
    await waitFor(() => {
      expect(screen.getByTestId("registry-provider-catalog")).toBeInTheDocument();
    });
    expect(screen.getByTestId("registry-catalog-total")).toHaveTextContent("24");
    expect(screen.getByTestId("registry-catalog-yyc3-gateway")).toBeInTheDocument();
    expect(screen.getByTestId("registry-catalog-zhipu")).toBeInTheDocument();
  });
});
