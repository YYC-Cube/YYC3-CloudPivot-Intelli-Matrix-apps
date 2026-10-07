/**
 * @file: chunker.ts
 * @description: YYC³ AI Assistant · RAG 文本分块器 —— 段落感知 + 重叠窗口（纯函数，零依赖）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [chunker]
 * @trace_id: YYC3-assistant-rag-20261007-001
 *
 * @brief: 文档分块：优先按段落边界切分，超长段落硬切并保留 overlap 重叠区
 */

export interface TextChunk {
  index: number;
  text: string;
}

export interface ChunkOptions {
  /** 单块目标长度（字符） */
  maxLen?: number;
  /** 相邻块重叠长度（字符） */
  overlap?: number;
}

const DEFAULT_MAX_LEN = 480;
const DEFAULT_OVERLAP = 48;

function hardSlice(text: string, maxLen: number, overlap: number): string[] {
  const out: string[] = [];
  const step = Math.max(1, maxLen - overlap);
  for (let i = 0; i < text.length; i += step) {
    out.push(text.slice(i, i + maxLen));
    if (i + maxLen >= text.length) { break; }
  }
  return out;
}

/** 将文档文本切分为带序号的块；空文本返回空数组 */
export function chunkText(text: string, options: ChunkOptions = {}): TextChunk[] {
  const maxLen = options.maxLen ?? DEFAULT_MAX_LEN;
  const overlap = Math.min(options.overlap ?? DEFAULT_OVERLAP, Math.floor(maxLen / 2));
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) { return []; }

  const paragraphs = normalized.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const pieces: string[] = [];

  for (const para of paragraphs) {
    if (para.length <= maxLen) {
      pieces.push(para);
    } else {
      // 超长段落：先尝试句子边界，再硬切
      const sentences = para.split(/(?<=[。！？.!?;；])\s*/);
      let buf = "";
      for (const sentence of sentences) {
        if (sentence.length > maxLen) {
          if (buf) { pieces.push(buf); buf = ""; }
          pieces.push(...hardSlice(sentence, maxLen, overlap));
        } else if ((buf + sentence).length > maxLen && buf) {
          pieces.push(buf);
          buf = sentence;
        } else {
          buf += sentence;
        }
      }
      if (buf) { pieces.push(buf); }
    }
  }

  // 相邻块合并重叠：追加上一块尾部，但总长不超过 maxLen（piece 本身 ≤ maxLen）
  const chunks: TextChunk[] = [];
  let prevTail = "";
  for (const piece of pieces) {
    const budget = Math.max(0, maxLen - piece.length);
    const prefix = budget > 0 ? prevTail.slice(-Math.min(overlap, budget)) : "";
    chunks.push({ index: chunks.length, text: prefix + piece });
    prevTail = piece;
  }
  return chunks;
}
