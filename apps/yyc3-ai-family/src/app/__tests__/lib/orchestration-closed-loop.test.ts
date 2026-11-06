/**
 * @file: orchestration-closed-loop.test.ts
 * @description: 六阶段闭环编排器端到端测试 · 支付故障场景全链路（框架 §五）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[closed-loop],[e2e]
 */

import { describe, expect, it } from "vitest";
import { ClosedLoopOrchestrator } from "../../lib/agent/orchestration/closed-loop-orchestrator";
import type { TaskDispatcher } from "../../lib/agent/orchestration/orchestration-types";

// ============================================================
// 测试桩：记录派发并可注入失败
// ============================================================

interface DispatcherStubOptions {
  failAssignees?: string[];        // 指定角色全部失败
  failOnceSteps?: string[];        // 指定步骤首次失败（验证重试）
  hangSteps?: string[];            // 挂起步骤（验证超时）
}

function createDispatcherStub(options: DispatcherStubOptions = {}) {
  const calls: Array<{ assignee: string; description: string }> = [];
  const attempted = new Map<string, number>();
  const stub: TaskDispatcher = {
    async dispatch(assignee, description, args) {
      calls.push({ assignee, description });
      const stepId = String(args.stepId ?? "");
      if (options.hangSteps?.includes(stepId)) {
        return await new Promise(() => { /* never settles → 触发超时 */ });
      }
      if (options.failAssignees?.includes(assignee)) {
        return { ok: false, error: `${assignee} failed` };
      }
      if (options.failOnceSteps?.includes(stepId)) {
        const count = (attempted.get(stepId) ?? 0) + 1;
        attempted.set(stepId, count);
        if (count === 1) {return { ok: false, error: `${stepId} first attempt failed` };}
      }
      return { ok: true, result: { stepId, by: assignee } };
    },
  };
  return { stub, calls };
}

function paymentEvent(overrides: Record<string, unknown> = {}) {
  return {
    type: "payment_error_rate_surge",
    source: "monitor-alert" as const,
    summary: "支付接口错误率突增至 0.8%",
    coreLink: true,
    impactRatio: 0.15,
    evidence: {},
    links: ["payment"],
    ...overrides,
  };
}

