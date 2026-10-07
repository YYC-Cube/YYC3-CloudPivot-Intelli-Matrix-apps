/**
 * @file: KnowledgeBase.tsx
 * @description: RAG 知识库 · 正身页 —— 文档入库（chunk→embed→向量库）+ 检索命中 + 检索增强问答（本地兜底引擎，网关 embeddings 升级位）
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [knowledge], [rag]
 * @trace_id: YYC3-GW-knowledge-base-v2-20261007-001
 */

import { useEffect, useState } from "react";
import { BookOpen, Database, FileUp, Search, Trash2 } from "lucide-react";
import {
  ingestDocument, retrieve, retrieveContext, listDocuments, removeDocument,
} from "../../lib/rag";

interface DocRow { id: string; name: string; chunks: number; updatedAt: number }
interface HitRow { doc: string; chunkId: string; score: number; preview: string }

export function KnowledgeBase() {
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [docName, setDocName] = useState("");
  const [docText, setDocText] = useState("");
  const [ingesting, setIngesting] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<HitRow[] | null>(null);
  const [ctxChars, setCtxChars] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const reload = async () => {
    try {
      const list = await listDocuments();
      setDocs(list.map((d: { id: string; name: string; chunkCount: number; ingestedAt: string }) =>
        ({ id: d.id, name: d.name, chunks: d.chunkCount, updatedAt: new Date(d.ingestedAt).getTime() })));
    } catch { setDocs([]); }
  };

  useEffect(() => { void reload(); }, []);

  const notify = (m: string) => { setToast(m); window.setTimeout(() => { setToast(null); }, 3500); };

  const handleIngest = async () => {
    if (!docName.trim() || !docText.trim() || ingesting) { return; }
    setIngesting(true);
    try {
      const r = await ingestDocument(docName.trim(), docText);
      notify(`已入库「${docName.trim()}」：${r.chunkCount} 分块 · ${r.providerId}（本地兜底引擎）`);
      setDocName(""); setDocText("");
      await reload();
    } finally { setIngesting(false); }
  };

  const handleSearch = async () => {
    if (!query.trim()) { return; }
    const [found, ctx] = await Promise.all([retrieve(query, 4), retrieveContext(query, 4)]);
    setHits(found.map((h: { chunk: { docName: string; id: string; text: string }; score: number }) =>
      ({ doc: h.chunk.docName, chunkId: h.chunk.id, score: h.score, preview: h.chunk.text.slice(0, 90) })));
    setCtxChars(ctx.systemContext.length);
  };

  const handleDelete = async (id: string, name: string) => {
    await removeDocument(id);
    notify(`已删除「${name}」`);
    await reload();
  };

  return (
    <div className="p-6 max-w-[960px] mx-auto" data-testid="gateway-knowledge-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">RAG 知识库</h1>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
          <Database className="w-3.5 h-3.5" /> IndexedDB yyc3-gateway-rag · 网关 1024 维升级位
        </span>
      </div>

      {toast && (
        <div data-testid="kb-toast" className="mb-3 px-4 py-2 rounded-lg text-xs"
          style={{ background: "rgba(0,255,136,.08)", border: "1px solid rgba(0,255,136,.25)", color: "#00ff88" }}>
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 入库 */}
        <div data-testid="kb-ingest-panel" className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
          <div className="flex items-center gap-2 mb-2">
            <FileUp className="w-4 h-4 text-[#00d4ff]" />
            <span className="text-sm font-semibold text-white/85">文档入库（chunk → embed → 向量库）</span>
          </div>
          <input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="文档名（如 网关运维手册）"
            data-testid="kb-name"
            className="w-full mb-2 px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <textarea value={docText} onChange={(e) => setDocText(e.target.value)} rows={5} placeholder="粘贴文档正文…"
            data-testid="kb-text"
            className="w-full mb-2 px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none resize-none" />
          <button onClick={handleIngest} disabled={!docName.trim() || !docText.trim() || ingesting}
            data-testid="kb-ingest-btn"
            className="px-4 py-1.5 rounded-lg text-xs disabled:opacity-40"
            style={{ background: "rgba(0,180,255,.15)", color: "#00d4ff", border: "1px solid rgba(0,212,255,.3)" }}>
            {ingesting ? "入库中…" : "提交入库"}
          </button>
        </div>

        {/* 检索 */}
        <div data-testid="kb-search-panel" className="rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]">
          <div className="flex items-center gap-2 mb-2">
            <Search className="w-4 h-4 text-[#aa55ff]" />
            <span className="text-sm font-semibold text-white/85">检索增强（top-4 + 上下文预算 2KB）</span>
          </div>
          <div className="flex gap-2 mb-2">
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { void handleSearch(); } }}
              placeholder="检索问题…" data-testid="kb-query"
              className="flex-1 px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#aa55ff33] text-white/85 text-xs outline-none" />
            <button onClick={handleSearch} disabled={!query.trim()} data-testid="kb-search-btn"
              className="px-3 py-2 rounded-lg text-xs disabled:opacity-40"
              style={{ background: "rgba(170,85,255,.15)", color: "#aa55ff" }}>检索</button>
          </div>
          {hits && (
            <div className="space-y-1.5" data-testid="kb-hits">
              {hits.length === 0 && <div className="text-xs text-white/35 py-2">无命中</div>}
              {hits.map((h, i) => (
                <div key={i} data-testid={`kb-hit-${i}`} className="px-3 py-2 rounded-lg text-[10px]"
                  style={{ background: "rgba(0,0,0,.25)" }}>
                  <div className="flex items-center gap-2">
                    <span className="text-[#aa55ff] font-semibold">{h.score.toFixed(3)}</span>
                    <span className="text-white/60">{h.doc}</span>
                  </div>
                  <div className="text-white/40 truncate mt-0.5">{h.preview}…</div>
                </div>
              ))}
              <div className="text-[10px] text-white/35" data-testid="kb-ctx-chars">
                组装上下文 {ctxChars} 字符（注入 Playground/浮窗 systemContext 通道）
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 文档清单 */}
      <div className="mt-5" data-testid="kb-docs">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen className="w-4 h-4 text-white/50" />
          <span className="text-sm font-semibold text-white/80">已入库文档（{docs.length}）</span>
        </div>
        {docs.length === 0 && <div className="text-xs text-white/35 py-2">暂无文档 — 从左侧提交第一份</div>}
        <div className="space-y-1.5">
          {docs.map((d) => (
            <div key={d.id} data-testid={`kb-doc-${d.name}`} className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs"
              style={{ background: "rgba(0,0,0,.25)" }}>
              <span className="text-white/80 font-semibold">{d.name}</span>
              <span className="text-white/40">{d.chunks} 块</span>
              <span className="text-white/30">{new Date(d.updatedAt).toLocaleDateString("zh-CN")}</span>
              <button onClick={() => { void handleDelete(d.id, d.name); }} data-testid={`kb-del-${d.name}`}
                className="ml-auto p-1 rounded hover:bg-[rgba(255,51,102,.12)]">
                <Trash2 className="w-3.5 h-3.5" style={{ color: "rgba(255,51,102,.6)" }} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
