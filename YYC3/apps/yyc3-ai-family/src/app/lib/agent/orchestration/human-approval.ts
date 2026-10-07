/**
 * @file: human-approval.ts
 * @description: 人机协同分级 · L1/L2/L3 授权与强制人工接管（框架 §九 / §8.4）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[approval],[human-loop]
 *
 * @brief: 人机协同原则落地 — 高危人工兜底、分级授权、重复故障自动升级
 */

import type { ApprovalLevel, Clock, RiskLevel } from "./orchestration-types";

// ============================================================
// 分级决策（§9.1-9.3）
// ============================================================

/** 场景成熟度（决定自动执行门槛） */
export type ScenarioMaturity = "new" | "stable" | "mature";

/** 分级决策输入 */
export interface ApprovalInput {
  riskLevel: RiskLevel;
  coreLink: boolean;            // 命中核心交易链路（下单/支付/库存）
  maturity: ScenarioMaturity;
}

/** 分级决策输出 */
export interface ApprovalDecision {
  level: ApprovalLevel;
  requireHumanTakeover: boolean;
  reason: string;
}

/** 按风险/链路/成熟度决定人机分级（§9 + 核心链路默认 L2 起步） */
export function decideApprovalLevel(input: ApprovalInput): ApprovalDecision {
  // 高风险：必须人工升级决策（§4.3 / §8.4 精神）
  if (input.riskLevel === "high") {
    return { level: "L2-review", requireHumanTakeover: true, reason: "高风险决策强制人工接管" };
  }
  // 核心交易链路默认 L2 起步（§9.4）
  if (input.coreLink) {
    return { level: "L2-review", requireHumanTakeover: false, reason: "核心链路默认审核执行级" };
  }
  // 新场景 L1 纯建议（§9.1）
  if (input.maturity === "new") {
    return { level: "L1-suggest", requireHumanTakeover: false, reason: "新场景纯建议级上线" };
  }
  // 成熟低风险 L3 自动执行（§9.3）
  if (input.maturity === "mature" && input.riskLevel === "low") {
    return { level: "L3-auto", requireHumanTakeover: false, reason: "成熟场景低风险自动执行" };
  }
  return { level: "L2-review", requireHumanTakeover: false, reason: "常规场景审核执行级" };
}

// ============================================================
// 强制人工接管（§8.4 五类触发条件）
// ============================================================

/** 接管评估输入 */
export interface TakeoverInput {
  involvesFundsOrCoreData: boolean;   // 涉及资金/交易核心数据变更
  impactRatio: number;                // 预估影响范围
  consecutiveDecisionFailures: number;
  outOfPolicyBoundary: boolean;       // 超出预设策略规则边界
  securityRedlineTriggered: boolean;  // 任一 Agent 触发安全红线
}

/** 是否强制人工接管；命中多条件时返回全部原因 */
export function requireForcedTakeover(input: TakeoverInput): { required: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (input.involvesFundsOrCoreData) {reasons.push("涉及资金/交易核心数据变更");}
  if (input.impactRatio > 0.5) {reasons.push("预估影响范围 > 核心链路 50%");}
  if (input.consecutiveDecisionFailures >= 2) {reasons.push("连续两次自动决策验证失败");}
  if (input.outOfPolicyBoundary) {reasons.push("超出预设策略规则边界");}
  if (input.securityRedlineTriggered) {reasons.push("触发安全红线");}
  return { required: reasons.length > 0, reasons };
}

// ============================================================
// 自动升级规则（§9.4）
// ============================================================

/** 事件历史条目（用于重复检测） */
export interface EventHistoryEntry {
  eventId: string;
  type: string;
  closedAt: number;
  metExpectation: boolean;      // 处置后效果是否达预期
}

/** 24 小时内同类故障重复发生 → 自动升级一级 */
export function shouldEscalate(
  currentType: string,
  currentAt: number,
  history: EventHistoryEntry[],
): { escalate: boolean; reason?: string } {
  const windowMs = 24 * 60 * 60 * 1000;
  const sameTypeWithinDay = history.filter(
    (h) => h.type === currentType && currentAt - h.closedAt < windowMs,
  );
  if (sameTypeWithinDay.length > 0) {
    return { escalate: true, reason: "24 小时内同类故障重复发生" };
  }
  return { escalate: false };
}

/** 依据当前分级给出升级后分级（L3→L2→L1 逐级收紧） */
export function escalateLevel(current: ApprovalLevel): ApprovalLevel {
  if (current === "L3-auto") {return "L2-review";}
  return "L1-suggest";
}

// ============================================================
// 审批跟踪器（记录决策成效，供升级判定）
// ============================================================

export class ApprovalTracker {
  private readonly history: EventHistoryEntry[] = [];
  private readonly clock: Clock;

  constructor(options?: { clock?: Clock }) {
    this.clock = options?.clock ?? (() => Date.now());
  }

  /** 登记一次闭环结果 */
  recordClosure(eventId: string, type: string, metExpectation: boolean): void {
    this.history.push({ eventId, type, closedAt: this.clock(), metExpectation });
  }

  /** 效果未达预期的历史条目（供调用方触发升级） */
  listUnmet(): EventHistoryEntry[] {
    return this.history.filter((h) => !h.metExpectation);
  }

  listAll(): EventHistoryEntry[] {
    return [...this.history];
  }
}