describe("ClosedLoopOrchestrator 六阶段闭环（§五）", () => {
  it("场景一全链路：P1 支付故障 → 分析并行 → 决策 → 人工令牌执行 → 闭环归档", async () => {
    const { stub, calls } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "stable",               // 核心链路 → L2-review
      approvalToken: "approved-by-human",
      stepTimeoutMs: 500,
    });

    const report = await orchestrator.run(paymentEvent());

    // 六阶段顺序完整
    expect(report.phases.map((p) => p.phase)).toEqual([
      "intake", "decompose", "dispatch", "decide", "execute-feedback", "verify-archive",
    ]);
    expect(report.scenarioId).toBe("core-api-fault");
    expect(report.mode).toBe("hierarchical");
    expect(report.riskLevel).toBe("medium");
    expect(report.approvalLevel).toBe("L2-review");
    expect(report.pendingHumanApproval).toBe(false);
    expect(report.outcome).toBe("closed");
    expect(report.archived).toBe(true);

    // 执行步仅 bolero，且发生在分析步之后
    const executed = report.dispatches.filter((d) => d.stepId === "execute-fix");
    expect(executed).toHaveLength(1);
    expect(executed[0].assignee).toBe("bolero");
    const order = calls.map((c) => c.assignee);
    const boleroIndex = order.indexOf("bolero");
    expect(order.indexOf("thinker")).toBeLessThan(boleroIndex);
    expect(order.indexOf("prophet")).toBeLessThan(boleroIndex);

    // 决策轨迹留痕
    expect(report.decisions).toHaveLength(1);
    expect(report.decisions[0].decidedBy).toBe("meta-oracle");
    expect(report.breaker.level).toBe("none");
  });

  it("L2 未获批（无令牌）→ 暂停等待人工，不执行任何变更", async () => {
    const { stub, calls } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "stable",
      stepTimeoutMs: 500,
    });

    const report = await orchestrator.run(paymentEvent());

    expect(report.outcome).toBe("pending-human");
    expect(report.pendingHumanApproval).toBe(true);
    expect(report.archived).toBe(false);
    expect(calls.filter((c) => c.assignee === "bolero")).toHaveLength(0);  // 未执行
    expect(report.phases.find((p) => p.phase === "execute-feedback")?.ok).toBe(false);
  });

  it("强制人工接管（涉及资金）→ 即使有令牌也暂停", async () => {
    const { stub, calls } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      approvalToken: "tok",
      stepTimeoutMs: 500,
    });
    const report = await orchestrator.run(paymentEvent({ evidence: { involvesFunds: true } }));
    expect(report.outcome).toBe("pending-human");
    expect(report.decisions[0].requireHumanTakeover).toBe(true);
    expect(calls.filter((c) => c.assignee === "bolero")).toHaveLength(0);
  });

  it("成熟低风险非核心链路 → L3 自动执行闭环（对账场景无执行步）", async () => {
    const { stub } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "mature",
      stepTimeoutMs: 500,
    });
    const report = await orchestrator.run({
      type: "daily_reconciliation",
      source: "schedule",
      summary: "每日库存对账巡检",
      links: ["inventory"],
    });
    expect(report.scenarioId).toBe("inventory-reconciliation");
    expect(report.mode).toBe("chain");
    expect(report.outcome).toBe("closed");
    expect(report.archived).toBe(true);
  });

  it("必要分析角色失败 → 流程失败收敛，不进入执行", async () => {
    const { stub, calls } = createDispatcherStub({ failAssignees: ["thinker"] });
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "stable",
      approvalToken: "tok",
      stepTimeoutMs: 500,
    });
    const report = await orchestrator.run(paymentEvent());
    expect(report.outcome).toBe("failed");
    expect(calls.filter((c) => c.assignee === "bolero")).toHaveLength(0);
  });

  it("同指纹重复事件 → 第二次直接中止（去重抑制）", async () => {
    const { stub } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub, maturity: "mature", approvalToken: "tok", stepTimeoutMs: 500,
    });
    const first = await orchestrator.run(paymentEvent());
    expect(first.outcome).toBe("closed");

    const dup = await orchestrator.run(paymentEvent());
    expect(dup.outcome).toBe("aborted");
    expect(dup.phases[0].note).toBe("duplicate-suppressed");
    expect(dup.dispatches).toHaveLength(0);
  });

  it("步骤超时 → 失败并进入熔断评估", async () => {
    const { stub } = createDispatcherStub({ hangSteps: ["rca-analyze"] });
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "stable",
      stepTimeoutMs: 30,
    });
    const report = await orchestrator.run(paymentEvent());
    expect(report.outcome).toBe("failed");
    const rca = report.dispatches.find((d) => d.stepId === "rca-analyze");
    expect(rca?.ok).toBe(false);
    expect(rca?.error).toContain("timeout");
  }, 15000);

  it("24h 内同类重复故障 → 审批自动升级收紧", async () => {
    const { stub } = createDispatcherStub();
    const now = Date.now();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "mature",        // 非核心链路低风险本应 L3
      stepTimeoutMs: 500,
      eventHistory: [
        { eventId: "evt-prev", type: "daily_reconciliation", closedAt: now - 3600_000, metExpectation: false },
      ],
    });
    const report = await orchestrator.run({
      type: "daily_reconciliation", source: "schedule", summary: "每日库存对账巡检", links: ["inventory"],
    });
    expect(report.approvalLevel).toBe("L2-review");   // L3-auto → 升级为 L2
    expect(report.decisions[0].rationale).toContain("自动升级");
  });

  it("链式模式串行：对账场景 thinker 数据拉取先于差异分析", async () => {
    const { stub, calls } = createDispatcherStub();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub, maturity: "mature", stepTimeoutMs: 500,
    });
    await orchestrator.run({
      type: "daily_reconciliation", source: "schedule", summary: "库存对账", links: ["inventory"],
    });
    const thinkerSteps = calls.filter((c) => c.assignee === "thinker").map((c) => c.description);
    expect(thinkerSteps.length).toBeGreaterThanOrEqual(2);
    expect(thinkerSteps[0]).toContain("拉取");
  });
});
