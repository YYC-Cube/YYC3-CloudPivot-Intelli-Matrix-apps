/**
 * @file: manifest-bridge.ts
 * @description: MiniMax-H3 产线数据桥 · manifest.json 单一事实源 · 三级降级链（真连 → 样例 → 报错）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [digital-human],[manifest],[bridge]
 *
 * @details:
 * - 远端真源：YYC3-MiniMax-H3 产线 manifest.json（批次/评分/Seed 单一事实源）
 * - 真连位：DH_MANIFEST_URL（同盘/同源反代均可）；不可达时降级内置样例（degraded:true）
 * - 五步闭环：批量生成 → 口型评分 → 人工精评 → 报告分析 → Seed 回写
 */

/** 环境读取（缺失回落，家族 env 垫片口径） */
function envRaw(key: string): string {
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  return meta.env?.[key] ?? "";
}

/**
 * E1 真连桥 URL 解析：VITE_DH_MANIFEST_URL（跨域直连产线）优先，
 * 缺省同源反代 /api/dh/manifest（deploy/server.mjs 按 DH_MANIFEST_UPSTREAM 转发）。
 */
export function resolveDhManifestUrl(): string {
  return envRaw("VITE_DH_MANIFEST_URL") || "/api/dh/manifest";
}

export function resolveDhEngineUrl(): string {
  return envRaw("VITE_DH_ENGINE_URL") || "/api/dh/engine";
}

export const DH_MANIFEST_URL = resolveDhManifestUrl();

export type StationId =
  | "generate"
  | "lipsync"
  | "review"
  | "analyze"
  | "seed"
  | "archive"
  | "export"
  | "engine";

export interface DhBatch {
  id: string;
  prompt: string;
  seed: number;
  station: StationId;
  lipsyncScore: number | null;
  createdAt: number;
  failed: boolean;
}

export interface DhManifest {
  degraded: boolean;
  capturedAt: number;
  batchesToday: number;
  batchesTotal: number;
  lipsyncAvg: number;
  currentBatchId: string | null;
  batches: DhBatch[];
}

export const STATION_SEQUENCE: StationId[] = [
  "generate",
  "lipsync",
  "review",
  "analyze",
  "seed",
  "archive",
  "export",
  "engine",
];

export const STATION_LABEL: Record<StationId, string> = {
  generate: "批量生成",
  lipsync: "口型评分",
  review: "人工精评",
  analyze: "报告分析",
  seed: "Seed 回写",
  archive: "资产入库",
  export: "成片导出",
  engine: "引擎维护",
};

// ============================================================
// 样例数据（降级态 · 内置 28 项对齐 music 曲库清单先例，此处 12 批次）
// ============================================================

function sampleBatches(): DhBatch[] {
  const stations: StationId[] = ["generate", "lipsync", "review", "analyze", "seed", "archive", "export", "generate", "lipsync", "review", "generate", "lipsync"];
  const prompts = [
    "工装青年侧脸特写·晨光", "数字人主播·新闻口播", "导师形象·半身讲解", "客服数字人·微笑问候",
    "虚拟偶像·舞台环视", "方言配音·老大爷", "英文口播·科技评测", "童声数字人·绘本朗读",
    "手语数字人·无障碍播报", "气象主播·动态图表", "企业培训·操作演示", "文旅讲解·景点导览",
  ];
  return prompts.map((p, i) => ({
    id: `batch-${String(i + 1).padStart(3, "0")}`,
    prompt: p,
    seed: 42000 + i * 137,
    station: stations[i],
    lipsyncScore: stations[i] === "generate" ? null : Number((0.72 + ((i * 7) % 23) / 100).toFixed(2)),
    createdAt: Date.now() - (i + 1) * 3_600_000,
    failed: i === 9,
  }));
}

export const SAMPLE_MANIFEST: DhManifest = {
  degraded: true,
  capturedAt: 0,
  batchesToday: 5,
  batchesTotal: 12,
  lipsyncAvg: 0.84,
  currentBatchId: "batch-001",
  batches: sampleBatches(),
};

// ============================================================
// 探针
// ============================================================

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
}

/** 产线清单：真连成功 degraded:false；任何失败降级样例 */
export async function fetchDhManifest(): Promise<DhManifest> {
  try {
    const res = await fetchWithTimeout(resolveDhManifestUrl());
    if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
    const data = (await res.json()) as Partial<DhManifest>;
    const batches = Array.isArray(data.batches) ? data.batches : [];
    if (batches.length === 0) { throw new Error("empty manifest"); }
    return {
      degraded: false,
      capturedAt: Date.now(),
      batchesToday: data.batchesToday ?? batches.length,
      batchesTotal: data.batchesTotal ?? batches.length,
      lipsyncAvg: data.lipsyncAvg ?? 0,
      currentBatchId: data.currentBatchId ?? batches[0]?.id ?? null,
      batches,
    };
  } catch {
    return { ...SAMPLE_MANIFEST, capturedAt: Date.now() };
  }
}

/** 引擎健康（docker-observer 范式只读）：MPS/显存样例位，E1 接真探针 */
export interface EngineHealth {
  degraded: boolean;
  device: string;
  vramUsedGb: number;
  vramTotalGb: number;
  queueDepth: number;
  processes: Array<{ pid: number; name: string; gpuPct: number }>;
}

export const SAMPLE_ENGINE: EngineHealth = {
  degraded: true,
  device: "M4 Max 128GB (MPS)",
  vramUsedGb: 74,
  vramTotalGb: 128,
  queueDepth: 2,
  processes: [
    { pid: 8101, name: "batch_ref2va_nf4", gpuPct: 86 },
    { pid: 8102, name: "score_lipsync (SyncNet)", gpuPct: 31 },
  ],
};

export async function fetchEngineHealth(): Promise<EngineHealth> {
  try {
    const res = await fetchWithTimeout(resolveDhEngineUrl());
    if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
    const data = (await res.json()) as EngineHealth;
    return { ...data, degraded: false };
  } catch {
    return { ...SAMPLE_ENGINE };
  }
}
