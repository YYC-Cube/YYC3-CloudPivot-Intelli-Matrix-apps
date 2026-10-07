/**
 * @file: embedder.ts
 * @description: YYC³ AI Assistant · RAG 本地向量嵌入器 —— 哈希字符 n-gram 词袋（离线确定性，零网络零模型下载）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [embedding]
 * @trace_id: YYC3-assistant-rag-20261007-002
 *
 * @brief: 本地优先嵌入：字符 bigram + 词级特征经哈希投影到固定维度，L2 归一化。
 *          满足"数据不出本机"主张（webllm/智谱 embedding 预留 provider 位，后续可切换）。
 */

export const EMBEDDING_DIM = 256;

/** FNV-1a 32 位哈希 */
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function extractFeatures(text: string): string[] {
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized) { return []; }
  const features: string[] = [];
  // 词级特征（拉丁/数字词）
  const words = normalized.match(/[a-z0-9][a-z0-9._-]*/g) ?? [];
  for (const w of words) { features.push(`w:${w}`); }
  // 字符 bigram（对中文友好）
  const compact = normalized.replace(/ /g, "");
  for (let i = 0; i < compact.length - 1; i++) {
    features.push(`b:${compact.slice(i, i + 2)}`);
  }
  return features;
}

/** 确定性文本嵌入：同一文本永远得到同一向量（测试可断言） */
export function embedText(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  const features = extractFeatures(text);
  if (features.length === 0) { return vec; }
  for (const f of features) {
    const h = fnv1a(f);
    const idx = h % EMBEDDING_DIM;
    // 符号哈希减低碰撞偏置（simhash 思路）
    vec[idx] += (h & 0x10000) === 0 ? 1 : -1;
  }
  let norm = 0;
  for (const v of vec) { norm += v * v; }
  norm = Math.sqrt(norm);
  if (norm === 0) { return vec; }
  return vec.map((v) => v / norm);
}

/** 余弦相似度（输入应为 embedText 产物，已归一化则等于点积） */
export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) { return 0; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
