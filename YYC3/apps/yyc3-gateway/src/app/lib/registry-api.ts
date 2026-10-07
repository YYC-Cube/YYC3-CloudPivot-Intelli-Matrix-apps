/**
 * @file: registry-api.ts
 * @description: E1 Registry 管控数据层 —— 远端 /registry/v1 CRUD + 心跳新鲜度 + 三级降级（真连→样例→degraded 徽标）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [e1], [registry], [api]
 * @trace_id: YYC3-GW-registry-api-20261007-001
 *
 * 端点对齐 0379-World core/api/api/model_registry.py（经 deploy /api/gw/* 反代，契约头透传）。
 * 字段对齐 core/database/init/005_model_registry.sql。
 */

import { GW_API_BASE } from "./gateway-api";

// ============================================================
// Types（对齐远端 005 SQL 字段）
// ============================================================

export type RegistryBackend = "local" | "openai" | "zhipu" | "deepseek" | "ollama" | "custom";

export interface RegistryModel {
  modelId: string;
  displayName: string;
  backend: string;
  enabled: boolean;
  version: string;
  /** 三必显（规划 §五 规范化）：心跳时间 / 健康态 / 容量 */
  lastHeartbeatAt: number | null;
  health: "green" | "yellow" | "red" | "unknown";
  maxConcurrency: number;
  avgLatencyMs: number;
  throughputTps: number;
  costPer1kTokens: number;
  baseUrl: string | null;
  fallbackUrl: string | null;
  tags: string[];
}

export interface RegistryVersion {
  version: string;
  createdAt: number;
  note?: string;
}

export interface RegistryListResult {
  degraded: boolean;
  models: RegistryModel[];
  capturedAt: number;
}

export interface RegisterPayload {
  modelId: string;
  displayName: string;
  backend: string;
  baseUrl?: string;
  fallbackUrl?: string;
  maxConcurrency?: number;
  costPer1kTokens?: number;
  tags?: string[];
}

// ============================================================
// 样例注册表（降级态 · 与本机 :8000 样例服务注册表同语义）
// ============================================================

const now = Date.now();

export const SAMPLE_REGISTRY: RegistryModel[] = [
  {
    modelId: "deepseek-v4-flash", displayName: "DeepSeek V4 Flash", backend: "local",
    enabled: true, version: "v2.3.0", lastHeartbeatAt: now - 12_000, health: "green",
    maxConcurrency: 64, avgLatencyMs: 210, throughputTps: 88.5, costPer1kTokens: 0,
    baseUrl: "http://n1:8001", fallbackUrl: null, tags: ["chat", "tp2", "gb10"],
  },
  {
    modelId: "embedding-1024", displayName: "Embeddings 1024 维", backend: "local",
    enabled: true, version: "v1.8.2", lastHeartbeatAt: now - 45_000, health: "green",
    maxConcurrency: 32, avgLatencyMs: 95, throughputTps: 120, costPer1kTokens: 0,
    baseUrl: "http://n1:8001", fallbackUrl: null, tags: ["embeddings"],
  },
  {
    modelId: "rerank-1b-v2", displayName: "Rerank 1B v2", backend: "local",
    enabled: true, version: "v1.4.0", lastHeartbeatAt: now - 240_000, health: "yellow",
    maxConcurrency: 16, avgLatencyMs: 140, throughputTps: 45, costPer1kTokens: 0,
    baseUrl: "http://n1:8002", fallbackUrl: "http://n1:8001", tags: ["rerank"],
  },
  {
    modelId: "shadow-candidate", displayName: "Shadow 候选（灰度）", backend: "local",
    enabled: false, version: "v0.9.0-rc2", lastHeartbeatAt: null, health: "unknown",
    maxConcurrency: 8, avgLatencyMs: 0, throughputTps: 0, costPer1kTokens: 0,
    baseUrl: "http://n2:8001", fallbackUrl: null, tags: ["shadow", "canary"],
  },
];

export const SAMPLE_VERSIONS: RegistryVersion[] = [
  { version: "v2.3.0", createdAt: now - 3 * 86400_000, note: "当前生产版（10-05 治理+终审增量）" },
  { version: "v2.2.1", createdAt: now - 9 * 86400_000, note: "Registry 心跳 Token 防伪造" },
  { version: "v2.1.0", createdAt: now - 21 * 86400_000, note: "Canary/Shadow 半自动热切换" },
];

// ============================================================
// 心跳新鲜度（规划 §五：心跳时间三必显之一）
// ============================================================

export type HeartbeatFreshness = "fresh" | "aging" | "stale" | "none";

export function heartbeatFreshness(
  lastHeartbeatAt: number | null,
  nowMs: number = Date.now(),
): HeartbeatFreshness {
  if (lastHeartbeatAt == null) { return "none"; }
  const age = nowMs - lastHeartbeatAt;
  if (age < 60_000) { return "fresh"; }
  if (age < 300_000) { return "aging"; }
  return "stale";
}

// ============================================================
// API（三级降级：真连 → 样例 → degraded 徽标）
// ============================================================

