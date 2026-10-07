/**
 * @file: useBigModelSDK.test.ts
 * @description: 大模型 SDK Hook 全覆盖 — 会话管理/Mock 双模式/OpenAI+Ollama 解析/SSE 流式/中断/连接测试/统计
 * @author: YanYuCloudCube Team
 * @version: v1.1.0（gateway 部署版，源与 dev 同 md5）
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[hook],[sdk]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

import { useBigModelSDK, PROVIDER_CAPABILITIES } from "../hooks/useBigModelSDK";
import { useSDKSessionSlice } from "../store/slices/sdk-session-slice";
import type { ConfiguredModel } from "../types";

const cloudModel = (over: Partial<ConfiguredModel> = {}): ConfiguredModel => ({
  id: "m1",
  providerId: "zhipu",
  providerLabel: "智谱",
  model: "glm-4",
  apiKey: "sk-test",
  baseUrl: "https://open.bigmodel.cn/v1",
  createdAt: Date.now(),
  lastUsed: null,
  status: "active",
  ...over,
});

const ollamaModel = (over: Partial<ConfiguredModel> = {}): ConfiguredModel =>
  cloudModel({ id: "m2", providerId: "ollama", providerLabel: "Ollama", model: "qwen2.5:7b", apiKey: "", baseUrl: "http://localhost:11434", ...over });

const sse = (lines: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new TextEncoder().encode(lines.join("\n") + "\n"));
      c.close();
    },
  });

beforeEach(() => {
  vi.useFakeTimers();
  useSDKSessionSlice.getState().setChatSessions([]);
  useSDKSessionSlice.getState().setUsageStats({
    totalRequests: 0, totalTokensIn: 0, totalTokensOut: 0, avgLatencyMs: 0, lastRequestAt: null, errorCount: 0,
  });
  global.fetch = vi.fn() as unknown as typeof fetch;
});
afterEach(() => {
  vi.useRealTimers();
});

// ============================================================
// 会话管理 + 能力
// ============================================================

describe("useBigModelSDK — 会话与能力", () => {
  it("createSession：默认/自定义标题，置为活跃并持久化", () => {
    const { result } = renderHook(() => useBigModelSDK());
    let s1!: ReturnType<typeof result.current.createSession>;
    act(() => { s1 = result.current.createSession("glm-4"); });
    expect(s1.title).toMatch(/Chat/);
    expect(result.current.activeSessionId).toBe(s1.id);
    act(() => { result.current.createSession("glm-4", "调试会话"); });
    expect(result.current.sessions[0].title).toBe("调试会话"); // 新会话在最前
    expect(useSDKSessionSlice.getState().chatSessions).toHaveLength(2);
    expect(result.current.activeSession).toBeTruthy();
  });

  it("deleteSession：删除活跃会话清空 activeId；clearSessions 清空", () => {
    const { result } = renderHook(() => useBigModelSDK());
    let s1!: ReturnType<typeof result.current.createSession>;
    let s2!: ReturnType<typeof result.current.createSession>;
    act(() => { s1 = result.current.createSession("m"); s2 = result.current.createSession("m"); });
    act(() => { result.current.deleteSession(s2.id); });
    expect(result.current.activeSessionId).toBeNull(); // 删的是活跃会话
    act(() => { result.current.setActiveSessionId(s1.id); });
    act(() => { result.current.deleteSession(s2.id); }); // 删非活跃 → active 保持
    expect(result.current.activeSessionId).toBe(s1.id);
    act(() => { result.current.clearSessions(); });
    expect(result.current.sessions).toHaveLength(0);
  });

  it("getCapabilities / hasCapability / PROVIDER_CAPABILITIES", () => {
    const { result } = renderHook(() => useBigModelSDK());
    expect(PROVIDER_CAPABILITIES).toHaveLength(3);
    expect(result.current.getCapabilities("zhipu")).toContain("image-gen");
    expect(result.current.getCapabilities("deepseek")).toEqual(["chat", "chat-stream", "code-gen"]);
    expect(result.current.getCapabilities("nonexistent" as never)).toEqual([]);
    expect(result.current.hasCapability("ollama", "chat")).toBe(true);
    expect(result.current.hasCapability("deepseek", "image-gen")).toBe(false);
  });
});

// ============================================================
// sendMessage
// ============================================================

describe("useBigModelSDK — sendMessage", () => {
  it("Mock 模式：状态迁移/消息入会话/三类关键词回复/统计落账", async () => {
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("glm-4", "s").id; });

    let p = result.current.sendMessage(cloudModel({ apiKey: "" }), "系统状态", sid);
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    const r1 = await p;
    expect(r1.content).toContain("系统状态概览");
    expect(r1.finishReason).toBe("stop");
    expect(result.current.connectionStatus).toBe("connected");

    p = result.current.sendMessage(cloudModel({ apiKey: "" }), "有什么异常", sid);
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    expect((await p).content).toContain("异常模式");

    p = result.current.sendMessage(cloudModel({ apiKey: "" }), "你好", sid);
    await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
    const r3 = await p;
    expect(r3.content).toContain("Mock 模式");

    const session = result.current.sessions.find((s) => s.id === sid)!;
    expect(session.messages.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant", "user", "assistant"]);
    expect(result.current.usageStats.totalRequests).toBe(3);
    expect(result.current.usageStats.totalTokensIn).toBe("系统状态有什么异常你好".length);
  });

  it("真实模式 OpenAI 兼容解析 + CORS 代理 URL 拼接", async () => {
    let capturedUrl = ""; let capturedBody = "";
    global.fetch = vi.fn(async (u: RequestInfo | URL, i?: RequestInit) => {
      capturedUrl = String(u); capturedBody = String(i?.body);
      return {
        ok: true, status: 200,
        json: async () => ({ id: "resp-1", choices: [{ message: { content: "好的" }, finish_reason: "length" }], usage: { prompt_tokens: 7, completion_tokens: 3, total_tokens: 10 } }),
      };
    }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("glm-4", "s").id; });
    let p = result.current.sendMessage(cloudModel({ proxyUrl: "https://proxy.dev/" }), "hi", sid);
    const r = await p;
    expect(capturedUrl).toContain("https://proxy.dev/https://open.bigmodel.cn/v1/chat/completions");
    expect((global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].headers).toMatchObject({ Authorization: "Bearer sk-test" });
    expect(JSON.parse(capturedBody).temperature).toBe(0.7);
    expect(r.content).toBe("好的");
    expect(r.finishReason).toBe("length");
    expect(r.usage).toEqual({ promptTokens: 7, completionTokens: 3, totalTokens: 10 });
  });

  it("真实模式 Ollama 解析（message.content + eval 计数 + 无 Authorization）", async () => {
    let headers: Record<string, string> = {};
    global.fetch = vi.fn(async (_u, i?: RequestInit) => {
      headers = i?.headers as Record<string, string>;
      return {
        ok: true, status: 200,
        json: async () => ({ message: { content: "本地回答" }, prompt_eval_count: 4, eval_count: 6 }),
      };
    }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("q", "s").id; });
    const r = await result.current.sendMessage(ollamaModel(), "hi", sid);
    expect(headers["Authorization"]).toBeUndefined();
    expect(r.content).toBe("本地回答");
    expect(r.usage.totalTokens).toBe(10);
    expect(r.finishReason).toBe("stop");
  });

  it("网络 CORS 错误 → 友好提示（云端/Ollama 双文案）+ errorCount", async () => {
    global.fetch = vi.fn(async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    let r1!: Awaited<ReturnType<typeof result.current.sendMessage>>;
    let r2!: Awaited<ReturnType<typeof result.current.sendMessage>>;
    await act(async () => { r1 = await result.current.sendMessage(cloudModel(), "hi", sid); });
    expect(r1.finishReason).toBe("error");
    expect(r1.content).toContain("[CORS 跨域错误]");
    await act(async () => { r2 = await result.current.sendMessage(ollamaModel(), "hi", sid); });
    expect(r2.content).toContain("OLLAMA_ORIGINS");
    expect(result.current.connectionStatus).toBe("error");
    expect(result.current.usageStats.errorCount).toBe(2);
  });

  it.each([
    ["API 401: Unauthorized", "[认证失败]"],
    ["API 429: Too Many Requests", "[请求过频]"],
    ["API 503: Service Unavailable", "[服务端错误]"],
    ["AbortError: timeout", "[请求超时]"],
  ])("HTTP 错误分类：%s → %s", async (msg, frag) => {
    global.fetch = vi.fn(async () => { throw new Error(msg); }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    const r = await result.current.sendMessage(cloudModel(), "hi", sid);
    expect(r.content).toContain(frag);
  });

  it("非 ok 响应 → API {status} 抛错链路", async () => {
    global.fetch = vi.fn(async () => ({ ok: false, status: 500, statusText: "ISE" })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    const r = await result.current.sendMessage(cloudModel(), "hi", sid);
    expect(r.content).toContain("API 500");
  });
});

// ============================================================
// sendMessageStream
// ============================================================

describe("useBigModelSDK — sendMessageStream", () => {
  it("Mock 流式：逐字回调 + 汇总响应 + streaming 复位", async () => {
    const chunks: string[] = [];
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    let p = result.current.sendMessageStream(cloudModel({ apiKey: "" }), "异常", sid, (c) => chunks.push(c));
    await act(async () => { await vi.advanceTimersByTimeAsync(12000); }); // ~200 字 × ≤40ms
    const r = await p;
    expect(chunks.length).toBeGreaterThan(10);
    expect(chunks.join("")).toBe(r.content);
    expect(r.finishReason).toBe("stop");
    expect(result.current.streaming).toBe(false);
    expect(result.current.streamingContent).toBe("");
    expect(result.current.usageStats.totalRequests).toBe(1);
  });

  it("真实 SSE：delta 解析 + [DONE] + 坏行跳过", async () => {
    const lines = [
      'data: {"choices":[{"delta":{"content":"你"}}]}',
      "data: not-json",
      'data: {"choices":[{"delta":{"content":"好"}}]}',
      "data: [DONE]",
    ];
    global.fetch = vi.fn(async () => ({ ok: true, status: 200, body: sse(lines) })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    const seen: string[] = [];
    const r = await result.current.sendMessageStream(cloudModel(), "hi", sid, (c) => seen.push(c));
    expect(r.content).toBe("你好");
    expect(seen).toEqual(["你", "好"]);
  });

  it("真实 SSE Ollama 格式（message.content）", async () => {
    global.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      body: sse(['data: {"message":{"content":"答"}}', "data: [DONE]"]),
    })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    const r = await result.current.sendMessageStream(ollamaModel(), "hi", sid);
    expect(r.content).toBe("答");
  });

  it("流式失败 → 友好错误复位并计数", async () => {
    global.fetch = vi.fn(async () => { throw new Error("API 401: Unauthorized"); }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    let r!: Awaited<ReturnType<typeof result.current.sendMessageStream>>;
    await act(async () => { r = await result.current.sendMessageStream(cloudModel(), "hi", sid); });
    expect(r.finishReason).toBe("error");
    expect(result.current.streaming).toBe(false);
    expect(result.current.usageStats.errorCount).toBe(1);
  });

  it("流式响应无 body → 不可读错误", async () => {
    global.fetch = vi.fn(async () => ({ ok: true, status: 200, body: null })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    const r = await result.current.sendMessageStream(cloudModel(), "hi", sid);
    expect(r.content).toContain("请求失败");
  });

  it("abort() 复位流式状态", () => {
    const { result } = renderHook(() => useBigModelSDK());
    act(() => { result.current.abort(); });
    expect(result.current.streaming).toBe(false);
  });
});

// ============================================================
// testConnection + 统计
// ============================================================

describe("useBigModelSDK — testConnection 与统计", () => {
  it("无 Key 非 Ollama → Mock 快速成功", async () => {
    const { result } = renderHook(() => useBigModelSDK());
    let p = result.current.testConnection(cloudModel({ apiKey: "" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    expect(await p).toMatchObject({ success: true });
  });

  it("Ollama → /api/tags 探测成功/失败", async () => {
    global.fetch = vi.fn(async () => ({ ok: true, status: 200 })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    expect(await result.current.testConnection(ollamaModel())).toMatchObject({ success: true });

    global.fetch = vi.fn(async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    const r = await result.current.testConnection(ollamaModel());
    expect(r.success).toBe(false);
    expect(r.error).toContain("OLLAMA_ORIGINS");
  });

  it("云端最小 ping：成功/带 body 失败", async () => {
    let body = "";
    global.fetch = vi.fn(async (_u, i?: RequestInit) => {
      body = String(i?.body);
      return { ok: true, status: 200 };
    }) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    expect(await result.current.testConnection(cloudModel())).toMatchObject({ success: true });
    expect(JSON.parse(body).max_tokens).toBe(1);

    global.fetch = vi.fn(async () => ({ ok: false, status: 403, text: async () => "forbidden body" })) as unknown as typeof fetch;
    const r = await result.current.testConnection(cloudModel());
    expect(r.success).toBe(false);
    expect(r.error).toContain("[权限不足]"); // friendlyError 将 403 归类，不含原始码
  });

  it("updateStats 均值滚动 + resetStats 清零", async () => {
    global.fetch = vi.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({ choices: [{ message: { content: "x" } }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }),
    })) as unknown as typeof fetch;
    const { result } = renderHook(() => useBigModelSDK());
    let sid = "";
    act(() => { sid = result.current.createSession("m", "s").id; });
    await act(async () => { await result.current.sendMessage(cloudModel(), "hi", sid); });
    const s = result.current.usageStats;
    expect(s.totalRequests).toBe(1);
    expect(s.totalTokensIn).toBe(10);
    expect(s.totalTokensOut).toBe(5);
    expect(s.lastRequestAt).not.toBeNull();
    act(() => { result.current.resetStats(); });
    expect(result.current.usageStats.totalRequests).toBe(0);
    expect(result.current.usageStats.errorCount).toBe(0);
  });
});
