/**
 * @file: model-assets.ts
 * @description: 0379-World 真实模型资产 / 端点契约 / A2A Agent 编队 — 真源对齐层
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[model-assets],[registry],[a2a]
 *
 * 真源（禁止在本文件编造数据）：
 * - 模型资产/路径/容量：YYC3-MODELS-HUB.html（工作区根，du 实测口径）
 * - 端点/设备矩阵/鉴权/熔断：YYC3-0379-World/docs/0379-world多端设备模型API衔接文档.md（2026-09-03 设备实测基准）
 * - Agent 编队：YYC3-0379-World/docs/模型接入与注册/04-Agent注册规范.md（A2A 生产契约 v1.1.0）
 */

// ============================================================
// 契约常量（与生产网关一致）
// ============================================================

/** 生产鉴权头（网关 v2.0.0：X-API-Key，非 Bearer） */
export const GW_AUTH_HEADER = "X-API-Key";
/** 契约响应头：实际服务上游 */
export const GW_UPSTREAM_HEADER = "X-YYC3-Upstream";
/** 契约响应头：降级标记 */
export const GW_DEGRADED_HEADER = "X-YYC3-Degraded";
/** 生产公网入口 */
export const GW_PROD_ORIGIN = "https://api.0379.world";

/** 对外端点矩阵（现状：chat+models 现役；embeddings/rerank/asr/ocr 待 A 线 P2） */
export interface GwEndpoint {
  path: string;
  label: string;
  status: "live" | "planned";
  statusLabel: string;
}

export const GW_ENDPOINTS: GwEndpoint[] = [
  { path: "/v1/models", label: "模型清单（OpenAI 兼容）", status: "live", statusLabel: "现役" },
  { path: "/v1/chat/completions", label: "对话推理", status: "live", statusLabel: "现役" },
  { path: "/v1/embeddings", label: "向量嵌入（1024 维）", status: "planned", statusLabel: "P2 接入" },
  { path: "/v1/rerank", label: "重排精排", status: "planned", statusLabel: "P2 接入" },
  { path: "/v1/asr", label: "语音识别", status: "planned", statusLabel: "P2 接入" },
  { path: "/v1/ocr", label: "图文识别", status: "planned", statusLabel: "P2 接入" },
];

// ============================================================
// 真实模型资产（NAS / Max 双节点 · du 实测口径）
// ============================================================

export type AssetNode = "nas" | "max";

export interface ModelAsset {
  id: string;
  name: string;
  spec: string;
  vendor: string;
  nodes: Array<{ node: AssetNode; path: string; gb: number | null; note: string }>;
  /** 网关角色（与上游池/Registry 对齐） */
  role: string;
  live: boolean;
}

export const REAL_MODEL_ASSETS: ModelAsset[] = [
  {
    id: "deepseek-v4-flash",
    name: "DeepSeek-V4-Flash",
    spec: "284B MoE · 1M 上下文",
    vendor: "DeepSeek",
    nodes: [
      { node: "nas", path: "/Volume1/yyc3_hd/data/DeepSeek/DeepSeek-V4-Flash", gb: 149, note: "du 实测 149G" },
    ],
    role: "#1 旗舰现役 · N1 :8001 vLLM TP=2",
    live: true,
  },
  {
    id: "glm-5.3-flash",
    name: "GLM-5.3-Flash",
    spec: "BF16 全量 · 多模态",
    vendor: "Z.ai 智谱",
    nodes: [
      { node: "max", path: "/Volumes/Max/models/GLM/GLM-5.3-Flash", gb: 306, note: "BF16 全量 306GB" },
      { node: "nas", path: "/Volume1/yyc3_hd/data/GLM/GLM-5.3-Flash", gb: 306, note: "NAS 副本·与 Max 一致" },
    ],
    role: "Shadow 轮换位（量化后 TP=2）",
    live: false,
  },
  {
    id: "qwen3.8-flash-next",
    name: "Qwen3.8-Flash-Next",
    spec: "HF cache 布局 · snapshots/master",
    vendor: "Alibaba Qwen",
    nodes: [
      { node: "nas", path: "/Volume1/yyc3_hd/data/Qwen/Qwen3.8-Flash-Next/snapshots/master", gb: null, note: "131 分片 + 全套 config" },
    ],
    role: "#1 轻量降级位（在途）",
    live: false,
  },
  {
    id: "qwen3-embedding-8b",
    name: "Qwen3-Embedding-8B",
    spec: "8B · RAG 向量化",
    vendor: "Alibaba Qwen",
    nodes: [
      { node: "max", path: "/Volumes/Max/models/Qwen/Qwen3-Embedding-8B", gb: 14, note: "14GB" },
      { node: "nas", path: "/Volume1/yyc3_hd/data/Qwen/Qwen3-Embedding-8B", gb: 15, note: "NAS 冷备" },
    ],
    role: "N2 :8100 /v1/embeddings（恢复中）",
    live: false,
  },
  {
    id: "qwen3-reranker-8b",
    name: "Qwen3-Reranker-8B",
    spec: "8B · 检索精排",
    vendor: "Alibaba Qwen",
    nodes: [
      { node: "max", path: "/Volumes/Max/models/Qwen/Qwen3-Reranker-8B", gb: 15, note: "15GB" },
      { node: "nas", path: "/Volume1/yyc3_hd/data/Qwen/Qwen3-Reranker-8B", gb: 16, note: "NAS 冷备" },
    ],
    role: "N2 :8101 score/rerank（恢复中）",
    live: false,
  },
  {
    id: "kimi-k2.6",
    name: "Kimi-K2.6",
    spec: "1T MoE / 32B 激活 · MoonViT",
    vendor: "Moonshot",
    nodes: [
      { node: "nas", path: "/Volume1/yyc3_hd/data/Kimi-K2.6", gb: 555, note: "du 实测 555G" },
    ],
    role: "纳管候选（NIM 选型笔记在库）",
    live: false,
  },
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek-V4-Pro",
    spec: "284B MoE · 高阶推理",
    vendor: "DeepSeek",
    nodes: [
      { node: "nas", path: "/Volume1/yyc3_hd/data/DeepSeek/DeepSeek-V4-Pro", gb: 806, note: "du 实测 806G" },
    ],
    role: "纳管候选（NAS 冷备）",
    live: false,
  },
];

