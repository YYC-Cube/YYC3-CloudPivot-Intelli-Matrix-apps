/**
 * @file: playground-chat.test.ts
 * @description: Playground chat 数据层测试 —— 样例回声/真连契约头/降级保留 error
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [playground], [chat], [test]
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { callChat, sampleEcho } from "../lib/playground-chat";

describe("playground-chat 数据层", () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it("样例回声：含模型名、用户消息截断与降级说明", () => {
    const r = sampleEcho([{ role: "user", content: "网关状态如何" }], "deepseek-v4-flash");
    expect(r).toContain("样例回声 · deepseek-v4-flash");
    expect(r).toContain("网关状态如何");
    expect(r).toContain("X-YYC3-Upstream");
  });

  it("真连：POST 载荷 OpenAI 兼容 + 捕获 X-YYC3-Upstream 契约头", async () => {
    const f = vi.fn(async (_u: string, init?: RequestInit) => new Response(JSON.stringify({
      choices: [{ message: { content: "真实回复" } }],
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", "X-YYC3-Upstream": "dgx-n1:8001" },
    }));
    vi.stubGlobal("fetch", f);
    const r = await callChat([{ role: "user", content: "hi" }], "deepseek-v4-flash", "sk-x");
    expect(r.live).toBe(true);
    expect(r.reply).toBe("真实回复");
    expect(r.upstream).toBe("dgx-n1:8001");
    const body = JSON.parse(String(f.mock.calls[0][1]?.body));
    expect(body).toEqual({ model: "deepseek-v4-flash", messages: [{ role: "user", content: "hi" }], stream: false });
    const headers = f.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk-x");
    expect(String(f.mock.calls[0][0])).toContain("/api/gw/chat/completions");
  });

  it("降级：网络失败 → 样例回声 + live:false + error 保留", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("timeout"); }));
    const r = await callChat([{ role: "user", content: "测试" }], "m");
    expect(r.live).toBe(false);
    expect(r.reply).toContain("样例回声 · m");
    expect(r.error).toBe("timeout");
  });
});

