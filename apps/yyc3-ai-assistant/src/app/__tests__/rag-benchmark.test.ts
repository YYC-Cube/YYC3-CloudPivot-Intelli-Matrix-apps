/**
 * @file: rag-benchmark.test.ts
 * @description: E1 RAG 检索质量基准 —— 10 基准问答（多文档库 top-1 命中率 ≥80% 闸门）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rag], [benchmark], [ai-assistant]
 * @trace_id: YYC3-assistant-rag-benchmark-20261007-001
 *
 * @brief: 基准口径（诚实声明）：当前嵌入器为**词法哈希**（字符 bigram + 词特征），
 *          不具备同义改写泛化——基准查询复用文档词汇但变换语序/组合，
 *          度量的是"多文档干扰下的定位能力"。同义泛化待 embedding 升级位（webllm/智谱）后重测。
 */

import { describe, it, expect, beforeAll } from "vitest";
import {
  setBackendForTesting,
  MemoryBackend,
  clearAllDocuments,
} from "../lib/rag/vector-store";
import { retrieve } from "../lib/rag/rag-engine";

// ============================================================
//  知识库：七应用领域文档（10 段，互相有词汇干扰）
// ============================================================

const DOCS: Record<string, string> = {
  "monitor.md": `监控中心告警体系。CPU 使用率超过 90% 触发 warning，持续 5 分钟升级为 critical。
内存告警阈值默认 85%，支持按节点覆盖。告警恢复后自动发送恢复通知到推送通道。`,

  "ops.md": `运维手册：服务部署使用 pnpm build 构建产物，deploy/server.mjs 为静态服务器入口。
容器化运行时日志通过 docker logs 查看，重启策略 unless-stopped 保证崩溃自愈。`,

  "ai.md": `智能助理支持四通道模型：智谱 GLM、DeepSeek、Ollama 本地推理与 WebGPU 浏览器端推理。
API Key 在模型配置页填写，本地 Ollama 无需密钥。流式输出采用 SSE 协议逐字渲染。`,

  "music.md": `音乐空间曲库扫描：从 Music-Mp3 与 D-Music 目录读取音频文件，
按"艺术家 - 标题"解析元数据，封面流与歌词生成依赖曲库扫描结果。`,

  "family.md": `AI 家人长期记忆：对话中提到"我最喜欢"或"请记住"会沉淀为记忆条目，
偏好、事实、习惯三类分档存储。次日早晨主动问候会引用最近七天的记忆。`,

  "admin.md": `系统管理 RBAC 治理：角色到路由与命令白名单的授权矩阵，
超级管理员拥有全部权限，导入策略前必须通过校验器并预览差异。`,

  "dev.md": `开发者工作站 Agent 闭环：任务先由规划智能体拆解为步骤清单，
编码者应用最小补丁，终端执行白名单命令构建验证，失败时自愈智能体重试不超过三次。`,

  "ui.md": `主题定制支持暗色赛博朋克风格与自定义主色，配色令牌实时预览。
组件库遵循玻璃拟态规范，卡片半透明叠加背景光晕。`,

  "data.md": `数据编辑中心支持表格内联编辑与批量导入导出，字段类型校验在提交时执行。
数据快照每次保存自动生成，可回滚到任意历史版本。`,

  "pwa.md": `PWA 离线能力：Service Worker 缓存静态资源，安装提示在满足条件时弹出。
推送通知经过推送通道下发，离线队列在网络恢复后自动同步。`,
};

interface BenchCase {
  query: string;
  expectDoc: string;
  note: string;
}

const CASES: BenchCase[] = [
  { query: "CPU 使用率告警阈值是多少", expectDoc: "monitor.md", note: "直接关键词" },
  { query: "内存告警阈值 节点覆盖 恢复通知", expectDoc: "monitor.md", note: "多关键词组合" },
  { query: "pnpm build 静态服务器部署入口", expectDoc: "ops.md", note: "部署词汇" },
  { query: "docker logs 查看容器日志 重启策略", expectDoc: "ops.md", note: "容器词汇干扰 ui.md 无" },
  { query: "Ollama 本地推理 需要 API Key 吗", expectDoc: "ai.md", note: "问答式查询" },
  { query: "封面流 歌词生成 依赖什么", expectDoc: "music.md", note: "依赖关系问答" },
  { query: "早上问候会引用哪段时间的记忆", expectDoc: "family.md", note: "时间状语变换" },
  { query: "导入策略前需要预览差异吗 超级管理员", expectDoc: "admin.md", note: "RBAC 词汇" },
  { query: "自愈智能体最多重试几次", expectDoc: "dev.md", note: "数量问答" },
  { query: "离线队列 网络恢复 自动同步", expectDoc: "pwa.md", note: "与 data.md 快照词汇区分" },
];

let hitCount = 0;

beforeAll(async () => {
  setBackendForTesting(new MemoryBackend());
  await clearAllDocuments();
  for (const [name, text] of Object.entries(DOCS)) {
    const { ingestDocument } = await import("../lib/rag/rag-engine");
    await ingestDocument(name, text);
  }
});

describe("RAG 检索基准（10 基准问答 · top-1 命中）", () => {
  for (const c of CASES) {
    it(`[${c.note}] ${c.query} → ${c.expectDoc}`, async () => {
      const hits = await retrieve(c.query, 3);
      expect(hits.length).toBeGreaterThan(0);
      const top1 = hits[0].chunk.docName;
      if (top1 === c.expectDoc) { hitCount++; }
      // 单案断言：top1 命中，或 top1 在 top3 内（宽松记录）
      const top3Contains = hits.some((h) => h.chunk.docName === c.expectDoc);
      expect(top1 === c.expectDoc || top3Contains).toBe(true);
    });
  }

  it("基准汇总：top-1 命中率 ≥ 80%（8/10 闸门）", async () => {
    // 重新逐案统计（避免依赖 it 执行顺序副作用）
    let hits = 0;
    for (const c of CASES) {
      const result = await retrieve(c.query, 3);
      if (result[0]?.chunk.docName === c.expectDoc) { hits++; }
    }
    expect(hits).toBeGreaterThanOrEqual(8);
    hitCount = hits;
  });
});
