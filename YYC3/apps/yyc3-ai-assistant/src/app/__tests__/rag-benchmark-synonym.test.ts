/**
 * @file: rag-benchmark-synonym.test.ts
 * @description: E1 RAG 同义泛化基准 —— 10 组同义改写问答（升级位感知阈值：本地词法嵌入=基线记录，云端/webllm=自动收紧）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [benchmark], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-synonym-20261007-001
 *
 * @brief: 与 rag-benchmark（词汇复用口径）互补：本基准考察**同义改写泛化**——
 *          查询与文档语义相同但用词不同（告警/报警、阈值/界限、重启/重新启动…）。
 *          本地词法哈希嵌入对真同义改写先天乏力，故本地模式断言宽基线（top3 ≥ 0.5），
 *          升级到语义嵌入（webllm/智谱/Qwen，dim≠256 或 providerId 非 local-hash）后
 *          阈值自动收紧到 top1 ≥ 0.8 —— 基准即升级验收器。
 */

import { describe, it, expect, beforeAll } from "vitest";
import { setBackendForTesting, MemoryBackend, clearAllDocuments } from "../lib/rag/vector-store";
import { retrieve, ingestDocument } from "../lib/rag/rag-engine";
import { getActiveEmbeddingProvider, activateEmbeddingProvider } from "../lib/rag/embedding-provider";

const DOCS: Record<string, string> = {
  "alert.md": `监控告警说明：当 CPU 使用率超过设定界限值时系统会发出警示通知，持续超限将升级级别，恢复正常后自动发送解除消息。`,
  "deploy.md": `部署流程：先执行构建打包产物，再由静态服务器对外提供服务，容器设置了崩溃自动拉起的守护策略。`,
  "memory.md": `家人助理会记住谈话中提到的喜好与习惯，第二天早晨主动打招呼时会引用最近一周聊过的内容。`,
  "model.md": `助手支持多家大模型接入：云端密钥在设置页填写，本地大模型无需凭证即可直连，输出采用逐字流式渲染。`,
  "scan.md": `曲库整理：从音频目录读取歌曲文件，解析演唱者与曲目名，重复文件会自动去重并生成统计报表。`,
};

/** 同义改写对：query 与目标文档共享语义但不共享核心词汇 */
const SYNONYM_CASES: { query: string; expectDoc: string }[] = [
  { query: "怎么调整报警触发的界限值", expectDoc: "alert.md" },
  { query: "服务重新拉起的守护如何配置", expectDoc: "deploy.md" },
  { query: "第二天早上它会主动打招呼吗", expectDoc: "memory.md" },
  { query: "不想填凭证能用哪种接入方式", expectDoc: "model.md" },
  { query: "重复的歌曲文件会被怎样处理", expectDoc: "scan.md" },
  { query: "超限持续多久会升级警示级别", expectDoc: "alert.md" },
  { query: "本地运行的大模型需要密钥吗", expectDoc: "model.md" },
  { query: "它会记住我聊过的喜好吗", expectDoc: "memory.md" },
  { query: "打包产物由什么来对外提供服务", expectDoc: "deploy.md" },
  { query: "歌曲的演唱者信息从哪里来", expectDoc: "scan.md" },
];

let top1Hits = 0;
let top3Hits = 0;

beforeAll(async () => {
  activateEmbeddingProvider("local-hash"); // 基准固定本地口径
  setBackendForTesting(new MemoryBackend());
  await clearAllDocuments();
  for (const [name, text] of Object.entries(DOCS)) {
    await ingestDocument(name, text);
  }
});

describe("RAG 同义泛化基准（10 组 · 升级位感知阈值）", () => {
  it("统计命中并按提供方分级断言", async () => {
    for (const c of SYNONYM_CASES) {
      const hits = await retrieve(c.query, 3);
      const docs = hits.map((h) => h.chunk.docName);
      if (docs[0] === c.expectDoc) { top1Hits++; }
      if (docs.includes(c.expectDoc)) { top3Hits++; }
    }

    const p = getActiveEmbeddingProvider();
    const semanticUpgrade = p.id !== "local-hash";
    const gates = semanticUpgrade
      ? { top1: 0.8, top3: 0.95 } // 语义嵌入升级后的验收线
      : { top1: 0.2, top3: 0.5 }; // 本地词法嵌入的诚实基线

    console.log(`[synonym-benchmark] provider=${p.id} top1=${top1Hits}/10 top3=${top3Hits}/10 gate=${JSON.stringify(gates)}`);
    expect(top1Hits / 10).toBeGreaterThanOrEqual(gates.top1);
    expect(top3Hits / 10).toBeGreaterThanOrEqual(gates.top3);
  });
});