// ============================================================
// 设备-模型-API 三方矩阵（衔接文档 §二）
// ============================================================

export interface DeviceEndpoint {
  id: string;
  device: string;
  endpoint: string;
  engine: string;
  model: string;
  status: "live" | "recovering" | "planned";
  statusLabel: string;
}

export const DEVICE_ENDPOINTS: DeviceEndpoint[] = [
  { id: "n1-flagship", device: "N1 DGX 旗舰", endpoint: ":8001/v1", engine: "vllm-openai + ray TP=2", model: "deepseek-v4-flash（64K ctx 服务态）", status: "live", statusLabel: "服务中" },
  { id: "n2-embed", device: "N2 yyc3-102", endpoint: ":8100/v1/embeddings", engine: "vllm serve --task embed", model: "Qwen3-Embedding-8B", status: "recovering", statusLabel: "恢复中" },
  { id: "n2-rerank", device: "N2 yyc3-102", endpoint: ":8101 score", engine: "vllm serve --task score", model: "Qwen3-Reranker-8B", status: "recovering", statusLabel: "恢复中" },
  { id: "n2-chroma", device: "N2 yyc3-102", endpoint: ":8102 Chroma REST", engine: "chromadb 官方容器", model: "向量记忆库", status: "planned", statusLabel: "迁移中" },
  { id: "nas-ollama", device: "yyc3-45 NAS", endpoint: ":11434 /api", engine: "ollama/ollama", model: "CodeGeeX4-9B / Qwen3-14B / ChatGLM3-6B", status: "live", statusLabel: "现役" },
  { id: "nas-openclaw", device: "yyc3-45 NAS", endpoint: "ws://:18789", engine: "OpenClaw Gateway", model: "NemoClaw 推理代理", status: "live", statusLabel: "现役" },
];

// ============================================================
// A2A Agent 编队（生产注册契约 · N2 :25600-07 + 治理 :25700）
// 真源：docs/YYC3-多端部署-Agent代码/YYC3-AI-Family-Agent/README.md §1.3 八成员矩阵
//   三层架构：决策中枢层(元启天枢) / 核心保障层(智云守护·格物宗师·创想灵韵) / 业务执行层(其余四位)
//   端口：文档仅给区间 :25600-07（无逐位对表），此处按目录序 01-08 对位
// ============================================================

export interface A2aAgent {
  id: string;
  name: string;
  role: string;
  port: number;
  layer: "decision" | "core" | "business";
  /** 容器化状态（衔接文档 §二 #7：📋 容器化待上线，env 指向 :8001） */
  deployed: boolean;
}

export const A2A_AGENTS: A2aAgent[] = [
  { id: "yuanqi_tianshu", name: "元启·天枢", role: "总指挥·决策中枢", port: 25600, layer: "decision", deployed: false },
  { id: "zhiyun_shouhu", name: "智云·守护", role: "安全官·行为审计", port: 25601, layer: "core", deployed: false },
  { id: "gewu_zongshi", name: "格物·宗师", role: "质量官·代码分析", port: 25602, layer: "core", deployed: false },
  { id: "chuangxiang_lingyun", name: "创想·灵韵", role: "创意官·内容创作", port: 25603, layer: "core", deployed: false },
  { id: "yanqi_qianhang", name: "言启·千行", role: "导航员·意图识别", port: 25604, layer: "business", deployed: false },
  { id: "yushu_wanwu", name: "语枢·万物", role: "思考者·数据分析", port: 25605, layer: "business", deployed: false },
  { id: "yujian_xianzhi", name: "预见·先知", role: "预言家·趋势预测", port: 25606, layer: "business", deployed: false },
  { id: "zhiyu_bole", name: "知遇·伯乐", role: "推荐官·个性化服务", port: 25607, layer: "business", deployed: false },
];

export const A2A_GOVERNANCE_PORT = 25700;
/** 心跳超时（生产契约：90s 自动离线） */
export const A2A_HEARTBEAT_TIMEOUT_S = 90;
