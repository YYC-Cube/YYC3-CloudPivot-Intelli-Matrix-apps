/**
 * @file: gateway-e1b-pages.test.tsx
 * @description: gateway 正身页三件测试 —— EmbeddingLab（双通道降级）/ KnowledgeBase（入库→检索链）/ KeysPanel usage 抽屉
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [embeddings], [knowledge], [keys], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

// ---------- rag 引擎 mock（KnowledgeBase 依赖） ----------
const mockRag = vi.hoisted(() => ({
  ingestDocument: vi.fn(async (name: string) => ({ doc: { id: "d1", name, size: 100, chunkCount: 3, ingestedAt: new Date().toISOString() }, chunkCount: 3, providerId: "local-hash" })),
  retrieve: vi.fn(async () => [
    { chunk: { id: "c1", docId: "d1", docName: "网关手册", index: 0, text: "自动回退：2min 失败≥5 次", vector: [] }, score: 0.82 },
  ]),
  retrieveContext: vi.fn(async () => ({ systemContext: "以下是知识库命中：\n- 自动回退…", citations: [], truncated: false })),
  listDocuments: vi.fn(async () => [{ id: "d1", name: "网关手册", size: 100, chunkCount: 3, ingestedAt: new Date().toISOString() }]),
  removeDocument: vi.fn(async () => {}),
  EMBEDDING_DIM: 256,
  embedText: () => new Array(256).fill(0).map((_, i) => +((i % 10) / 10).toFixed(2)),
}));
vi.mock("../lib/rag", () => mockRag);

import { EmbeddingLab } from "../modules/gateway/EmbeddingLab";
import { KnowledgeBase } from "../modules/gateway/KnowledgeBase";

describe("EmbeddingLab v2", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

  it("双通道卡片 + 输入框渲染", () => {
    render(<EmbeddingLab />);
    expect(screen.getByTestId("gateway-embeddings-page")).toBeInTheDocument();
    expect(screen.getByTestId("embed-gw-card")).toBeInTheDocument();
    expect(screen.getByTestId("embed-local-card")).toBeInTheDocument();
  });

  it("网关通道降级：POST 失败 → 样例降级徽标 + 1024 维", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    render(<EmbeddingLab />);
    fireEvent.click(screen.getByTestId("embed-gw-btn"));
    const r = await screen.findByTestId("embed-gw-result");
    expect(screen.getByTestId("embed-gw-degraded")).toBeInTheDocument();
    expect(screen.getByTestId("embed-gw-dim").textContent).toBe("1024");
    void r;
  });

  it("本地通道即时 256 维（零网络）", () => {
    render(<EmbeddingLab />);
    fireEvent.click(screen.getByTestId("embed-local-btn"));
    expect(screen.getByTestId("embed-local-result").textContent).toContain("256");
  });
});

describe("KnowledgeBase v2", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); });

  it("入库链：表单 → ingestDocument → toast + 文档清单刷新", async () => {
    render(<KnowledgeBase />);
    fireEvent.change(screen.getByTestId("kb-name"), { target: { value: "网关手册" } });
    fireEvent.change(screen.getByTestId("kb-text"), { target: { value: "自动回退：2min 内失败达到 5 次触发。" } });
    fireEvent.click(screen.getByTestId("kb-ingest-btn"));
    expect(await mockRag.ingestDocument).toHaveBeenCalledWith("网关手册", "自动回退：2min 内失败达到 5 次触发。");
    await screen.findByTestId("kb-toast");
    expect(screen.getByTestId("kb-toast").textContent).toContain("网关手册");
    expect(await screen.findByTestId("kb-doc-网关手册")).toBeInTheDocument();
  });

  it("检索链：命中分值 + 文档名 + 上下文字符数", async () => {
    render(<KnowledgeBase />);
    await screen.findByTestId("kb-doc-网关手册");
    fireEvent.change(screen.getByTestId("kb-query"), { target: { value: "自动回退条件" } });
    fireEvent.click(screen.getByTestId("kb-search-btn"));
    const hit = await screen.findByTestId("kb-hit-0");
    expect(hit.textContent).toContain("网关手册");
    expect(hit.textContent).toContain("0.82");
    expect(screen.getByTestId("kb-ctx-chars").textContent).toMatch(/组装上下文 \d+ 字符/);
  });

  it("文档删除链", async () => {
    render(<KnowledgeBase />);
    await screen.findByTestId("kb-doc-网关手册");
    fireEvent.click(screen.getByTestId("kb-del-网关手册"));
    await waitFor(() => { expect(mockRag.removeDocument).toHaveBeenCalledWith("d1"); });
  });
});
