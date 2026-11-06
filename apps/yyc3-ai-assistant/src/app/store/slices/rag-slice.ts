/**
 * @file: rag-slice.ts
 * @description: YYC³ AI Assistant · RAG 状态 Slice —— 文档元数据/启用开关/最近引用（持久化开关与元数据）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [store]
 * @trace_id: YYC3-assistant-rag-20261007-006
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ingestDocument,
  retrieveContext,
  type RagContext,
} from "../../lib/rag/rag-engine";
import {
  activateEmbeddingProvider,
  EMBEDDING_PROVIDER_IDS,
} from "../../lib/rag/embedding-provider";
import {
  clearAllDocuments,
  listDocuments,
  removeDocument,
  type StoredDoc,
} from "../../lib/rag/vector-store";

export interface RagSlice {
  /** 启用检索增强（对话注入知识库上下文） */
  enabled: boolean;
  /** embedding 提供方 id（E1 升级位：local-hash / webllm / zhipu-embedding / qwen-embedding） */
  embeddingProviderId: string;
  documents: StoredDoc[];
  /** 最近一次检索引用（供 UI 展示引用来源） */
  lastCitations: { docName: string; index: number; score: number }[];
  ingesting: boolean;
  toggleEnabled: () => void;
  /** 切换 embedding 提供方（云端可携带 Key；不可用自动回落 local-hash） */
  setEmbeddingProvider: (id: string, apiKey?: string) => { ok: boolean; error?: string };
  ingest: (name: string, text: string) => Promise<StoredDoc | null>;
  remove: (docId: string) => Promise<void>;
  clearAll: () => Promise<void>;
  /** 对话前检索：返回系统上下文（enabled=false 或无命中返回 ""） */
  searchForPrompt: (query: string) => Promise<string>;
  refresh: () => Promise<void>;
}

/** 每次嵌入相关操作前惰性激活持久化的提供方（重hydrate 后模块态与状态对齐） */
function ensureProviderActive(id: string): void {
  if (EMBEDDING_PROVIDER_IDS.includes(id)) {
    activateEmbeddingProvider(id);
  }
}

export const useRagSlice = create<RagSlice>()(
  persist(
    (set, get) => ({
      enabled: false,
      embeddingProviderId: "local-hash",
      documents: [],
      lastCitations: [],
      ingesting: false,

      toggleEnabled: () => set((s) => ({ enabled: !s.enabled })),

      setEmbeddingProvider: (id, apiKey) => {
        const result = activateEmbeddingProvider(id, apiKey);
        if (result.ok) {
          set({ embeddingProviderId: id });
        }
        return result;
      },

      ingest: async (name, text) => {
        if (!text.trim()) { return null; }
        ensureProviderActive(get().embeddingProviderId);
        set({ ingesting: true });
        try {
          const { doc } = await ingestDocument(name, text);
          set((s) => ({ documents: [doc, ...s.documents] }));
          return doc;
        } finally {
          set({ ingesting: false });
        }
      },

      remove: async (docId) => {
        await removeDocument(docId);
        set((s) => ({ documents: s.documents.filter((d) => d.id !== docId) }));
      },

      clearAll: async () => {
        await clearAllDocuments();
        set({ documents: [], lastCitations: [] });
      },

      searchForPrompt: async (query) => {
        if (!get().enabled || !query.trim()) {
          set({ lastCitations: [] });
          return "";
        }
        ensureProviderActive(get().embeddingProviderId);
        const ctx: RagContext = await retrieveContext(query);
        set({
          lastCitations: ctx.citations.map((c) => ({
            docName: c.chunk.docName,
            index: c.chunk.index,
            score: Number(c.score.toFixed(3)),
          })),
        });
        return ctx.systemContext;
      },

      refresh: async () => {
        const docs = await listDocuments();
        set({ documents: docs });
      },
    }),
    {
      name: "yyc3:ai-assistant:rag",
      partialize: (state) => ({ enabled: state.enabled, embeddingProviderId: state.embeddingProviderId }),
    },
  ),
);