async function req<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 4000,
): Promise<T> {
  const res = await fetch(`${GW_API_BASE}${path}`, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
  return (await res.json()) as T;
}

/** 远端模型行 → 前端模型（容错缺字段） */
function normalize(raw: Record<string, unknown>): RegistryModel {
  const hb = typeof raw.last_heartbeat_at === "number" ? (raw.last_heartbeat_at as number) * 1000 : null;
  return {
    modelId: String(raw.model_id ?? raw.id ?? "?"),
    displayName: String(raw.display_name ?? raw.model_id ?? "?"),
    backend: String(raw.backend ?? "custom"),
    enabled: raw.enabled !== false,
    version: String(raw.version ?? "v1.0.0"),
    lastHeartbeatAt: hb,
    health: (raw.health as RegistryModel["health"]) ?? (hb ? "green" : "unknown"),
    maxConcurrency: Number(raw.max_concurrency ?? 1),
    avgLatencyMs: Number(raw.avg_latency_ms ?? 0),
    throughputTps: Number(raw.throughput_tps ?? 0),
    costPer1kTokens: Number(raw.cost_per_1k_tokens ?? 0),
    baseUrl: (raw.base_url as string) ?? null,
    fallbackUrl: (raw.fallback_url as string) ?? null,
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [],
  };
}

export async function listRegistryModels(): Promise<RegistryListResult> {
  try {
    const data = await req<{ data?: unknown[] } | unknown[]>("/registry/v1/models");
    const arr = Array.isArray(data) ? data : (data.data ?? []);
    return { degraded: false, models: arr.map((r) => normalize(r as Record<string, unknown>)), capturedAt: Date.now() };
  } catch {
    return { degraded: true, models: SAMPLE_REGISTRY, capturedAt: Date.now() };
  }
}

export interface MutationResult {
  ok: boolean;
  /** true = 请求已达真源；false = 降级态本地模拟成功 */
  degraded: boolean;
  message: string;
}

/** 纳管（幂等：同 model_id 覆盖）——降级态仅本地生效（刷新即失，徽标提示） */
export async function registerModel(payload: RegisterPayload): Promise<MutationResult> {
  try {
    await req("/registry/v1/models", { method: "POST", body: JSON.stringify(payload) });
    return { ok: true, degraded: false, message: `已纳管 ${payload.modelId}（真源生效）` };
  } catch {
    SAMPLE_REGISTRY.unshift({
      modelId: payload.modelId, displayName: payload.displayName, backend: payload.backend,
      enabled: true, version: "v1.0.0", lastHeartbeatAt: null, health: "unknown",
      maxConcurrency: payload.maxConcurrency ?? 1, avgLatencyMs: 0, throughputTps: 0,
      costPer1kTokens: payload.costPer1kTokens ?? 0,
      baseUrl: payload.baseUrl ?? null, fallbackUrl: payload.fallbackUrl ?? null,
      tags: payload.tags ?? [],
    });
    return { ok: true, degraded: true, message: `已纳管 ${payload.modelId}（样例态本地生效 · 网关可达后需重提交）` };
  }
}

/** 启停（PATCH enabled） */
export async function setModelEnabled(modelId: string, enabled: boolean): Promise<MutationResult> {
  try {
    await req(`/registry/v1/models/${encodeURIComponent(modelId)}`, { method: "PATCH", body: JSON.stringify({ enabled }) });
    return { ok: true, degraded: false, message: `${modelId} 已${enabled ? "启用" : "停用"}（真源生效）` };
  } catch {
    const m = SAMPLE_REGISTRY.find((x) => x.modelId === modelId);
    if (m) { m.enabled = enabled; }
    return { ok: true, degraded: true, message: `${modelId} 已${enabled ? "启用" : "停用"}（样例态本地生效）` };
  }
}

/** 注销（DELETE）——高危：UI 须二次确认 */
export async function deregisterModel(modelId: string): Promise<MutationResult> {
  try {
    await req(`/registry/v1/models/${encodeURIComponent(modelId)}`, { method: "DELETE" });
    return { ok: true, degraded: false, message: `${modelId} 已注销（真源生效）` };
  } catch {
    const i = SAMPLE_REGISTRY.findIndex((x) => x.modelId === modelId);
    if (i >= 0) { SAMPLE_REGISTRY.splice(i, 1); }
    return { ok: true, degraded: true, message: `${modelId} 已注销（样例态本地生效）` };
  }
}

/** 版本历史 */
export async function listModelVersions(modelId: string): Promise<{ degraded: boolean; versions: RegistryVersion[] }> {
  try {
    const data = await req<{ versions?: RegistryVersion[] }>(`/registry/v1/models/${encodeURIComponent(modelId)}/versions`);
    return { degraded: false, versions: data.versions ?? [] };
  } catch {
    return { degraded: true, versions: SAMPLE_VERSIONS };
  }
}

/** 版本回滚（高危） */
export async function rollbackModel(modelId: string, version: string): Promise<MutationResult> {
  try {
    await req(`/registry/v1/models/${encodeURIComponent(modelId)}/rollback`, { method: "POST", body: JSON.stringify({ version }) });
    return { ok: true, degraded: false, message: `${modelId} 已回滚至 ${version}（真源生效）` };
  } catch {
    return { ok: true, degraded: true, message: `${modelId} 回滚至 ${version}（样例态模拟）` };
  }
}
