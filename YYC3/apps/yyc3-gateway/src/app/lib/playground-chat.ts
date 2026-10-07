/**
 * @file: playground-chat.ts
 * @description: Playground chat 数据层 —— OpenAI 兼容 POST /chat/completions（经 /api/gw 反代）+ 样例回声降级 + X-YYC3-Upstream 契约捕获
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [playground], [chat], [api]
 * @trace_id: YYC3-GW-playground-chat-20261007-001
 */

import { GW_API_BASE } from "./gateway-api";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCallResult {
  ok: boolean;
  /** true=真连（X-YYC3-Upstream 捕获）；false=样例回声 */
  live: boolean;
  reply: string;
  upstream: string | null;
  latencyMs: number;
  /** 真连失败原因（降级时呈现） */
  error?: string;
}

/** 样例回声（降级态）：网关语义演示回复 */
export function sampleEcho(messages: ChatMessage[], model: string): string {
  const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  return [
    `【样例回声 · ${model}】网关不可达，以下为本地降级演示：`,
    ``,
    `> ${last.slice(0, 120) || "（空消息）"}`,
    ``,
    `真连后此处将呈现 \`${model}\` 经 0379-World 的真实回复，`,
    `响应头 X-YYC3-Upstream 将披露实际服务上游（TP=2 双 GB10 路由）。`,
  ].join("\n");
}

/** OpenAI 兼容 chat 调用（POST {GW_API_BASE}/chat/completions） */
export async function callChat(
  messages: ChatMessage[],
  model: string,
  apiKey?: string,
  opts: { timeoutMs?: number } = {},
): Promise<ChatCallResult> {
  const started = Date.now();
  try {
    const res = await fetch(`${GW_API_BASE}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({ model, messages, stream: false }),
    });
    if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const upstream = res.headers.get("x-yyc3-upstream");
    return {
      ok: true,
      live: true,
      reply: data.choices?.[0]?.message?.content?.trim() || "（空回复）",
      upstream,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return {
      ok: true,
      live: false,
      reply: sampleEcho(messages, model),
      upstream: null,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
