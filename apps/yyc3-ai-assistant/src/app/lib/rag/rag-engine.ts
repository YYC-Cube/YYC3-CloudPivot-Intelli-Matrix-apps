/**
 * @file: rag-engine.ts
 * @description: YYC³ AI Assistant · RAG 引擎 —— 摄取（分块+嵌入+落库）/ 检索 / 上下文增强拼装
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [engine]
 * @trace_id: YYC3-assistant-rag-20261007-004
 */

import { chunkText } from "./chunker";
import { embedWithActive } from "./embedding-provider";
import {
  saveDocument,
  searchVectors,
  type SearchHit,
  type StoredChunk,
  type StoredDoc,
} from "./vector-store";

export interface IngestResult {
  doc: StoredDoc;
  chunkCount: number;
  /** 摄取使用的 embedding 提供方 */
  providerId: string;
}

let ingestCounter = 0;

/** 摄取文档：文本 → 分块 → 活动提供方嵌入 → 落库（向量携带 provider/dim 供跨提供方隔离） */
export async function ingestDocument(name: string, text: string): Promise<IngestResult> {
  const chunks = chunkText(text);
  const docId = `doc-${Date.now()}-${++ingestCounter}`;
  const stored: StoredChunk[] = [];
  let providerId = "local-hash";
  for (const c of chunks) {
    const { vector, providerId: pid, dim } = await embedWithActive(c.text);
    providerId = pid;
    stored.push({
      id: `${docId}-c${c.index}`,
      docId,
      docName: name,
      index: c.index,
      text: c.text,
      vector,
      provider: pid,
      dim,
    });
  }
  const doc: StoredDoc = {
    id: docId,
    name,
    size: text.length,
    chunkCount: chunks.length,
    ingestedAt: new Date().toISOString(),
  };
  await saveDocument(doc, stored);
  return { doc, chunkCount: chunks.length, providerId };
}

/** 检索：问题 → 活动提供方向量 → topK 命中（带相似度分数；维度不符向量已被底层过滤） */
export async function retrieve(query: string, topK = 4): Promise<SearchHit[]> {
  if (!query.trim()) { return []; }
  const { vector } = await embedWithActive(query);
  return searchVectors(vector, topK);
}

export const MAX_CONTEXT_CHARS = 2048;

export interface RagContext {
  /** 拼装好的系统上下文（注入 sendMessageStream） */
  systemContext: string;
  /** 实际引用的命中（可能因长度截断少于 topK） */
  citations: SearchHit[];
  /** 是否发生长度截断 */
  truncated: boolean;
}

/** 相似度过低的命中不注入（避免噪声） */
const MIN_SCORE = 0.05;

/** 将命中拼装为 ≤2KB 的检索上下文（含来源标注） */
export function buildRagContext(hits: SearchHit[]): RagContext {
  const usable = hits.filter((h) => h.score >= MIN_SCORE);
  const citations: SearchHit[] = [];
  let budget = MAX_CONTEXT_CHARS;
  let truncated = false;
  const sections: string[] = [];

  for (const hit of usable) {
    const section = `[${citations.length + 1}] (${hit.chunk.docName} #${hit.chunk.index} 相似度${hit.score.toFixed(2)})\n${hit.chunk.text}`;
    if (section.length > budget) { truncated = true; break; }
    budget -= section.length;
    sections.push(section);
    citations.push(hit);
  }

  if (sections.length === 0) {
    return { systemContext: "", citations: [], truncated: false };
  }

  const systemContext = [
    "以下是用户知识库中与问题相关的片段（回答时优先依据，并标注引用编号；片段之外的内容请说明可能不准确）：",
    "",
    ...sections,
  ].join("\n");

  return { systemContext, citations, truncated };
}

/** 检索 + 拼装一步完成 */
export async function retrieveContext(query: string, topK = 4): Promise<RagContext> {
  return buildRagContext(await retrieve(query, topK));
}
