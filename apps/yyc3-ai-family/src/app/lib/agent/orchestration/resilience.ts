/**
 * @file: resilience.ts
 * @description: 韧性防护 · 超时、重试、循环检测、分级熔断（框架 §八）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[resilience],[breaker]
 *
 * @brief: 可熔断原则落地 — 单步超时重试、循环调用中断、轻中重三级熔断与人工通知
 */

import type { BreakerState, Clock } from "./orchestration-types";

// ============================================================
// 超时与重试（§8.1）
// ============================================================

/** 超时错误标记 */
export class TimeoutError extends Error {
  constructor(public readonly ms: number) {
    super(`timeout after ${ms}ms`);
    this.name = "TimeoutError";
  }
}

/** 带超时执行 */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => {reject(new TimeoutError(ms));}, ms);
    }),
  ]);
}

/** 重试策略 */
export interface RetryPolicy {
  retries: number;              // 失败后最大重试次数
  onlyReadonly?: boolean;       // true = 仅只读任务自动重试（执行类只允许 1 次，见 §8.1）
}

/** 带重试执行：逐次重试，最后一次失败抛出 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  policy: RetryPolicy,
): Promise<T> {
  let lastError: unknown;
  let attempts = 1 + Math.max(0, policy.retries);
  // 执行类任务仅重试 1 次（§8.1）
  if (policy.onlyReadonly === false) {
    attempts = Math.min(attempts, 2);
  }
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
    }
  }
  throw lastError;
}

// ============================================================
// 循环调用检测（§8.2：同上下文相同工具 > 3 次自动中断）
// ============================================================

export class LoopDetector {
  private readonly calls = new Map<string, number>();  // key → count
  private readonly threshold: number;

  constructor(threshold = 3) {
    this.threshold = threshold;
  }

  /** 记录一次调用；超过阈值返回 true（应中断） */
  record(contextId: string, toolName: string): boolean {
    const key = `${contextId}::${toolName}`;
    const next = (this.calls.get(key) ?? 0) + 1;
    this.calls.set(key, next);
    return next > this.threshold;
  }

  /** 某键当前计数 */
  count(contextId: string, toolName: string): number {
    return this.calls.get(`${contextId}::${toolName}`) ?? 0;
  }

  reset(): void {
    this.calls.clear();
  }
}

// ============================================================
// 分级熔断（§8.3）
// ============================================================

type HumanNotifier = (state: BreakerState) => void;

/** 熔断评估输入 */
export interface BreakerSignals {
  agentConsecutiveFailures: Record<string, number>;
  timeoutRatio: number;          // 超时任务占比
  failureRatio: number;          // 失败任务占比
  highRiskOpFailed: boolean;
  dataInconsistencyRisk: boolean;
}

const IDLE_BREAKER: BreakerState = {
  level: "none",
  reason: "",
  pausedAgents: [],
  humanNotified: false,
  allDecisionsToHuman: false,
  executionLocked: false,
  triggeredAt: 0,
};

export class CircuitBreaker {
  private state: BreakerState = { ...IDLE_BREAKER };
  private readonly clock: Clock;
  private notifier: HumanNotifier | null = null;

  constructor(options?: { clock?: Clock }) {
    this.clock = options?.clock ?? (() => Date.now());
  }

  /** 注册人工通知回调（熔断触发必通知，§8.3） */
  onHumanNotify(notifier: HumanNotifier): void {
    this.notifier = notifier;
  }

  getState(): BreakerState {
    return { ...this.state };
  }

  /** 按信号评估并升级熔断等级（只升不降，闭环后 reset） */
  evaluate(signals: BreakerSignals): BreakerState {
    const lightAgents = Object.entries(signals.agentConsecutiveFailures)
      .filter(([, fails]) => fails >= 2)
      .map(([agentId]) => agentId);

    let next: BreakerState | null = null;

    if (signals.highRiskOpFailed || signals.dataInconsistencyRisk) {
      next = {
        level: "severe",
        reason: signals.highRiskOpFailed ? "高危操作失败" : "数据一致性风险",
        pausedAgents: [...this.state.pausedAgents, ...lightAgents],
        humanNotified: true,
        allDecisionsToHuman: true,
        executionLocked: true,
        triggeredAt: this.clock(),
      };
    } else if (signals.timeoutRatio >= 0.5 || signals.failureRatio > 0.3) {
      next = {
        level: "medium",
        reason: signals.timeoutRatio >= 0.5 ? `流程超时占比 ${signals.timeoutRatio}` : `失败任务占比 ${signals.failureRatio}`,
        pausedAgents: [...this.state.pausedAgents, ...lightAgents],
        humanNotified: true,
        allDecisionsToHuman: true,
        executionLocked: false,
        triggeredAt: this.clock(),
      };
    } else if (lightAgents.length > 0) {
      next = {
        level: "light",
        reason: `角色连续失败: ${lightAgents.join(",")}`,
        pausedAgents: lightAgents,
        humanNotified: false,
        allDecisionsToHuman: false,
        executionLocked: false,
        triggeredAt: this.clock(),
      };
    }

    if (next && this.rank(next.level) > this.rank(this.state.level)) {
      this.state = next;
      if (this.state.humanNotified && this.notifier) {
        this.notifier(this.getState());
      }
    }
    return this.getState();
  }

  /** 手动触发重度熔断（如安全红线） */
  tripSevere(reason: string): BreakerState {
    this.state = {
      level: "severe",
      reason,
      pausedAgents: [...this.state.pausedAgents],
      humanNotified: true,
      allDecisionsToHuman: true,
      executionLocked: true,
      triggeredAt: this.clock(),
    };
    if (this.notifier) {this.notifier(this.getState());}
    return this.getState();
  }

  /** 闭环后复位 */
  reset(): void {
    this.state = { ...IDLE_BREAKER };
  }

  private rank(level: BreakerState["level"]): number {
    return { none: 0, light: 1, medium: 2, severe: 3 }[level];
  }
}

// ============================================================
// 工厂与重置
// ============================================================

let _breaker: CircuitBreaker | null = null;

export function getCircuitBreaker(): CircuitBreaker {
  if (!_breaker) {
    _breaker = new CircuitBreaker();
  }
  return _breaker;
}

export function resetCircuitBreaker(): void {
  _breaker = null;
}
