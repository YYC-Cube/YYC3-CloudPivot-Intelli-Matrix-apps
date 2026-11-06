/**
 * @file: canary-api.ts
 * @description: E2 Canary 切换台数据层 —— 灰度状态 GET / 切换 PUT / 摘除 DELETE（三级降级）+ 步进建议 5→10→30→50→100
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [e2], [canary], [api]
 * @trace_id: YYC3-GW-canary-api-20261007-001
 *
 * 端点对齐 0379-World core/api/api/model_registry.py：
 *   GET    /registry/v1/canary/{alias}  → { alias, baseline, canary, weight, shadow, ... }
 *   PUT    /registry/v1/canary/{alias}  ← CanarySetRequest { baseline, canary, weight(0-100), shadow? }
 *   DELETE /registry/v1/canary/{alias}  → 全量回 baseline
 * 规则：weight 0=暂停灰度仅保留 shadow 采样；自动回退=2min 失败≥5（远端闭环，本层只呈现）。
 */

import { GW_API_BASE } from "./gateway-api";

// ============================================================
// Types
// ============================================================

export interface CanaryConfig {
  alias: string;
  baseline: string;
  canary: string;
  /** 灰度分流百分比 0-100（0=暂停仅 shadow） */
  weight: number;
  shadow: string | null;
  /** 自动回退已发生次数（远端语义：canary_get 返回则已反映） */
  autoRollbacks: number;
  updatedAt: number | null;
}

export interface CanaryStatusResult {
  degraded: boolean;
  config: CanaryConfig | null;
  capturedAt: number;
}

export interface CanarySetPayload {
  baseline: string;
  canary: string;
  weight: number;
  shadow?: string;
}

export interface CanaryMutationResult {
  ok: boolean;
  /** true=真源生效；false=样例态本地模拟 */
  live: boolean;
  message: string;
}

/** 步进建议（远端 03 §5 stages：5→10→30→50→100） */
export const CANARY_STAGES = [5, 10, 30, 50, 100] as const;

export function nextStageWeight(current: number): number {
  const next = CANARY_STAGES.find((s) => s > current);
  return next ?? 100;
}

// ============================================================
// 样例（降级态）
// ============================================================

export const SAMPLE_CANARY_CONFIG: CanaryConfig = {
  alias: "chat-primary",
  baseline: "deepseek-v4-flash",
  canary: "shadow-candidate",
  weight: 10,
  shadow: "shadow-candidate",
  autoRollbacks: 1,
  updatedAt: Date.now() - 42_000,
};

// 样例态本地可变副本（切换台降级演示）
let sampleConfig: CanaryConfig = { ...SAMPLE_CANARY_CONFIG };

export function resetSampleCanary(): void {
  sampleConfig = { ...SAMPLE_CANARY_CONFIG };
}

// ============================================================
// API（三级降级）
// ============================================================

async function req<T>(path: string, init: RequestInit = {}, timeoutMs = 4000): Promise<T> {
  const res = await fetch(`${GW_API_BASE}${path}`, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) { throw new Error(`HTTP ${res.status}`); }
  return (await res.json()) as T;
}

function normalize(raw: Record<string, unknown>, alias: string): CanaryConfig {
  return {
    alias: String(raw.alias ?? alias),
    baseline: String(raw.baseline ?? ""),
    canary: String(raw.canary ?? ""),
    weight: Number(raw.weight ?? 0),
    shadow: (raw.shadow as string) ?? null,
    autoRollbacks: Number(raw.auto_rollbacks ?? raw.autoRollbacks ?? 0),
    updatedAt: typeof raw.updated_at === "number" ? (raw.updated_at as number) * 1000
      : typeof raw.updatedAt === "number" ? (raw.updatedAt as number) : null,
  };
}

/** 读灰度配置（404 = 未配置，非降级） */
export async function getCanary(alias: string): Promise<CanaryStatusResult> {
  try {
    const data = await req<Record<string, unknown>>(`/registry/v1/canary/${encodeURIComponent(alias)}`);
    return { degraded: false, config: normalize(data, alias), capturedAt: Date.now() };
  } catch (err) {
    // 降级：网络/5xx → 样例；真源 404 也走样例（演示态），由 degraded 徽标兜底提示
    void err;
    return { degraded: true, config: { ...sampleConfig, alias }, capturedAt: Date.now() };
  }
}

/** 预检：canary 模型须 ready、weight 界外拦截、baseline=canary 拒绝（远端语义前置） */
export interface PrecheckResult {
  ok: boolean;
  reason: string | null;
}

export function precheckCanary(payload: CanarySetPayload, readyModelIds: string[]): PrecheckResult {
  if (!payload.baseline.trim() || !payload.canary.trim()) {
    return { ok: false, reason: "baseline 与 canary 均必填" };
  }
  if (payload.baseline === payload.canary) {
    return { ok: false, reason: "canary 不可与 baseline 相同" };
  }
  if (payload.weight < 0 || payload.weight > 100) {
    return { ok: false, reason: "weight 须在 0-100" };
  }
  if (readyModelIds.length > 0 && !readyModelIds.includes(payload.canary)) {
    return { ok: false, reason: `canary「${payload.canary}」不在 ready 清单（未就绪不可分流）` };
  }
  return { ok: true, reason: null };
}

/** 切换（PUT 幂等覆盖）——高危 canary:switch */
export async function setCanary(alias: string, payload: CanarySetPayload): Promise<CanaryMutationResult> {
  const pc = precheckCanary(payload, []); // 网络层预检（ready 清单由 UI 侧传入再校）
  if (!pc.ok) { return { ok: false, live: false, message: `预检未过：${pc.reason}` }; }
  try {
    await req(`/registry/v1/canary/${encodeURIComponent(alias)}`, { method: "PUT", body: JSON.stringify(payload) });
    return { ok: true, live: true, message: `${alias} 灰度已更新（weight=${payload.weight}% 真源生效）` };
  } catch {
    sampleConfig = {
      alias, baseline: payload.baseline, canary: payload.canary,
      weight: payload.weight, shadow: payload.shadow ?? null,
      autoRollbacks: sampleConfig.autoRollbacks, updatedAt: Date.now(),
    };
    return { ok: true, live: false, message: `${alias} 灰度已更新（weight=${payload.weight}% 样例态本地生效）` };
  }
}

/** 摘除（DELETE 全量回 baseline）——高危 */
export async function deleteCanary(alias: string): Promise<CanaryMutationResult> {
  try {
    await req(`/registry/v1/canary/${encodeURIComponent(alias)}`, { method: "DELETE" });
    return { ok: true, live: true, message: `${alias} 灰度已摘除（全量回 baseline 真源生效）` };
  } catch {
    sampleConfig = { ...sampleConfig, weight: 0 };
    return { ok: true, live: false, message: `${alias} 灰度已摘除（样例态模拟）` };
  }
}
