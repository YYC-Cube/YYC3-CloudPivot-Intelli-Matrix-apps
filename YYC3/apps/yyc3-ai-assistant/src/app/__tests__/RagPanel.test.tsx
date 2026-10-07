/**
 * @file: RagPanel.test.tsx
 * @description: RAG 知识库面板组件测试 —— 开关/上传入库/文档删除/引用展示
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [component], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-test-003
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { RagPanel } from "../modules/chat/RagPanel";
import { useRagSlice } from "../store/slices/rag-slice";
import { setBackendForTesting, MemoryBackend, clearAllDocuments } from "../lib/rag/vector-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const S = () => useRagSlice.getState();

function makeTextFile(name: string, content: string): File {
  return new File([content], name, { type: "text/plain" });
}

async function uploadFile(name: string, content: string) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = makeTextFile(name, content);
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);
}

beforeEach(async () => {
  setBackendForTesting(new MemoryBackend());
  await clearAllDocuments();
  useRagSlice.setState({ enabled: false, documents: [], lastCitations: [], ingesting: false });
});

describe("RagPanel 组件", () => {
  it("渲染：空状态提示 + 未启用开关", () => {
    render(<RagPanel />);
    expect(screen.getByTestId("rag-panel")).toBeInTheDocument();
    expect(screen.getByTestId("rag-empty")).toBeInTheDocument();
    expect(screen.getByTestId("rag-toggle")).toHaveTextContent("未启用");
  });

  it("开关切换启用态", () => {
    render(<RagPanel />);
    fireEvent.click(screen.getByTestId("rag-toggle"));
    expect(S().enabled).toBe(true);
    expect(screen.getByTestId("rag-toggle")).toHaveTextContent("检索增强开");
  });

  it("上传文档入库并显示块数", async () => {
    render(<RagPanel />);
    await uploadFile("ops.md", "重启命令 systemctl restart。备份策略每日全量。监控告警阈值 90%。");
    await waitFor(() => {
      expect(screen.getByTestId("rag-doc-list")).toBeInTheDocument();
    });
    expect(S().documents).toHaveLength(1);
    expect(S().documents[0].name).toBe("ops.md");
  });

  it("不支持的扩展名拒绝", async () => {
    render(<RagPanel />);
    await uploadFile("virus.exe", "binary-ish");
    await waitFor(() => {
      expect(S().documents).toHaveLength(0);
    });
  });

  it("删除文档后列表清空", async () => {
    render(<RagPanel />);
    await uploadFile("del.md", "待删除内容");
    await waitFor(() => {
      expect(S().documents).toHaveLength(1);
    });
    const docId = S().documents[0].id;
    fireEvent.click(screen.getByTestId(`rag-doc-delete-${docId}`));
    await waitFor(() => {
      expect(S().documents).toHaveLength(0);
    });
  });

  it("启用后有检索引用时展示引用区", async () => {
    useRagSlice.setState({ enabled: true });
    await S().ingest("cite.md", "监控中心的告警规则引擎支持多级阈值。");
    useRagSlice.setState({
      lastCitations: [{ docName: "cite.md", index: 0, score: 0.82 }],
    });
    render(<RagPanel />);
    expect(screen.getByTestId("rag-citations")).toBeInTheDocument();
    expect(screen.getByText(/本轮引用 1 段/)).toBeInTheDocument();
  });
});
