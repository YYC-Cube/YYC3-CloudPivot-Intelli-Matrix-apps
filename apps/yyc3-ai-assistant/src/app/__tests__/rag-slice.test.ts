/**
 * @file: rag-slice.test.ts
 * @description: RAG Zustand Slice 测试 —— 摄取/移除/启用开关/检索注入/引用记录
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [store], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-test-002
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useRagSlice } from "../store/slices/rag-slice";
import {
  setBackendForTesting,
  MemoryBackend,
  clearAllDocuments,
} from "../lib/rag/vector-store";

const S = () => useRagSlice.getState();

beforeEach(async () => {
  setBackendForTesting(new MemoryBackend());
  await clearAllDocuments();
  useRagSlice.setState({ enabled: false, documents: [], lastCitations: [], ingesting: false });
});

describe("rag-slice", () => {
  it("ingest：文本入库且文档元数据进入状态", async () => {
    const doc = await S().ingest("手册.md", "监控中心支持 CPU 告警阈值配置与恢复通知。");
    expect(doc).not.toBeNull();
    expect(S().documents).toHaveLength(1);
    expect(S().documents[0].name).toBe("手册.md");
    expect(S().documents[0].chunkCount).toBeGreaterThan(0);
  });

  it("ingest：空文本拒绝", async () => {
    expect(await S().ingest("empty.md", "   ")).toBeNull();
    expect(S().documents).toHaveLength(0);
  });

  it("remove：移除文档同步状态", async () => {
    const doc = await S().ingest("a.md", "内容A");
    await S().remove(doc!.id);
    expect(S().documents).toHaveLength(0);
  });

  it("enabled=false 时 searchForPrompt 返回空且不记引用", async () => {
    await S().ingest("a.md", "量子加密隧道配置");
    const ctx = await S().searchForPrompt("量子加密隧道");
    expect(ctx).toBe("");
    expect(S().lastCitations).toHaveLength(0);
  });

  it("enabled=true：检索命中注入系统上下文并记录引用", async () => {
    await S().ingest("net.md", "量子加密隧道由-monitor模块管理，密钥每 24 小时轮换一次。");
    S().toggleEnabled();
    expect(S().enabled).toBe(true);
    const ctx = await S().searchForPrompt("量子加密隧道 密钥轮换周期");
    expect(ctx).not.toBe("");
    expect(ctx).toContain("量子加密隧道");
    expect(S().lastCitations.length).toBeGreaterThan(0);
    expect(S().lastCitations[0].docName).toBe("net.md");
  });

  it("enabled=true 但无相关文档：返回空上下文", async () => {
    S().toggleEnabled();
    const ctx = await S().searchForPrompt("毫无关联的查询内容");
    expect(ctx).toBe("");
  });

  it("clearAll：清空文档与引用", async () => {
    await S().ingest("a.md", "内容A");
    S().toggleEnabled();
    await S().searchForPrompt("内容A");
    await S().clearAll();
    expect(S().documents).toHaveLength(0);
    expect(S().lastCitations).toHaveLength(0);
    expect(S().enabled).toBe(true); // clearAll 不改变开关
  });
});
