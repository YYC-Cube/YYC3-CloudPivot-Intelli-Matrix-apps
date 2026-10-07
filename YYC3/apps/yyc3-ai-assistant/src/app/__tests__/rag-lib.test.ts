/**
 * @file: rag-lib.test.ts
 * @description: RAG 库层测试 —— 分块器/嵌入器/向量库/引擎摄取与检索闭环
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-test-001
 */

import { describe, it, expect, beforeEach } from "vitest";
import { chunkText } from "../lib/rag/chunker";
import { embedText, cosineSimilarity, EMBEDDING_DIM } from "../lib/rag/embedder";
import {
  setBackendForTesting,
  listDocuments,
  removeDocument,
  clearAllDocuments,
  searchVectors,
  MemoryBackend,
} from "../lib/rag/vector-store";
import { ingestDocument, retrieve, buildRagContext, retrieveContext, MAX_CONTEXT_CHARS } from "../lib/rag/rag-engine";

beforeEach(async () => {
  const mem = new MemoryBackend();
  setBackendForTesting(mem);
  await clearAllDocuments();
});

describe("chunker 分块器", () => {
  it("空文本返回空数组", () => {
    expect(chunkText("")).toHaveLength(0);
    expect(chunkText("   \n  ")).toHaveLength(0);
  });

  it("短文本单块且带序号", () => {
    const chunks = chunkText("只有一段短文本");
    expect(chunks).toHaveLength(1);
    expect(chunks[0].index).toBe(0);
  });

  it("多段落切分为多块，块内保留段落原文", () => {
    const text = `${"甲段内容。".repeat(30)}\n\n${"乙段内容。".repeat(30)}\n\n${"丙段内容。".repeat(30)}`;
    const chunks = chunkText(text, { maxLen: 100, overlap: 10 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].text).toContain("甲段内容");
  });

  it("超长段落硬切不超过 maxLen", () => {
    const long = "长".repeat(1000);
    const chunks = chunkText(long, { maxLen: 200, overlap: 20 });
    for (const c of chunks) {
      expect(c.text.length).toBeLessThanOrEqual(200);
    }
    expect(chunks.length).toBeGreaterThan(4);
  });

  it("重叠区生效：相邻块共享上块尾部", () => {
    const long = "字".repeat(500);
    const chunks = chunkText(long, { maxLen: 100, overlap: 20 });
    // 第二块开头应含第一块尾部字符
    expect(chunks[1].text.startsWith("字")).toBe(true);
    expect(chunks[1].text.length).toBeGreaterThan(100 - 20);
  });
});

describe("embedder 嵌入器", () => {
  it("维度固定且 L2 归一化", () => {
    const v = embedText("云枢矩阵 智联万物");
    expect(v).toHaveLength(EMBEDDING_DIM);
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it("确定性：同文本两次嵌入一致", () => {
    expect(embedText("hello world")).toEqual(embedText("hello world"));
  });

  it("语义区分度：相似文本相似度高于无关文本", () => {
    const q = embedText("监控中心 CPU 告警阈值");
    const near = embedText("CPU 告警阈值配置说明");
    const far = embedText("音乐播放列表封面流动画");
    expect(cosineSimilarity(q, near)).toBeGreaterThan(cosineSimilarity(q, far));
  });

  it("空文本零向量，相似度安全为 0", () => {
    const v = embedText("");
    expect(v.every((x) => x === 0)).toBe(true);
    expect(cosineSimilarity(v, embedText("abc"))).toBe(0);
  });
});

describe("rag-engine 摄取与检索闭环", () => {
  it("摄取→落库→文档元数据正确", async () => {
    const { doc, chunkCount } = await ingestDocument("ops手册.md", `# 运维手册\n\n重启命令：systemctl restart yyc3。\n\n备份策略：每日凌晨全量。`);
    expect(doc.name).toBe("ops手册.md");
    expect(chunkCount).toBeGreaterThan(0);
    const docs = await listDocuments();
    expect(docs).toHaveLength(1);
    expect(docs[0].chunkCount).toBe(chunkCount);
  });

  it("检索：相关查询命中正确文档片段且分数高于无关查询", async () => {
    await ingestDocument("a.md", "YYC³ 监控中心的告警规则支持 CPU 与内存阈值。");
    await ingestDocument("b.md", "音乐空间支持封面流与歌词生成。");
    const hits = await retrieve("监控中心 告警规则 CPU 阈值", 2);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].chunk.docName).toBe("a.md");
    const far = await retrieve("封面流 歌词", 1);
    expect(far[0].chunk.docName).toBe("b.md");
  });

  it("空查询不检索", async () => {
    await ingestDocument("a.md", "内容");
    expect(await retrieve("", 3)).toHaveLength(0);
    expect(await retrieve("   ", 3)).toHaveLength(0);
  });

  it("删除文档后检索不再命中", async () => {
    const { doc } = await ingestDocument("temp.md", "唯一的关键词：量子隧穿涂层的监控指标");
    await removeDocument(doc.id);
    const docs = await listDocuments();
    expect(docs).toHaveLength(0);
    const hits = await retrieve("量子隧穿涂层", 3);
    expect(hits).toHaveLength(0);
  });

  it("buildRagContext：低分命中过滤 + 预算截断 + 引用编号", () => {
    const mkHit = (score: number, text: string, name = "doc.md", index = 0) => ({
      chunk: { id: `${name}-${index}-${score}`, docId: name, docName: name, index, text, vector: [] },
      score,
    });
    const ctx = buildRagContext([mkHit(0.9, "高分内容"), mkHit(0.01, "噪声内容")]);
    expect(ctx.citations).toHaveLength(1);
    expect(ctx.systemContext).toContain("高分内容");
    expect(ctx.systemContext).not.toContain("噪声内容");
    expect(ctx.systemContext.length).toBeLessThanOrEqual(MAX_CONTEXT_CHARS + 120);
  });

  it("retrieveContext：无命中返回空上下文", async () => {
    const ctx = await retrieveContext("任何问题");
    expect(ctx.systemContext).toBe("");
    expect(ctx.citations).toHaveLength(0);
  });

  it("searchVectors topK 生效", async () => {
    for (let i = 0; i < 6; i++) {
      await ingestDocument(`d${i}.md`, `第 ${i} 篇关于监控告警的文档内容`);
    }
    const hits = await searchVectors(embedText("监控告警"), 3);
    expect(hits).toHaveLength(3);
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[2].score);
  });
});
