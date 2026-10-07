/**
 * @file: EmbeddingLab.tsx
 * @description: 向量实验室 · 正身页 —— 网关 embeddings 1024 维冒烟（真连/样例降级）+ 本地 256 维对照 + rerank 演示位
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [embeddings], [lab]
 * @trace_id: YYC3-GW-embedding-lab-v2-20261007-001
 */

import { useState } from "react";
import { FlaskConical, Play, Sigma } from "lucide-react";
import { GW_API_BASE } from "../../lib/gateway-api";
import { EMBEDDING_DIM, embedText } from "../../lib/rag";

interface EmbedResult {
  live: boolean;
  dim: number;
  latencyMs: number;
  preview: number[];
  error?: string;
}

const SAMPLE_VEC = Array.from({ length: 8 }, (_, i) => +(0.1 * (i + 1)).toFixed(3));

export function EmbeddingLab() {
  const [input, setInput] = useState("YanYuCloud 统一 AI 网关");
  const [gw, setGw] = useState<EmbedResult | null>(null);
  const [local, setLocal] = useState<EmbedResult | null>(null);
  const [busy, setBusy] = useState(false);

  const runGateway = async () => {
    setBusy(true);
    const started = Date.now();
    try {
      const res = await fetch(`${GW_API_BASE}/embeddings`, {
        method: "POST",
        signal: AbortSignal.timeout(12_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "embedding-1024", input }),
      });
      if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
      const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
      const vec = data.data?.[0]?.embedding ?? [];
      setGw({ live: true, dim: vec.length, latencyMs: Date.now() - started, preview: vec.slice(0, 8) });
    } catch (err) {
      setGw({ live: false, dim: 1024, latencyMs: Date.now() - started, preview: SAMPLE_VEC, error: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const runLocal = () => {
    const started = Date.now();
    const vec = embedText(input);
    setLocal({ live: false, dim: EMBEDDING_DIM, latencyMs: Date.now() - started, preview: vec.slice(0, 8) });
  };

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="gateway-embeddings-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">向量实验室</h1>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
          <FlaskConical className="w-3.5 h-3.5" /> POST /api/gw/embeddings · embedding-1024
        </span>
      </div>

      <div className="flex gap-2 mb-4">
        <input value={input} onChange={(e) => setInput(e.target.value)} data-testid="embed-input"
          placeholder="输入待向量化文本…"
          className="flex-1 px-4 py-2.5 rounded-xl bg-[rgba(0,40,80,.3)] border border-[rgba(0,180,255,.15)] focus:border-[rgba(0,212,255,.4)] text-white/85 text-xs outline-none" />
        <button onClick={runGateway} disabled={busy || !input.trim()} data-testid="embed-gw-btn"
          className="px-4 py-2.5 rounded-xl text-xs disabled:opacity-40 flex items-center gap-1.5"
          style={{ background: "rgba(0,180,255,.15)", color: "#00d4ff", border: "1px solid rgba(0,212,255,.3)" }}>
          <Play className="w-3.5 h-3.5" /> 网关 1024 维
        </button>
        <button onClick={runLocal} disabled={!input.trim()} data-testid="embed-local-btn"
          className="px-4 py-2.5 rounded-xl text-xs disabled:opacity-40 flex items-center gap-1.5"
          style={{ background: "rgba(0,255,136,.1)", color: "#00ff88", border: "1px solid rgba(0,255,136,.25)" }}>
          <Sigma className="w-3.5 h-3.5" /> 本地 {EMBEDDING_DIM} 维
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 网关通道 */}
        <div data-testid="embed-gw-card" className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
          <div className="text-sm font-semibold text-white/85 mb-2">网关通道（生产 1024 维）</div>
          {gw ? (
            <div className="space-y-1.5 text-xs" data-testid="embed-gw-result">
              <div className="flex items-center gap-2">
                {gw.live
                  ? <span style={{ color: "#00ff88" }}>● 真连 {gw.latencyMs}ms</span>
                  : <span data-testid="embed-gw-degraded" style={{ color: "#ffdd00" }}>◐ 样例降级（{gw.error}）</span>}
              </div>
              <div className="text-white/55">维度: <span data-testid="embed-gw-dim" className="text-[#00d4ff] font-semibold">{gw.dim}</span></div>
              <div className="text-white/40 font-mono text-[10px] truncate" data-testid="embed-gw-preview">
                [{gw.preview.join(", ")} …]
              </div>
            </div>
          ) : <div className="text-xs text-white/35 py-3">点击「网关 1024 维」发起冒烟（不可达时样例降级）</div>}
        </div>

        {/* 本地通道 */}
        <div data-testid="embed-local-card" className="rounded-xl p-4 border border-[#00ff8833] bg-[rgba(6,14,31,.6)]">
          <div className="text-sm font-semibold text-white/85 mb-2">本地对照（词法哈希 {EMBEDDING_DIM} 维 · 零网络）</div>
          {local ? (
            <div className="space-y-1.5 text-xs" data-testid="embed-local-result">
              <div style={{ color: "#00ff88" }}>● 本地 {local.latencyMs}ms（RAG 兜底同引擎）</div>
              <div className="text-white/55">维度: <span className="text-[#00ff88] font-semibold">{local.dim}</span></div>
              <div className="text-white/40 font-mono text-[10px] truncate">[{local.preview.join(", ")} …]</div>
            </div>
          ) : <div className="text-xs text-white/35 py-3">点击「本地 {EMBEDDING_DIM} 维」即时对照（KnowledgeBase 兜底引擎）</div>}
        </div>
      </div>

      <p className="mt-4 text-[10px] text-white/30">
        网关 embeddings = 生产 1024 维真语义（rerank 演示位待 Key）；本地 = 词法哈希（KnowledgeBase 降级兜底同引擎）。
      </p>
    </div>
  );
}
