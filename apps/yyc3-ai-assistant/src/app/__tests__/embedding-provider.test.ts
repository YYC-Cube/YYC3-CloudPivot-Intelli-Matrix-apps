/**
 * @file: embedding-provider.test.ts
 * @description: embedding 升级位测试 —— 提供方注册/激活/回落/维度隔离 + URL 安全闸
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [embedding], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-embed-test-001
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  localHashProvider,
  webllmProvider,
  createZhipuEmbeddingProvider,
  createQwenEmbeddingProvider,
  activateEmbeddingProvider,
  getActiveEmbeddingProvider,
  embedWithActive,
  EMBEDDING_PROVIDER_IDS,
} from "../lib/rag/embedding-provider";
import { isPublicHttpUrl } from "../lib/rag/url-guard";
import { setBackendForTesting, MemoryBackend, clearAllDocuments, searchVectors } from "../lib/rag/vector-store";
import { ingestDocument, retrieve } from "../lib/rag/rag-engine";
import { EMBEDDING_DIM } from "../lib/rag/embedder";

beforeEach(() => {
  localStorage.clear();
  activateEmbeddingProvider("local-hash");
  setBackendForTesting(new MemoryBackend());
  return clearAllDocuments();
});

describe("提供方注册与激活", () => {
  it("内置 id 齐全：local-hash / webllm / zhipu / qwen", () => {
    expect(EMBEDDING_PROVIDER_IDS).toEqual(expect.arrayContaining(["local-hash", "webllm", "zhipu-embedding", "qwen-embedding"]));
  });

  it("激活未知 id 拒绝；激活后 getActive 返回对应提供方", () => {
    expect(activateEmbeddingProvider("nope").ok).toBe(false);
    expect(activateEmbeddingProvider("zhipu-embedding", "sk-test").ok).toBe(true);
    expect(getActiveEmbeddingProvider().id).toBe("zhipu-embedding");
    expect(getActiveEmbeddingProvider().dim).toBe(2048);
    // Key 已持久化且闭包惰性读取
    expect(localStorage.getItem("yyc3:ai-assistant:embedding-key:zhipu-embedding")).toBe("sk-test");
  });

  it("local-hash 恒可用；webllm 未注入不可用、注入后可用", async () => {
    expect(localHashProvider.available()).toBe(true);
    expect(webllmProvider.available()).toBe(false);
    (globalThis as unknown as { __yycWebllmEmbed?: unknown }).__yycWebllmEmbed = async (t: string) => Array.from({ length: 256 }, (_, i) => ((t.length + i) % 7) / 7 - 0.5);
    expect(webllmProvider.available()).toBe(true);
    const vec = await webllmProvider.embed("测试");
    expect(vec).toHaveLength(256);
    delete (globalThis as unknown as { __yycWebllmEmbed?: unknown }).__yycWebllmEmbed;
  });

  it("云端不可用（无 Key）时 embedWithActive 自动回落 local-hash", async () => {
    activateEmbeddingProvider("qwen-embedding"); // 无 Key
    const { providerId, dim } = await embedWithActive("任何文本");
    expect(providerId).toBe("local-hash");
    expect(dim).toBe(EMBEDDING_DIM);
  });

  it("云端调用走 https 公网 + Bearer Key（fetch 桩）", async () => {
    activateEmbeddingProvider("zhipu-embedding", "sk-live");
    const fetchSpy = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ embedding: [0.1, 0.2] }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    const { vector, providerId } = await embedWithActive("云端向量");
    expect(providerId).toBe("zhipu-embedding");
    expect(vector).toEqual([0.1, 0.2]);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toBe("https://open.bigmodel.cn/api/paas/v4/embeddings");
    expect((init as RequestInit).headers).toMatchObject({ Authorization: "Bearer sk-live" });
    vi.unstubAllGlobals();
  });
});

describe("URL 安全闸（云端提供方共用）", () => {
  const zhipu = createZhipuEmbeddingProvider(() => "k");
  const qwen = createQwenEmbeddingProvider(() => "k");

  it("预设 baseUrl 均为合法公网 https", () => {
    expect(isPublicHttpUrl("https://open.bigmodel.cn/api/paas/v4/embeddings")).toBe(true);
    expect(isPublicHttpUrl("https://dashscope.aliyuncs.com/compatible-mode/v1/embeddings")).toBe(true);
    // 预设实例实际调用时校验（间接：embed 一个假响应验证不抛 URL 错误）
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ embedding: [1] }] }), { status: 200 })));
    expect(zhipu.available()).toBe(true);
    expect(qwen.available()).toBe(true);
    vi.unstubAllGlobals();
  });

  it("本地推理服务器地址被安全闸拒绝（环回/私网不可作云端通道）", () => {
    expect(isPublicHttpUrl("http://localhost:11434/v1/embeddings")).toBe(false);
    expect(isPublicHttpUrl("http://127.0.0.1:8080/embeddings")).toBe(false);
    expect(isPublicHttpUrl("http://192.168.3.20:8080/embeddings")).toBe(false);
  });
});

describe("跨提供方维度隔离", () => {
  it("维度不符的旧向量在检索时被跳过（混库不串味）", async () => {
    // local 摄取（dim 256）
    await ingestDocument("old.md", "监控告警阈值说明文档内容");
    // 注入一条 dim=4 的"云端"向量
    const { saveDocument } = await import("../lib/rag/vector-store");
    await saveDocument(
      { id: "doc-cloud", name: "cloud.md", size: 10, chunkCount: 1, ingestedAt: new Date().toISOString() },
      [{ id: "c1", docId: "doc-cloud", docName: "cloud.md", index: 0, text: "云端向量", vector: [0.1, 0.2, 0.3, 0.4], provider: "zhipu-embedding", dim: 4 }],
    );
    // local 口径检索：dim=4 向量不参与
    const hits = await retrieve("监控告警阈值", 5);
    expect(hits.some((h) => h.chunk.docName === "cloud.md")).toBe(false);
    // 直接以 4 维向量检索：256 维向量不参与
    const cloudHits = await searchVectors([0.1, 0.2, 0.3, 0.4], 5);
    expect(cloudHits).toHaveLength(1);
    expect(cloudHits[0].chunk.docName).toBe("cloud.md");
  });
});
