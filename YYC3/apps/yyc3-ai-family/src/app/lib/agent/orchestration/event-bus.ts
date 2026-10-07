/**
 * @file: event-bus.ts
 * @description: 事件接入层 · 标准化、P0-P3 分级、去重抑制（框架 §5.1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[event]
 *
 * @brief: 统一接收多源触发源，输出标准化 OpsEvent — 感知阶段第一环
 */

import type { Clock, EventTier, IntakeResult, OpsEvent, OpsEventSource } from "./orchestration-types";

// ============================================================
// 分级规则（框架 sentinel SKILL 1.2）
// ============================================================

/** 按影响面与核心链路判定事件等级 */
export function gradeEvent(coreLink: boolean, impactRatio: number, isOutage: boolean): EventTier {
  if (isOutage || (coreLink && impactRatio > 0.5)) {return "P0";}
  if (coreLink && impactRatio > 0.1) {return "P1";}
  if (impactRatio > 0) {return "P2";}
  return "P3";
}

/** 事件指纹：同源同类型同链路视为同一事件 */
export function fingerprintOf(type: string, source: OpsEventSource, links: string[]): string {
  return `${source}::${type}::${[...links].sort().join("+")}`;
}

// ============================================================
// 事件接入总线
// ============================================================

interface RawEventInput {
  type: string;
  source: OpsEventSource;
  summary: string;
  coreLink?: boolean;
  impactRatio?: number;
  isOutage?: boolean;
  evidence?: Record<string, unknown>;
  links?: string[];
  occurredAt?: number;
  tier?: EventTier;           // 显式覆盖自动分级
}

type EventListener = (event: OpsEvent) => void;

export class EventIntakeBus {
  private accepted: OpsEvent[] = [];
  private suppressed = new Map<string, number>();
  private listeners: EventListener[] = [];
  private counter = 0;
  private readonly suppressionWindowMs: number;
  private readonly clock: Clock;
  private readonly timestamps = new Map<string, number>();  // fingerprint → last accepted at

  constructor(options?: { suppressionWindowMs?: number; clock?: Clock }) {
    this.suppressionWindowMs = options?.suppressionWindowMs ?? 5 * 60 * 1000;
    this.clock = options?.clock ?? (() => Date.now());
  }

  // ========== 接入 ==========

  /** 接入原始事件：标准化 → 分级 → 去重 → 通知订阅者 */
  intake(raw: RawEventInput): IntakeResult {
    const now = raw.occurredAt ?? this.clock();
    const coreLink = raw.coreLink ?? false;
    const impactRatio = raw.impactRatio ?? 0;

    // 低价值事件过滤（P3 提示类默认不进入编排，除非显式声明）
    const tier = raw.tier ?? gradeEvent(coreLink, impactRatio, raw.isOutage ?? false);

    const links = raw.links ?? [];
    const fingerprint = fingerprintOf(raw.type, raw.source, links);
    const lastAt = this.timestamps.get(fingerprint);

    // 去重抑制：窗口内同指纹事件合并计数，不重复受理
    if (lastAt !== undefined && now - lastAt < this.suppressionWindowMs) {
      this.suppressed.set(fingerprint, (this.suppressed.get(fingerprint) ?? 0) + 1);
      return { accepted: false, reason: "duplicate-suppressed", suppressedCount: this.suppressed.get(fingerprint) };
    }

    const event: OpsEvent = {
      id: `evt-${++this.counter}-${now}`,
      type: raw.type,
      source: raw.source,
      tier,
      summary: raw.summary,
      coreLink,
      impactRatio,
      evidence: raw.evidence ?? {},
      links,
      occurredAt: now,
      fingerprint,
    };

    this.accepted.push(event);
    this.timestamps.set(fingerprint, now);

    for (const listener of this.listeners) {
      listener(event);
    }

    return { accepted: true, event };
  }

  // ========== 订阅与查询 ==========

  /** 订阅新事件 */
  subscribe(listener: EventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /** 已受理事件列表 */
  listEvents(): OpsEvent[] {
    return [...this.accepted];
  }

  /** 某指纹累计抑制次数 */
  getSuppressedCount(fingerprint: string): number {
    return this.suppressed.get(fingerprint) ?? 0;
  }
}

// ============================================================
// 工厂与重置
// ============================================================

let _bus: EventIntakeBus | null = null;

export function getEventIntakeBus(): EventIntakeBus {
  if (!_bus) {
    _bus = new EventIntakeBus();
  }
  return _bus;
}

export function resetEventIntakeBus(): void {
  _bus = null;
}
