/**
 * @file: Playground.tsx
 * @description: 对话调试台 · 正身页 —— 模型选择（provider 第四预设联动）+ 消息流 + 契约头徽标 + 调用记录 + 缓存标注位
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [playground], [chat]
 * @trace_id: YYC3-GW-playground-v2-20261007-001
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Database, Eraser, Send, Sparkles, Zap } from "lucide-react";
import { callChat, type ChatMessage } from "../../lib/playground-chat";
import { useProviderSlice } from "../../store/slices/provider-slice";

interface UIMessage extends ChatMessage {
  id: string;
  ts: number;
  live?: boolean;
  upstream?: string | null;
  latencyMs?: number;
}

const DEFAULT_MODEL = "deepseek-v4-flash";

export function Playground() {
  const { configuredModels, addModel } = useProviderSlice();
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<UIMessage[]>([
    { id: "seed", role: "assistant", ts: Date.now(), content: "对话调试台就绪 —— 选择模型后发送消息；网关不可达时以样例回声降级演示。" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 可选模型 = 内置预设 deepseek-v4-flash + 已配置模型
  const modelOptions = useMemo(() => {
    const extra = configuredModels.map((m) => `${m.model} (${m.providerLabel})`);
    return [DEFAULT_MODEL, ...extra.filter((e) => !e.startsWith(DEFAULT_MODEL))];
  }, [configuredModels]);

  useEffect(() => {
    if (typeof scrollRef.current?.scrollTo === "function") { scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight }); }
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) { return; }
    const userMsg: UIMessage = { id: `u-${Date.now()}`, role: "user", content: text, ts: Date.now() };
    const history: ChatMessage[] = messages
      .filter((m) => m.id !== "seed")
      .map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    try {
      const r = await callChat([...history, { role: "user", content: text }], model);
      setMessages((prev) => [...prev, {
        id: `a-${Date.now()}`, role: "assistant", content: r.reply, ts: Date.now(),
        live: r.live, upstream: r.upstream, latencyMs: r.latencyMs,
      }]);
    } finally {
      setSending(false);
    }
  };

  const liveCount = messages.filter((m) => m.live).length;

  return (
    <div className="p-6 max-w-[920px] mx-auto" data-testid="gateway-playground-page">
      {/* 头部 */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">对话调试台</h1>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
          <Zap className="w-3.5 h-3.5" /> POST /api/gw/chat/completions
        </span>
        {liveCount === 0 && messages.length > 1 && (
          <span data-testid="playground-degraded" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例回声 · 网关不可达
          </span>
        )}
        <button onClick={() => { setMessages(messages.slice(0, 1)); }} data-testid="playground-clear"
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/55 hover:text-white/80"
          style={{ border: "1px solid rgba(0,180,255,.2)" }}>
          <Eraser className="w-3.5 h-3.5" /> 清空
        </button>
      </div>

      {/* 模型选择 + 缓存标注位 */}
      <div className="flex items-center gap-2 mb-3 flex-wrap" data-testid="playground-toolbar">
        <select value={model} onChange={(e) => setModel(e.target.value)} data-testid="playground-model-select"
          className="px-3 py-1.5 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none">
          {modelOptions.map((m) => <option key={m} value={m.split(" ")[0]}>{m}</option>)}
        </select>
        <span className="flex items-center gap-1 text-[10px] text-white/35">
          <Database className="w-3 h-3" /> 语义缓存命中将标注（Portkey 对齐 · 远端支持位）
        </span>
      </div>

      {/* 消息流 */}
      <div ref={scrollRef} data-testid="playground-messages"
        className="rounded-xl border border-[#00d4ff22] bg-[rgba(6,14,31,.6)] h-[420px] overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <div key={m.id} data-testid={`playground-msg-${m.role}`}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[80%] rounded-xl px-3.5 py-2.5 text-xs whitespace-pre-wrap"
              style={{
                background: m.role === "user" ? "rgba(0,180,255,.12)" : "rgba(0,0,0,.3)",
                border: `1px solid ${m.role === "user" ? "rgba(0,180,255,.25)" : "rgba(0,180,255,.12)"}`,
                color: m.role === "user" ? "#cceeff" : "rgba(224,240,255,.85)",
              }}>
              {m.content}
              {m.role === "assistant" && m.id !== "seed" && (
                <div className="mt-1.5 flex items-center gap-2 text-[10px]" data-testid={`playground-meta-${m.id}`}>
                  {m.live ? (
                    <>
                      <span style={{ color: "#00ff88" }}>● 真连 {m.latencyMs}ms</span>
                      {m.upstream && <span data-testid={`playground-upstream-${m.id}`} style={{ color: "#00d4ff" }}>上游: {m.upstream}</span>}
                    </>
                  ) : (
                    <span style={{ color: "#ffdd00" }}>◐ 样例回声（降级）</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start" data-testid="playground-sending">
            <div className="rounded-xl px-3.5 py-2.5 text-xs text-white/40" style={{ background: "rgba(0,0,0,.3)" }}>
              <Sparkles className="w-3.5 h-3.5 animate-pulse inline mr-1.5" /> 调用中…
            </div>
          </div>
        )}
      </div>

      {/* 输入区 */}
      <div className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder={`向 ${model} 发送消息…（网关不可达时样例回声）`}
          data-testid="playground-input"
          className="flex-1 px-4 py-2.5 rounded-xl bg-[rgba(0,40,80,.3)] border border-[rgba(0,180,255,.15)] focus:border-[rgba(0,212,255,.4)] text-white/85 text-xs outline-none transition-colors"
        />
        <button onClick={handleSend} disabled={!input.trim() || sending} data-testid="playground-send"
          className="px-4 py-2.5 rounded-xl text-xs disabled:opacity-40 flex items-center gap-1.5"
          style={{ background: "rgba(0,180,255,.15)", color: "#00d4ff", border: "1px solid rgba(0,212,255,.3)" }}>
          <Send className="w-3.5 h-3.5" /> 发送
        </button>
      </div>
      <p className="mt-2 text-[10px] text-white/30">
        契约：请求体 OpenAI 兼容；真连响应头 X-YYC3-Upstream 披露实际服务上游；鉴权经 API Key（运维签发后于模型提供方页配置）。
      </p>
    </div>
  );
}
