/**
 * @file: connection-test-engine.test.ts
 * @description: 统一连接测试引擎全覆盖 — 云端 AI 四步流水线 / Ollama 智能闭环 / WebSocket / 系统诊断
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[engine],[connection-test]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  testAIConnection,
  testWebSocketConnection,
  runFullSystemDiagnostic,
} from "../lib/connection-test-engine";
import type { AIConnectionConfig, ConnectionTestResult } from "../lib/connection-test-engine";

// ============================================================
// fetch 路由 mock
// ============================================================

type Route = {
  match: (url: string, init?: RequestInit) => boolean;
  respond: (url: string, init?: RequestInit) => unknown;
};

let routes: Route[] = [];

function mockRoute(match: Route["match"], respond: Route["respond"]) {
  routes.push({ match, respond });
}

const okRes = (body = "{}", status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  statusText: "OK",
  text: async () => body,
});

beforeEach(() => {
  routes = [];
  global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    for (const r of routes) {
      if (r.match(url, init)) {
        return r.respond(url, init) as Promise<Response>;
      }
    }
    throw new Error(`no-mock-route: ${url}`);
  }) as unknown as typeof fetch;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// ============================================================
// 配置工厂
// ============================================================

const cloudConfig = (over: Partial<AIConnectionConfig> = {}): AIConnectionConfig => ({
  providerId: "zhipu",
  providerLabel: "智谱",
  baseUrl: "https://open.bigmodel.cn/v1/",
  authType: "api-key",
  apiKey: "sk-test",
  modelId: "glm-4",
  modelName: "GLM-4",
  isLocal: false,
  ...over,
});

const localConfig = (over: Partial<AIConnectionConfig> = {}): AIConnectionConfig => ({
  providerId: "ollama",
  providerLabel: "Ollama",
  baseUrl: "http://localhost:11434",
  authType: "none",
  apiKey: "",
  modelId: "qwen2.5:7b",
  modelName: "qwen2.5",
  isLocal: true,
  ...over,
});

const tagsBody = (models: Array<{ name: string; details?: { family?: string } }>) =>
  JSON.stringify({ models });

// ============================================================
// 云端 AI 流水线
// ============================================================

describe("testAIConnection — 云端流水线", () => {
  it("全通路径：可达性 + CORS 预检 + Key 认证全 pass", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes("pong"));
    mockRoute((u, i) => u.endsWith("/chat/completions") && i?.method === "OPTIONS", () =>
      okRes("", 204),
    );
    mockRoute((u, i) => u.endsWith("/chat/completions") && i?.method === "POST", () =>
      okRes(JSON.stringify({ choices: [{ message: { role: "assistant", content: "ok" } }] })),
    );

    const r = await testAIConnection(cloudConfig());

    expect(r.id).toBe("ai-zhipu-glm-4");
    expect(r.category).toBe("ai");
    expect(r.name).toBe("智谱 / GLM-4");
    expect(r.color).toBe("#00d4ff");
    expect(r.steps.map((s) => s.label)).toEqual(["网络可达性", "CORS 跨域检测", "API Key 认证"]);
    expect(r.steps.every((s) => s.status === "pass")).toBe(true);
    expect(r.overallStatus).toBe("pass");
    expect(r.completedAt).toBeDefined();
    expect(r.totalLatencyMs).toBeGreaterThanOrEqual(0);
  });

  it("认证请求带 Bearer 头与最小 payload", async () => {
    let captured: RequestInit | undefined;
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute(
      (u, i) => i?.method === "POST",
      (_u, i) => {
        captured = i;
        return okRes();
      },
    );
    await testAIConnection(cloudConfig());
    const headers = captured!.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer sk-test");
    expect(JSON.parse(String(captured!.body)).max_tokens).toBe(1);
  });

  it("无 API Key 时认证步骤跳过且整体仍 pass", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 200));
    mockRoute((u, i) => i?.method === "POST", () => okRes());
    const r = await testAIConnection(cloudConfig({ apiKey: "" }));
    const auth = r.steps.find((s) => s.label === "API Key 认证")!;
    expect(auth.status).toBe("skip");
    expect(r.overallStatus).toBe("pass");
  });

  it("服务器慢响应 (≥4500ms) → 可达性 warn", async () => {
    vi.useFakeTimers();
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => {
      vi.advanceTimersByTime(4600);
      return okRes();
    });
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes());
    const r = await testAIConnection(cloudConfig());
    expect(r.steps[0].status).toBe("warn");
    expect(r.steps[0].detail).toContain("响应慢或不可达");
  });

  it("CORS 预检被拒 → fail + 代理建议", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute(
      (u, i) => i?.method === "OPTIONS",
      () => {
        throw new TypeError("Failed to fetch");
      },
    );
    const r = await testAIConnection(cloudConfig());
    expect(r.steps[1].status).toBe("fail");
    expect(r.steps[1].detail).toContain("CORS 预检被拒绝");
    expect(r.suggestion).toContain("CORS 代理");
    expect(r.overallStatus).toBe("fail");
  });

  it("CORS 预检 HTTP 500 → warn 异常分支", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("err", 500));
    mockRoute((u, i) => i?.method === "POST", () => okRes());
    const r = await testAIConnection(cloudConfig());
    expect(r.steps[1].status).toBe("warn");
    expect(r.steps[1].detail).toContain("预检异常");
  });

  it("预检网络拒绝 (ECONNREFUSED) → warn 而非 fail", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute(
      (u, i) => i?.method === "OPTIONS",
      () => {
        throw new Error("connect ECONNREFUSED 127.0.0.1:443");
      },
    );
    mockRoute((u, i) => i?.method === "POST", () => okRes());
    const r = await testAIConnection(cloudConfig());
    expect(r.steps[1].status).toBe("warn");
  });

  it.each([
    [401, "API Key 无效或已过期", /API Key/],
    [403, "无权访问", null],
    [429, "限流", null],
  ] as const)("认证 HTTP %i 分支", async (status, detailFrag, suggestionRe) => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes("{}", status));
    const r = await testAIConnection(cloudConfig());
    const auth = r.steps.find((s) => s.label === "API Key 认证")!;
    expect(auth.detail).toContain(detailFrag);
    if (status === 401) expect(auth.status).toBe("fail");
    if (status === 403) {
      expect(auth.status).toBe("fail");
      expect(auth.detail).toContain("GLM-4");
    }
    if (status === 429) expect(auth.status).toBe("warn");
    if (suggestionRe) expect(r.suggestion).toMatch(suggestionRe);
  });

  it("认证响应 body 含 Unauthorized (非 401) → fail", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes('{"error":"Unauthorized request"}', 400));
    const r = await testAIConnection(cloudConfig());
    expect(r.steps.find((s) => s.label === "API Key 认证")!.status).toBe("fail");
  });

  it("认证请求被 CORS 拦截 → fail 需配置代理", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute(
      (u, i) => i?.method === "POST",
      () => {
        throw new TypeError("net::ERR_FAILED");
      },
    );
    const r = await testAIConnection(cloudConfig());
    const auth = r.steps.find((s) => s.label === "API Key 认证")!;
    expect(auth.status).toBe("fail");
    expect(auth.detail).toContain("CORS");
  });

  it("认证 HTTP 500 → fail 且 detail 含状态码与 body 片段", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes("internal boom", 500));
    const r = await testAIConnection(cloudConfig());
    const auth = r.steps.find((s) => s.label === "API Key 认证")!;
    expect(auth.status).toBe("fail");
    expect(auth.detail).toContain("HTTP 500");
    expect(auth.detail).toContain("internal boom");
  });

  it("代理通道转发成功 → pass", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u) => !u.includes("proxy"), () => okRes());
    mockRoute(
      (u) => u.includes("proxy.example") && u.endsWith("/chat/completions"),
      () => okRes(),
    );
    const r = await testAIConnection(cloudConfig({ proxyUrl: "https://proxy.example/" }));
    const proxy = r.steps.find((s) => s.label === "CORS 代理通道")!;
    expect(proxy.status).toBe("pass");
  });

  it("代理不可达 → fail 含错误信息", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u) => !u.includes("proxy"), () => okRes());
    mockRoute(
      (u) => u.includes("proxy.example"),
      () => {
        throw new Error("proxy down");
      },
    );
    const r = await testAIConnection(cloudConfig({ proxyUrl: "https://proxy.example" }));
    const proxy = r.steps.find((s) => s.label === "CORS 代理通道")!;
    expect(proxy.status).toBe("fail");
    expect(proxy.detail).toContain("proxy down");
  });

  it("走代理时认证请求 URL 以代理为前缀", async () => {
    let authUrl = "";
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute(
      (u) => u.endsWith("/chat/completions") && u.includes("open.bigmodel") && u.includes("proxy"),
      (u) => {
        authUrl = u;
        return okRes();
      },
    );
    mockRoute((u) => u.includes("proxy.example"), () => okRes());
    await testAIConnection(cloudConfig({ proxyUrl: "https://proxy.example/v1" }));
    expect(authUrl).toContain("proxy.example/v1/https");
  });
});

// ============================================================
// Ollama 本地闭环
// ============================================================

describe("testAIConnection — Ollama 本地流水线", () => {
  it("在线全通：端点 + 模型列表 + 推理", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "qwen2.5:7b" }])));
    mockRoute((u) => u.includes("/chat"), () => okRes(JSON.stringify({ message: { content: "pong" } })));
    const r = await testAIConnection(localConfig());
    expect(r.category).toBe("ollama");
    expect(r.color).toBe("#00ff88");
    expect(r.steps.map((s) => s.label)).toEqual(["Ollama 端点", "模型列表", "推理测试"]);
    expect(r.steps.every((s) => s.status === "pass")).toBe(true);
    expect(r.overallStatus).toBe("pass");
  });

  it("模型未安装 → warn + ollama pull 建议", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "llama3" }])));
    mockRoute((u) => u.includes("/chat"), () => okRes());
    const r = await testAIConnection(localConfig());
    const list = r.steps.find((s) => s.label === "模型列表")!;
    expect(list.status).toBe("warn");
    expect(list.detail).toContain("llama3");
    expect(r.suggestion).toContain("ollama pull qwen2.5:7b");
  });

  it("嵌入模型被过滤，推理切换到首个对话模型", async () => {
    let chatBody = "";
    mockRoute(
      (u) => u.includes("/tags"),
      () => okRes(tagsBody([{ name: "nomic-embed" }, { name: "llama3" }])),
    );
    mockRoute(
      (u) => u.includes("/chat"),
      (_u, i) => {
        chatBody = String(i?.body);
        return okRes();
      },
    );
    await testAIConnection(localConfig({ modelId: "nomic-embed", modelName: "nomic-embed" }));
    expect(JSON.parse(chatBody).model).toBe("llama3");
  });

  it("bert family 模型被过滤", async () => {
    let chatBody = "";
    mockRoute(
      (u) => u.includes("/tags"),
      () => okRes(tagsBody([{ name: "bge-m3", details: { family: "bert" } }, { name: "qwen2.5:7b" }])),
    );
    mockRoute(
      (u) => u.includes("/chat"),
      (_u, i) => {
        chatBody = String(i?.body);
        return okRes();
      },
    );
    await testAIConnection(localConfig());
    expect(JSON.parse(chatBody).model).toBe("qwen2.5:7b");
  });

  it("推理 400 model not found → warn + pull 建议", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "qwen2.5:7b" }])));
    mockRoute(
      (u) => u.includes("/chat"),
      () => okRes(JSON.stringify({ error: 'model "qwen2.5:7b" not found' }), 400),
    );
    const r = await testAIConnection(localConfig());
    const step = r.steps.find((s) => s.label === "推理测试")!;
    expect(step.status).toBe("warn");
    expect(r.suggestion).toContain("ollama pull");
  });

  it("推理 400 嵌入模型不支持对话 → warn + 换模型建议", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "nomic-embed" }])));
    mockRoute(
      (u) => u.includes("/chat"),
      () => okRes(JSON.stringify({ error: "nomic-embed does not support chat" }), 400),
    );
    const r = await testAIConnection(localConfig({ modelId: "nomic-embed", modelName: "nomic-embed" }));
    const step = r.steps.find((s) => s.label === "推理测试")!;
    expect(step.status).toBe("warn");
    expect(step.detail).toContain("嵌入模型");
    expect(r.suggestion).toContain("不支持对话推理");
  });

  it("推理 400 错误串同时含 model 与 does not support chat → 走嵌入模型分支（遮蔽修复）", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "nomic-embed" }])));
    mockRoute(
      (u) => u.includes("/chat"),
      () => okRes(JSON.stringify({ error: 'model "nomic-embed" does not support chat' }), 400),
    );
    const r = await testAIConnection(localConfig({ modelId: "nomic-embed", modelName: "nomic-embed" }));
    const step = r.steps.find((s) => s.label === "推理测试")!;
    expect(step.detail).toContain("嵌入模型");
    expect(r.suggestion).toContain("不支持对话推理");
    expect(r.suggestion).not.toContain("ollama pull");
  });

  it("推理 400 其他错误 → warn + 格式错误建议", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "qwen2.5:7b" }])));
    mockRoute((u) => u.includes("/chat"), () => okRes(JSON.stringify({ error: "bad payload" }), 400));
    const r = await testAIConnection(localConfig());
    expect(r.suggestion).toContain("推理请求格式错误");
  });

  it("推理 400 body 非 JSON 时透传原始错误", async () => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "qwen2.5:7b" }])));
    mockRoute((u) => u.includes("/chat"), () => okRes("plain text oops", 400));
    const r = await testAIConnection(localConfig());
    const step = r.steps.find((s) => s.label === "推理测试")!;
    expect(step.status).toBe("warn");
    expect(step.detail).toContain("HTTP 400");
    expect(r.suggestion).toContain("推理请求格式错误");
  });

  it.each([[404, "warn"], [500, "fail"]] as const)("推理 HTTP %i → %s", async (status, expected) => {
    mockRoute((u) => u.includes("/tags"), () => okRes(tagsBody([{ name: "qwen2.5:7b" }])));
    mockRoute((u) => u.includes("/chat"), () => okRes("{}", status));
    const r = await testAIConnection(localConfig());
    expect(r.steps.find((s) => s.label === "推理测试")!.status).toBe(expected);
  });

  it("端点连接拒绝 → fail + 智能诊断 + 启动建议", async () => {
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        throw new Error("net::ERR_CONNECTION_REFUSED");
      },
    );
    const r = await testAIConnection(localConfig());
    expect(r.steps[0].status).toBe("fail");
    const diag = r.steps.filter((s) => s.label === "智能诊断").pop()!;
    expect(diag.status).toBe("warn");
    expect(diag.detail).toContain("localhost:11434");
    expect(r.suggestion).toContain("ollama serve");
    expect(r.overallStatus).toBe("fail");
  });

  it("端点超时 → 诊断含端口检查建议", async () => {
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        throw new Error("AbortError: The operation was aborted");
      },
    );
    const r = await testAIConnection(localConfig());
    expect(r.suggestion).toContain("curl");
  });

  it("非 localhost 主机 → OLLAMA_HOST=0.0.0.0 建议", async () => {
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        throw new Error("net::ERR_CONNECTION_REFUSED");
      },
    );
    const r = await testAIConnection(localConfig({ baseUrl: "http://192.168.1.5:11434" }));
    expect(r.suggestion).toContain("OLLAMA_HOST=0.0.0.0");
  });

  it("非默认端口 → 端口确认建议", async () => {
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        throw new Error("net::ERR_CONNECTION_REFUSED");
      },
    );
    const r = await testAIConnection(localConfig({ baseUrl: "http://localhost:11500" }));
    expect(r.suggestion).toContain("11500");
  });

  it("端点 CORS 错误 → warn + no-cors 探测成功分支", async () => {
    let call = 0;
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        call += 1;
        if (call === 1) throw new TypeError("Failed to fetch");
        return okRes(tagsBody([{ name: "qwen2.5:7b" }]));
      },
    );
    mockRoute((u) => u.includes("/chat"), () => okRes());
    const r = await testAIConnection(localConfig());
    expect(r.steps[0].status).toBe("warn");
    expect(r.steps[0].detail).toContain("OLLAMA_ORIGINS");
    expect(r.steps.find((s) => s.label === "no-cors 探测")!.status).toBe("pass");
  });

  it("端点 CORS + no-cors 也慢 → 探测 fail", async () => {
    vi.useFakeTimers();
    let call = 0;
    mockRoute(
      (u) => u.includes("/tags"),
      () => {
        call += 1;
        if (call === 1) throw new TypeError("Failed to fetch");
        vi.advanceTimersByTime(4100);
        return okRes(tagsBody([]));
      },
    );
    const r = await testAIConnection(localConfig());
    expect(r.steps.find((s) => s.label === "no-cors 探测")!.status).toBe("fail");
    expect(r.steps.find((s) => s.label === "no-cors 探测")!.detail).toBe("服务不可达");
  });
});

// ============================================================
// WebSocket 通道
// ============================================================

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  protocol = "";
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((ev: { code: number; reason?: string }) => void) | null = null;
  closed = false;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  close() {
    this.closed = true;
  }

  simulateOpen() {
    this.onopen?.();
  }

  simulateError() {
    this.onerror?.();
  }

  simulateClose(code = 1006, reason = "server-down") {
    this.onclose?.({ code, reason });
  }
}

function installWs(throwOnUrl?: string) {
  MockWebSocket.instances = [];
  vi.stubGlobal(
    "WebSocket",
    class extends MockWebSocket {
      constructor(url: string) {
        if (throwOnUrl && url === throwOnUrl) {
          throw new Error("Invalid URL");
        }
        super(url);
      }
    },
  );
}

describe("testWebSocketConnection", () => {
  it("握手成功 → 端点解析 + WS 握手 pass", async () => {
    installWs();
    const p = testWebSocketConnection("ws://localhost:3113/ws");
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateOpen();
    const r = await p;
    expect(r.id).toBe("ws-main");
    expect(r.category).toBe("websocket");
    // 修复后：onopen 定稿同名「端点解析」步骤而非追加 → 无 running 残留，overall 收敛为 pass
    expect(r.steps.map((s) => s.status)).toEqual(["pass", "pass"]);
    expect(r.steps.filter((s) => s.status === "pass")).toHaveLength(2);
    expect(r.overallStatus).toBe("pass");
  });

  it("默认 URL 基于当前 origin 推导", async () => {
    installWs();
    const p = testWebSocketConnection();
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateOpen();
    await p;
    expect(MockWebSocket.instances[0].url).toContain("/ws");
  });

  it("握手失败 → fail + 排查建议", async () => {
    installWs();
    const p = testWebSocketConnection("ws://localhost:3113/ws");
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateError();
    const r = await p;
    expect(r.overallStatus).toBe("fail");
    expect(r.suggestion).toContain("WS 服务");
  });

  it("服务器在握手前主动关闭 → warn", async () => {
    installWs();
    const p = testWebSocketConnection("ws://localhost:3113/ws");
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateClose(1000, "bye");
    const r = await p;
    const close = r.steps.find((s) => s.label === "WS 关闭")!;
    expect(close.status).toBe("warn");
    expect(close.detail).toContain("code: 1000");
    expect(r.overallStatus).toBe("warn");
  });

  it("构造 WebSocket 抛错 → 端点解析 fail", async () => {
    installWs("ws://bad/url");
    const r = await testWebSocketConnection("ws://bad/url");
    const resolveStep = r.steps.filter((s) => s.label === "端点解析").pop()!;
    expect(resolveStep.status).toBe("fail");
    expect(resolveStep.detail).toContain("无法创建 WebSocket");
    expect(r.overallStatus).toBe("fail");
  });

  it("10 秒未握手 → 握手超时 fail", async () => {
    vi.useFakeTimers();
    installWs();
    const p = testWebSocketConnection("ws://localhost:3113/ws");
    await vi.advanceTimersByTimeAsync(10001);
    const r = await p;
    expect(r.steps.find((s) => s.label === "握手超时")!.status).toBe("fail");
  });
});

// ============================================================
// 一键系统诊断
// ============================================================

describe("runFullSystemDiagnostic", () => {
  function installHappyCloud() {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes());
  }

  it("云端 + WS 全过 → healthScore 100", async () => {
    installHappyCloud();
    installWs();
    const diagPromise = runFullSystemDiagnostic({ aiConfigs: [cloudConfig()] });
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateOpen();
    const d = await diagPromise;
    // WS 成功路径无 running 残留 → 全 pass，健康分满分
    expect(d.summary).toEqual({ total: 2, passed: 2, warned: 0, failed: 0, skipped: 0 });
    expect(d.healthScore).toBe(100);
    expect(d.topIssues).toEqual([]);
    expect(d.timestamp).toBeGreaterThan(0);
  });

  it("warn 计半分：1 pass + 1 warn(429) + WS pass → 83 分", async () => {
    installWs();
    const diagPromise = runFullSystemDiagnostic({
      aiConfigs: [cloudConfig(), cloudConfig({ providerId: "limited", modelId: "glm-4-flash", apiKey: "sk-limited" })],
      wsUrl: "ws://localhost:3113/ws",
    });
    // 两个云端请求并发；限流方第二个 POST 返回 429
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    let postCalls = 0;
    mockRoute(
      (u, i) => i?.method === "POST",
      (_u, i) => {
        const headers = i?.headers as Record<string, string>;
        if (headers?.Authorization === "Bearer sk-test") return okRes();
        postCalls += 1;
        return okRes("{}", 429);
      },
    );
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateOpen();
    const d = await diagPromise;
    expect(postCalls).toBe(1);
    const warned = d.tests.filter((t) => t.overallStatus === "warn");
    // 仅 429 云端 warn；WS 成功路径已无 running 残留
    expect(warned).toHaveLength(1);
    // (1 pass + 1×0.5 + 1 pass) / 3 = 83
    expect(d.healthScore).toBe(83);
  });

  it("失败项收敛进 topIssues（含建议）", async () => {
    mockRoute((u) => u === "https://open.bigmodel.cn/v1", () => okRes());
    mockRoute((u, i) => i?.method === "OPTIONS", () => okRes("", 204));
    mockRoute((u, i) => i?.method === "POST", () => okRes("{}", 401));
    installWs();
    const diagPromise = runFullSystemDiagnostic({ aiConfigs: [cloudConfig()] });
    await vi.waitFor(() => expect(MockWebSocket.instances.length).toBe(1));
    MockWebSocket.instances[0].simulateError();
    const d = await diagPromise;
    expect(d.summary.failed).toBe(2);
    expect(d.healthScore).toBe(0);
    expect(d.topIssues.length).toBe(2);
    expect(d.topIssues[0]).toContain("[智谱 / GLM-4]");
  });

  it("testWs:false 跳过 WS 通道", async () => {
    installHappyCloud();
    const d = await runFullSystemDiagnostic({ aiConfigs: [cloudConfig()], testWs: false });
    expect(d.summary.total).toBe(1);
    expect(d.tests.every((t) => t.category !== "websocket")).toBe(true);
  });

  it("空配置 + 无 WS → healthScore 0 且不崩溃", async () => {
    const d = await runFullSystemDiagnostic({ aiConfigs: [], testWs: false });
    expect(d.summary.total).toBe(0);
    expect(d.healthScore).toBe(0);
    expect(d.tests).toEqual([]);
  });
});
