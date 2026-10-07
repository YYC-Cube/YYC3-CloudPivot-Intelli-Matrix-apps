/**
 * @file: embedding-provider.ts
 * @description: YYC³ AI Assistant · RAG embedding 升级位 —— 本地哈希（默认）/ webllm 注入位 / 云端 OpenAI 兼容（智谱·Qwen 预设）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [embedding]
 * @trace_id: YYC3-assistant-rag-embed-20261007-001
 *
 * @brief: 同一接口三种实现：
 *          - local-hash：字符 bigram 哈希嵌入（默认，零网络零模型，确定性）
 *          - webllm：浏览器 WebGPU 嵌入注入位（宿主经 window.__yycWebllmEmbed 注入，未注入不可用）
 *          - openai-compatible：智谱 embedding-3 / Qwen text-embedding-v3 预设（URL 过公网安全闸；
 *            本地推理服务器因安全闸拒绝环回地址不在升级位，本地路线走 webllm）
 *         全局活动提供方：setActiveEmbeddingProvider / getActiveEmbeddingProvider；
 *         不可用时自动回落 local-hash（检索永不因提供方失败而中断）。
 */

import { embedText as localEmbedText, EMBEDDING_DIM } from "./embedder";
import { assertPublicHttpUrl } from "./url-guard";

export interface EmbeddingProvider {
  id: string;
  label: string;
  /** 维度（检索时维度不符的旧向量自动跳过） */
  dim: number;
  available(): boolean;
  embed(text: string): Promise<number[]>;
}

// ============================================================
//  本地哈希（默认）
// ============================================================

export const localHashProvider: EmbeddingProvider = {
  id: "local-hash",
  label: "本地哈希（离线确定性）",
  dim: EMBEDDING_DIM,
  available: () => true,
  async embed(text) {
    return localEmbedText(text);
  },
};

// ============================================================
//  webllm 注入位（浏览器 WebGPU 嵌入）
// ============================================================

interface WebllmEmbedInject {
  (text: string): Promise<number[]>;
}

function getWebllmInject(): WebllmEmbedInject | null {
  return (globalThis as unknown as { __yycWebllmEmbed?: WebllmEmbedInject }).__yycWebllmEmbed ?? null;
}

export const webllmProvider: EmbeddingProvider = {
  id: "webllm",
  label: "WebGPU 本地模型（webllm 注入位）",
  dim: EMBEDDING_DIM,
  available: () => getWebllmInject() !== null,
  async embed(text) {
    const inject = getWebllmInject();
    if (!inject) { throw new Error("webllm 嵌入未注入（__yycWebllmEmbed）"); }
    const vec = await inject(text);
    return vec.every((v) => typeof v === "number" && Number.isFinite(v)) ? vec : localEmbedText(text);
  },
};

// ============================================================
//  OpenAI 兼容云端（智谱 / Qwen 预设）
// ============================================================

export interface OpenAiCompatOptions {
  id: string;
  label: string;
  baseUrl: string;
  model: string;
  dim: number;
  /** API Key（运行时由 provider-slice 配置注入，禁止硬编码） */
  apiKey: () => string;
  timeoutMs?: number;
}

export function createOpenAiCompatibleEmbeddingProvider(opts: OpenAiCompatOptions): EmbeddingProvider {
  return {
    id: opts.id,
    label: opts.label,
    dim: opts.dim,
    available: () => opts.apiKey().length > 0,
    async embed(text) {
      // URL 公网安全闸：环回/私网/保留地址直接拒绝（构造时校验，逐请求再校验防篡改）
      const url = assertPublicHttpUrl(opts.baseUrl);
      const key = opts.apiKey();
      if (!key) { throw new Error(`${opts.label} 未配置 API Key`); }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15_000);
      try {
        const res = await fetch(url.toString(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({ model: opts.model, input: text }),
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Embedding API ${res.status}: ${res.statusText}`);
        }
        const data = (await res.json()) as { data?: { embedding?: unknown }[] };
        const vec = data.data?.[0]?.embedding;
        if (!Array.isArray(vec) || !vec.every((v) => typeof v === "number" && Number.isFinite(v))) {
          throw new Error("Embedding 返回帧非法");
        }
        return vec;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

/** 智谱 embedding-3 预设 */
export function createZhipuEmbeddingProvider(apiKey: () => string): EmbeddingProvider {
  return createOpenAiCompatibleEmbeddingProvider({
    id: "zhipu-embedding",
    label: "智谱 embedding-3",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4/embeddings",
    model: "embedding-3",
    dim: 2048,
    apiKey,
  });
}

/** Qwen（DashScope 兼容模式）text-embedding-v3 预设 */
export function createQwenEmbeddingProvider(apiKey: () => string): EmbeddingProvider {
  return createOpenAiCompatibleEmbeddingProvider({
    id: "qwen-embedding",
    label: "Qwen text-embedding-v3",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1/embeddings",
    model: "text-embedding-v3",
    dim: 1024,
    apiKey,
  });
}

// 说明：DeepSeek 当前无公开 embedding 端点，不设预设；本地服务器路线走 webllm 注入位
//（公网安全闸拒绝环回/私网地址，OpenAI 兼容通道不指向本机端口）。

// ============================================================
//  全局活动提供方
// ============================================================

let active: EmbeddingProvider = localHashProvider;

export function setActiveEmbeddingProvider(p: EmbeddingProvider): void {
  active = p;
}

export function getActiveEmbeddingProvider(): EmbeddingProvider {
  return active;
}

/** 活动提供方嵌入；不可用/失败自动回落本地哈希（检索永不中断） */
export async function embedWithActive(text: string): Promise<{ vector: number[]; providerId: string; dim: number }> {
  if (active !== localHashProvider && active.available()) {
    try {
      const vector = await active.embed(text);
      return { vector, providerId: active.id, dim: vector.length };
    } catch {
      // 回落
    }
  }
  return { vector: localEmbedText(text), providerId: localHashProvider.id, dim: EMBEDDING_DIM };
}

// ============================================================
//  内置注册表（按 id 激活；云端 Key 存 localStorage，绝不硬编码）
// ============================================================

const BUILTIN_FACTORIES: Record<string, (apiKey: () => string) => EmbeddingProvider> = {
  "local-hash": () => localHashProvider,
  webllm: () => webllmProvider,
  "zhipu-embedding": createZhipuEmbeddingProvider,
  "qwen-embedding": createQwenEmbeddingProvider,
};

export const EMBEDDING_PROVIDER_IDS = Object.keys(BUILTIN_FACTORIES);

function apiKeyStorageKey(id: string): string {
  return `yyc3:ai-assistant:embedding-key:${id}`;
}

export function getEmbeddingApiKey(id: string): string {
  try {
    return localStorage.getItem(apiKeyStorageKey(id)) ?? "";
  } catch {
    return "";
  }
}

/** 按内置 id 激活提供方（幂等；云端 Key 持久化后由闭包惰性读取） */
export function activateEmbeddingProvider(id: string, apiKey?: string): { ok: boolean; error?: string } {
  const factory = BUILTIN_FACTORIES[id];
  if (!factory) {
    return { ok: false, error: `未知提供方: ${id}` };
  }
  if (apiKey !== undefined) {
    try {
      if (apiKey) {
        localStorage.setItem(apiKeyStorageKey(id), apiKey);
      } else {
        localStorage.removeItem(apiKeyStorageKey(id));
      }
    } catch {
      // 隐私模式降级：仅本次会话生效
    }
  }
  active = factory(() => getEmbeddingApiKey(id));
  return { ok: true };
}
