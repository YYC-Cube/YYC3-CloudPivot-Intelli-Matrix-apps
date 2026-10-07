/**
 * @file: orchestration-unified-context.test.ts
 * @description: 统一上下文测试 · 七段结构、版本控制、按需授权、归档（框架 §6）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[context]
 */

import { describe, expect, it } from "vitest";
import { UnifiedContext } from "../../lib/agent/orchestration/unified-context";
import { EventIntakeBus } from "../../lib/agent/orchestration/event-bus";
import type { DecisionRecord } from "../../lib/agent/orchestration/orchestration-types";

function createContext() {
  const bus = new EventIntakeBus();
  const intake = bus.intake({
    type: "payment_error_rate_surge",
    source: "monitor-alert",
    summary: "支付错误率突增",
    coreLink: true,
    impactRatio: 0.15,
    links: ["payment"],
  });
  if (!intake.accepted || !intake.event) {
    throw new Error("test fixture: intake failed");
  }
  return new UnifiedContext(intake.event);
}

describe("UnifiedContext", () => {
  it("初始化含事件基础信息", () => {
    const ctx = createContext();
    const view = ctx.read("meta-oracle");
    expect(view.event_info).toMatchObject({ type: "payment_error_rate_surge", tier: "P1" });
    expect(ctx.version).toBe(0);
  });

  it("角色输出只追加且版本递增，历史留痕", () => {
    const ctx = createContext();
    ctx.appendRoleOutput("thinker", { rootCause: "连接池耗尽" });
    ctx.appendRoleOutput("thinker", { confidence: 0.92 });
    expect(ctx.version).toBe(2);
    expect(ctx.getVersionHistory()).toHaveLength(2);
    expect(ctx.getVersionHistory()[0].mutatedBy).toBe("thinker");

    const view = ctx.read("thinker", ["role_contexts"]);
    const bucket = (view.role_contexts as Record<string, unknown[]>).thinker;
    expect(bucket).toHaveLength(2);
  });

  it("按需授权：普通角色不可见他人角色上下文与决策轨迹", () => {
    const ctx = createContext();
    ctx.appendRoleOutput("thinker", { secret: "thinker-only" });
    ctx.recordDecision(makeDecision("dec-1"));

    const thinkerView = ctx.read("thinker");
    expect(thinkerView.decision_trace).toBeUndefined();
    expect(thinkerView.tool_calls).toBeUndefined();

    const roleContexts = thinkerView.role_contexts as Record<string, unknown>;
    expect(roleContexts.thinker).toBeDefined();
    expect(roleContexts.sentinel).toBeUndefined();  // 他人片段不可见

    const oracleView = ctx.read("meta-oracle");
    expect((oracleView.decision_trace as unknown[]).length).toBe(1);  // L3 全量可见
    expect((oracleView.role_contexts as Record<string, unknown>).thinker).toBeDefined();
  });

  it("工具调用与决策轨迹分别留痕", () => {
    const ctx = createContext();
    ctx.recordToolCall({
      id: "tc-1", caller: "bolero", toolName: "scale_execute", args: {},
      authorized: true, startedAt: 1,
    });
    ctx.recordDecision(makeDecision("dec-2"));
    const view = ctx.read("meta-oracle");
    expect((view.tool_calls as unknown[]).length).toBe(1);
    expect((view.decision_trace as unknown[]).length).toBe(1);
  });

  it("归档后冻结写入，可读全量快照", () => {
    const ctx = createContext();
    ctx.setResultData({ outcome: "closed" });
    const snapshot = ctx.archive();
    expect(ctx.archived).toBe(true);
    expect(snapshot.result_data).toMatchObject({ outcome: "closed" });
    expect(() => {ctx.appendRoleOutput("creative", { report: "x" });}).toThrow(/archived/);
  });
});

function makeDecision(id: string): DecisionRecord {
  return {
    id,
    phase: "decide",
    conclusion: "扩容连接池 + 限流 20%",
    rationale: "thinker 根因 + master 方案",
    riskLevel: "medium",
    approvalLevel: "L2-review",
    requireHumanTakeover: false,
    decidedBy: "meta-oracle",
    alternatives: [],
    at: 1,
  };
}
