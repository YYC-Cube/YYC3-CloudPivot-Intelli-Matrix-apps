/**
 * @file: vector-store.ts
 * @description: YYC³ AI Assistant · RAG 向量库 —— IndexedDB 持久化 + 内存兜底（jsdom/隐私模式）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [storage]
 * @trace_id: YYC3-assistant-rag-20261007-003
 *
 * @brief: 数据库 yyc3:ai-assistant:rag · store: chunks(vectors) + docs(metadata)
 */

import { cosineSimilarity } from "./embedder";

export interface StoredChunk {
  id: string;
  docId: string;
  docName: string;
  index: number;
  text: string;
  vector: number[];
  /** 生成该向量的提供方 id（embedding 升级位；缺省 = local-hash 时代的数据） */
  provider?: string;
  /** 向量维度（跨提供方检索时维度不符自动跳过） */
  dim?: number;
}

export interface StoredDoc {
  id: string;
  name: string;
  size: number;
  chunkCount: number;
  ingestedAt: string;
}

export interface SearchHit {
  chunk: StoredChunk;
  score: number;
}

const DB_NAME = "yyc3-ai-assistant-rag";
const DB_VERSION = 1;
const CHUNK_STORE = "chunks";
const DOC_STORE = "docs";

// ============================================================
//  后端抽象：IndexedDB 可用则持久化，否则内存 Map（测试/隐私模式兜底）
// ============================================================

interface VectorBackend {
  putChunk(chunk: StoredChunk): Promise<void>;
  putDoc(doc: StoredDoc): Promise<void>;
  getChunksByDoc(docId: string): Promise<StoredChunk[]>;
  getAllChunks(): Promise<StoredChunk[]>;
  getAllDocs(): Promise<StoredDoc[]>;
  deleteDoc(docId: string): Promise<void>;
  clear(): Promise<void>;
}

function idbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CHUNK_STORE)) {
        db.createObjectStore(CHUNK_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(DOC_STORE)) {
        db.createObjectStore(DOC_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB tx failed"));
  });
}

class IdbBackend implements VectorBackend {
  async putChunk(chunk: StoredChunk): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(CHUNK_STORE, "readwrite");
    tx.objectStore(CHUNK_STORE).put(chunk);
    await txDone(tx);
    db.close();
  }
  async putDoc(doc: StoredDoc): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(DOC_STORE, "readwrite");
    tx.objectStore(DOC_STORE).put(doc);
    await txDone(tx);
    db.close();
  }
  private getAll<T>(store: string): Promise<T[]> {
    return new Promise((resolve, reject) => {
      openDb().then((db) => {
        const req = db.transaction(store, "readonly").objectStore(store).getAll();
        req.onsuccess = () => { resolve(req.result as T[]); db.close(); };
        req.onerror = () => { reject(req.error ?? new Error("getAll failed")); db.close(); };
      }, reject);
    });
  }
  getChunksByDoc(docId: string): Promise<StoredChunk[]> {
    return this.getAll<StoredChunk>(CHUNK_STORE).then((all) => all.filter((c) => c.docId === docId));
  }
  getAllChunks(): Promise<StoredChunk[]> {
    return this.getAll<StoredChunk>(CHUNK_STORE);
  }
  getAllDocs(): Promise<StoredDoc[]> {
    return this.getAll<StoredDoc>(DOC_STORE);
  }
  async deleteDoc(docId: string): Promise<void> {
    const db = await openDb();
    const tx = db.transaction([CHUNK_STORE, DOC_STORE], "readwrite");
    const chunkStore = tx.objectStore(CHUNK_STORE);
    const chunkReq = chunkStore.getAll();
    chunkReq.onsuccess = () => {
      for (const c of chunkReq.result as StoredChunk[]) {
        if (c.docId === docId) { chunkStore.delete(c.id); }
      }
    };
    tx.objectStore(DOC_STORE).delete(docId);
    await txDone(tx);
    db.close();
  }
  async clear(): Promise<void> {
    const db = await openDb();
    const tx = db.transaction([CHUNK_STORE, DOC_STORE], "readwrite");
    tx.objectStore(CHUNK_STORE).clear();
    tx.objectStore(DOC_STORE).clear();
    await txDone(tx);
    db.close();
  }
}

export class MemoryBackend implements VectorBackend {
  chunks = new Map<string, StoredChunk>();
  docs = new Map<string, StoredDoc>();
  async putChunk(chunk: StoredChunk): Promise<void> { this.chunks.set(chunk.id, chunk); }
  async putDoc(doc: StoredDoc): Promise<void> { this.docs.set(doc.id, doc); }
  async getChunksByDoc(docId: string): Promise<StoredChunk[]> {
    return [...this.chunks.values()].filter((c) => c.docId === docId);
  }
  async getAllChunks(): Promise<StoredChunk[]> { return [...this.chunks.values()]; }
  async getAllDocs(): Promise<StoredDoc[]> { return [...this.docs.values()]; }
  async deleteDoc(docId: string): Promise<void> {
    for (const [id, c] of this.chunks) { if (c.docId === docId) { this.chunks.delete(id); } }
    this.docs.delete(docId);
  }
  async clear(): Promise<void> { this.chunks.clear(); this.docs.clear(); }
}

let backend: VectorBackend | null = null;

/** 供测试注入内存后端 */
export function setBackendForTesting(b: VectorBackend | null): void {
  backend = b;
}

function getBackend(): VectorBackend {
  if (!backend) {
    backend = idbAvailable() ? new IdbBackend() : new MemoryBackend();
  }
  return backend;
}

export function isPersistent(): boolean {
  return idbAvailable();
}

// ============================================================
//  公共 API
// ============================================================

export async function saveDocument(doc: StoredDoc, chunks: StoredChunk[]): Promise<void> {
  const b = getBackend();
  for (const c of chunks) { await b.putChunk(c); }
  await b.putDoc(doc);
}

export async function listDocuments(): Promise<StoredDoc[]> {
  const docs = await getBackend().getAllDocs();
  return docs.sort((a, b) => b.ingestedAt.localeCompare(a.ingestedAt));
}

export async function removeDocument(docId: string): Promise<void> {
  await getBackend().deleteDoc(docId);
}

export async function clearAllDocuments(): Promise<void> {
  await getBackend().clear();
}

/** 全库向量检索：topK 最近邻（余弦相似度降序；维度不符的旧提供方向量自动跳过） */
export async function searchVectors(queryVector: number[], topK = 4): Promise<SearchHit[]> {
  const chunks = await getBackend().getAllChunks();
  return chunks
    .filter((c) => c.vector.length === queryVector.length)
    .map((chunk) => ({ chunk, score: cosineSimilarity(queryVector, chunk.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
