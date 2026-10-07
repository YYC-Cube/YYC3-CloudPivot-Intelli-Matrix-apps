/**
 * @file: RagPanel.tsx
 * @description: YYC³ AI Assistant · RAG 知识库面板 —— 文档上传(txt/md) → 向量化入库 → 启用检索增强 + 引用展示
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [component]
 * @trace_id: YYC3-assistant-rag-20261007-007
 */

import { useEffect, useRef, useState } from "react";
import { BookOpen, FileText, Power, Trash2, Upload } from "lucide-react";
import { useRagSlice } from "../../store/slices/rag-slice";
import { useShallow } from "zustand/shallow";
import { toast } from "sonner";

const MAX_FILE_CHARS = 200_000;

const toastStyle = {
  background: "rgba(8, 25, 55, 0.95)",
  border: "1px solid rgba(0, 255, 136, 0.3)",
  color: "#e0f0ff",
};
const toastErrorStyle = {
  background: "rgba(8, 25, 55, 0.95)",
  border: "1px solid rgba(255, 51, 102, 0.3)",
  color: "#e0f0ff",
};

export function RagPanel() {
  const { enabled, documents, lastCitations, ingesting, toggleEnabled, ingest, remove, refresh } =
    useRagSlice(
      useShallow((s) => ({
        enabled: s.enabled,
        documents: s.documents,
        lastCitations: s.lastCitations,
        ingesting: s.ingesting,
        toggleEnabled: s.toggleEnabled,
        ingest: s.ingest,
        remove: s.remove,
        refresh: s.refresh,
      })),
    );
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => { void refresh(); }, [refresh]);

  const readFile = async (file: File) => {
    if (!/\.(txt|md|markdown|json|csv)$/i.test(file.name)) {
      toast.error("仅支持 txt / md / json / csv 文本文件", { style: toastErrorStyle });
      return;
    }
    const text = await file.text();
    if (text.length > MAX_FILE_CHARS) {
      toast.error("文件过大（>200K 字符），请拆分后上传", { style: toastErrorStyle });
      return;
    }
    const doc = await ingest(file.name, text);
    if (doc) {
      toast.success(`已入库：${doc.name}（${doc.chunkCount} 块已向量化）`, { style: toastStyle });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(e.target.files ?? [])) {
      await readFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    for (const file of Array.from(e.dataTransfer.files)) {
      await readFile(file);
    }
  };

  return (
    <div
      data-testid="rag-panel"
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className="p-3"
      style={{
        border: `1px solid ${dragOver ? "rgba(0,255,136,0.5)" : "rgba(0,212,255,0.12)"}`,
        borderRadius: "0.75rem",
        background: "rgba(0,40,80,0.12)",
        transition: "border-color 0.15s",
      }}
    >
      {/* 头部：标题 + 启用开关 */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" style={{ color: "#00ff88" }} />
          <span style={{ fontSize: "0.75rem", color: "rgba(224,232,255,0.75)" }}>知识库 RAG</span>
        </div>
        <button
          data-testid="rag-toggle"
          onClick={toggleEnabled}
          aria-pressed={enabled}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full transition-all"
          style={{
            background: enabled ? "rgba(0,255,136,0.15)" : "rgba(0,212,255,0.05)",
            border: `1px solid ${enabled ? "rgba(0,255,136,0.4)" : "rgba(0,212,255,0.15)"}`,
            fontSize: "0.62rem",
            color: enabled ? "#00ff88" : "rgba(0,212,255,0.5)",
          }}
        >
          <Power className="w-2.5 h-2.5" />
          {enabled ? "检索增强开" : "未启用"}
        </button>
      </div>

      {/* 上传区 */}
      <button
        data-testid="rag-upload-btn"
        onClick={() => fileRef.current?.click()}
        disabled={ingesting}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all mb-2"
        style={{
          background: "rgba(0,212,255,0.06)",
          border: "1px dashed rgba(0,212,255,0.25)",
          fontSize: "0.68rem",
          color: "rgba(0,212,255,0.7)",
          opacity: ingesting ? 0.5 : 1,
        }}
      >
        <Upload className="w-3 h-3" />
        {ingesting ? "向量化中…" : "上传文档（或拖入）txt/md"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".txt,.md,.markdown,.json,.csv"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {/* 文档列表 */}
      {documents.length === 0 ? (
        <p style={{ fontSize: "0.64rem", color: "rgba(224,232,255,0.3)" }} data-testid="rag-empty">
          暂无文档 · 上传后自动分块向量化（本地 IndexedDB，不出本机）
        </p>
      ) : (
        <div className="flex flex-col gap-1 max-h-40 overflow-y-auto" data-testid="rag-doc-list">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center gap-1.5 px-2 py-1 rounded-md group" style={{ background: "rgba(0,212,255,0.04)" }}>
              <FileText className="w-3 h-3 shrink-0" style={{ color: "rgba(0,255,136,0.5)" }} />
              <span className="flex-1 truncate" style={{ fontSize: "0.66rem", color: "rgba(224,232,255,0.75)" }} title={doc.name}>
                {doc.name}
              </span>
              <span style={{ fontSize: "0.6rem", color: "rgba(0,212,255,0.4)", fontFamily: "monospace" }}>{doc.chunkCount}块</span>
              <button
                data-testid={`rag-doc-delete-${doc.id}`}
                onClick={() => { void remove(doc.id); toast.success(`已移除：${doc.name}`, { style: toastStyle }); }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ color: "rgba(255,60,60,0.5)" }}
                aria-label={`删除 ${doc.name}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 最近引用 */}
      {lastCitations.length > 0 && (
        <div className="mt-2 pt-2" style={{ borderTop: "1px solid rgba(0,212,255,0.1)" }} data-testid="rag-citations">
          <p style={{ fontSize: "0.62rem", color: "rgba(0,255,136,0.5)", marginBottom: "0.25rem" }}>
            本轮引用 {lastCitations.length} 段
          </p>
          {lastCitations.map((c, i) => (
            <p key={i} style={{ fontSize: "0.6rem", color: "rgba(0,212,255,0.45)", fontFamily: "monospace" }}>
              [{i + 1}] {c.docName} #{c.index} · {c.score}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
