/**
 * @file: closed-loop-orchestrator.ts
 * @description: 六阶段闭环编排器 · 框架 §五 标准链路的生产实现
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[closed-loop]
 *
 * @brief: 事件接入→分解分派→模式执行→聚合决策→执行反馈→校验归档 全链路闭环
 */

import {
  decideApprovalLevel,
  escalateLevel,
  requireForcedTakeover,
  shouldEscalate,
  type EventHistoryEntry,
  type ScenarioMaturity,
} from "./human-approval";
import { matchScenario } from "./scenario-templates";
import { CircuitBreaker } from "./resilience";
import { UnifiedContext } from "./unified-context";
import { EventIntakeBus } from "./event-bus";
import { getRoleProfile } from "./role-registry";
import type {
  BreakerState,
  Clock,
  DecisionRecord,
  DispatchOutcome,
  LoopPhase,
  LoopReport,
  OpsEvent,
  OrchestrationMode,
  RiskLevel,
  ScenarioStep,
  ScenarioTemplate,
  TaskDispatcher,
} from "./orchestration-types";

// ============================================================
// 配置
// ============================================================

export interface ClosedLoopOptions {
  dispatcher: TaskDispatcher;            // 子任务派发器（生产接 AgentOrchestrator 适配器）
  maturity?: ScenarioMaturity;           // 场景成熟度（默认 new → L1 纯建议起步）
  eventHistory?: EventHistoryEntry[];    // 历史闭环（供 24h 重复升级判定）
  stepTimeoutMs?: number;                // 单步超时（默认 30s，§8.1）
  approvalToken?: string;                // 人工审批令牌（L2 审核通过后注入）
  clock?: Clock;
  templates?: ScenarioTemplate[];
  breaker?: CircuitBreaker;
}

const PHASE_ORDER: readonly LoopPhase[] = [
  "intake", "decompose", "dispatch", "decide", "execute-feedback", "verify-archive",
];

export { PHASE_ORDER };

// ============================================================
// 闭环编排器
// ============================================================

export class ClosedLoopOrchestrator {
  private readonly bus = new EventIntakeBus();
  private readonly clock: Clock;

  constructor(private readonly options: ClosedLoopOptions) {
    this.clock = options.clock ?? (() => Date.now());
  }

  /** 执行一次完整闭环（六阶段） */
  async run(raw: Parameters<EventIntakeBus["intake"]>[0]): Promise<LoopReport> {
    const startedAt = this.clock();
    const breaker = this.options.breaker ?? new CircuitBreaker();
    const templates = this.options.templates;

    const phases: LoopReport["phases"] = [];
    const dispatches: DispatchOutcome[] = [];
    const decisions: DecisionRecord[] = [];
    const note = (phase: LoopPhase, ok: boolean, text?: string) => {
      phases.push({ phase, at: this.clock(), ok, note: text });
    };

    // ---------- 阶段 1：事件触发与接入（§5.1） ----------
    const intake = this.bus.intake(raw);
    if (!intake.accepted || !intake.event) {
      note("intake", false, intake.reason);
      return this.report({
        eventId: "n/a", scenarioId: "n/a", mode: "hierarchical", phases, dispatches, decisions,
        riskLevel: "low", approvalLevel: "L1-suggest", pendingHumanApproval: false,
        breaker: breaker.getState(), outcome: "aborted", archived: false,
        startedAt, completedAt: this.clock(),
      }, intake.reason ?? "intake rejected");
    }
    const event = intake.event;
    const context = new UnifiedContext(event, { clock: this.clock });
    note("intake", true, `${event.tier} ${event.type}`);

    // ---------- 阶段 2：任务分解与角色分派（§5.2） ----------
    const template = matchScenario(event, templates);
    context.initTaskContext({ scenarioId: template.id, mode: template.mode, steps: template.steps.map((s) => s.stepId) });
    note("decompose", true, `${template.name} (${template.mode})`);

    // 步骤分相：分析步（阶段3）/ 执行步（阶段5）/ 收尾步（阶段6）
    const analysisSteps = template.steps.filter((s) => s.category !== "execution" && !this.transitivelyDependsOnExecution(s, template));
    const executionSteps = template.steps.filter((s) => s.category === "execution");
    const closingSteps = template.steps.filter((s) => !analysisSteps.includes(s) && !executionSteps.includes(s));

    const report = await this.runPhases({
      event, template, context, breaker, dispatches, decisions, phases, analysisSteps, executionSteps, closingSteps, startedAt,
    });
    return report;
  }

  // ---------- 阶段 3-6 ----------
  private async runPhases(args: {
    event: OpsEvent;
    template: ScenarioTemplate;
    context: UnifiedContext;
    breaker: CircuitBreaker;
    dispatches: DispatchOutcome[];
    decisions: DecisionRecord[];
    phases: LoopReport["phases"];
    analysisSteps: ScenarioStep[];
    executionSteps: ScenarioStep[];
    closingSteps: ScenarioStep[];
    startedAt: number;
  }): Promise<LoopReport> {
    const { event, template, context, breaker, dispatches, decisions, phases } = args;
    const { dispatcher } = this.options;
    const note = (phase: LoopPhase, ok: boolean, text?: string) => {
      phases.push({ phase, at: this.clock(), ok, note: text });
    };

    // 阶段 3：模式驱动执行（§5.3；chain 模式串行，其余并行批次）
    const concurrency = template.mode === "chain" ? 1 : Infinity;
    const analysisOutcomes = await this.runSteps(args.analysisSteps, args.analysisSteps, [], {
      dispatcher, context, breaker, dispatches, concurrency,
    });
    this.evaluateBreaker(breaker, dispatches);
    if (breaker.getState().level === "severe") {
      note("dispatch", false, "severe breaker tripped");
      return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "aborted", startedAt: args.startedAt, context });
    }
    note("dispatch", analysisOutcomes.every((o) => o.ok), `${analysisOutcomes.length} 步完成`);

    // 必要分析步失败（非 optional）→ 失败收敛
    const requiredFailed = analysisOutcomes.filter((o) => !o.ok && !this.findStep(template, o.stepId)?.optional);
    if (requiredFailed.length > 0) {
      note("decide", false, `必要子任务失败: ${requiredFailed.map((f) => f.stepId).join(",")}`);
      return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "failed", startedAt: args.startedAt, context });
    }

    // 阶段 4：结果聚合与综合决策（§5.4）
    const riskLevel = this.assessRisk(event, analysisOutcomes);
    const maturity = this.options.maturity ?? "new";
    let approval = decideApprovalLevel({ riskLevel, coreLink: event.coreLink, maturity });

    // §9.4 自动升级：24h 内同类故障重复 → 升一级
    if (shouldEscalate(event.type, this.clock(), this.options.eventHistory ?? []).escalate) {
      approval = { ...approval, level: escalateLevel(approval.level), reason: `${approval.reason}；24h 重复故障自动升级` };
    }

    // §8.4 强制人工接管
    const takeover = requireForcedTakeover({
      involvesFundsOrCoreData: event.evidence["involvesFunds"] === true,
      impactRatio: event.impactRatio,
      consecutiveDecisionFailures: Number(event.evidence["decisionFailures"] ?? 0),
      outOfPolicyBoundary: event.evidence["outOfPolicyBoundary"] === true,
      securityRedlineTriggered: event.evidence["securityRedline"] === true,
    });
    const decision: DecisionRecord = {
      id: `dec-${event.id}-${this.clock()}`,
      phase: "decide",
      conclusion: takeover.required
        ? "强制人工接管"
        : `${analysisOutcomes.filter((o) => o.ok).length}/${analysisOutcomes.length} 子任务结论聚合，风险 ${riskLevel}`,
      rationale: takeover.required ? takeover.reasons.join("；") : `模板 ${template.name}；${approval.reason}`,
      riskLevel,
      approvalLevel: approval.level,
      requireHumanTakeover: takeover.required,
      decidedBy: "meta-oracle",
      alternatives: template.steps.filter((s) => s.category === "execution").map((s) => s.description),
      at: this.clock(),
    };
    decisions.push(decision);
    context.recordDecision(decision);
    note("decide", true, `${approval.level}${takeover.required ? " + 强制接管" : ""}`);

    // 阶段 5：执行反馈（§5.5；执行步经分级门禁，仅 bolero 可执行）
    if (args.executionSteps.length > 0) {
      // §8.4 强制人工接管：无条件暂停自动执行，等待人工介入
      if (takeover.required) {
        note("execute-feedback", false, `强制人工接管：${takeover.reasons.join("；")}`);
        return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "pending-human", startedAt: args.startedAt, context, pendingHuman: true });
      }
      const pendingHuman = approval.level !== "L3-auto";
      if (pendingHuman && this.options.approvalToken === undefined) {
        note("execute-feedback", false, "等待人工审批（L1/L2）后执行");
        return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "pending-human", startedAt: args.startedAt, context, pendingHuman: true });
      }
      if (breaker.getState().executionLocked) {
        note("execute-feedback", false, "执行权限已锁定（重度熔断）");
        return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "aborted", startedAt: args.startedAt, context, pendingHuman: true });
      }
      const execOutcomes = await this.runSteps(
        args.executionSteps,
        [...args.analysisSteps, ...args.executionSteps],
        args.analysisSteps.map((s) => s.stepId),   // 跨阶段依赖：分析步视为已完成
        {
          dispatcher, context, breaker, dispatches, concurrency: 1,
        },
      );
      this.evaluateBreaker(breaker, dispatches);
      const execOk = execOutcomes.every((o) => o.ok);
      note("execute-feedback", execOk);
      if (!execOk) {
        return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "failed", startedAt: args.startedAt, context });
      }
    } else {
      note("execute-feedback", true, "无执行类步骤");
    }

    // 阶段 6：效果校验与闭环归档（§5.6）
    const closingOutcomes = await this.runSteps(
      args.closingSteps,
      template.steps,
      [...args.analysisSteps, ...args.executionSteps].map((s) => s.stepId),
      {
        dispatcher, context, breaker, dispatches, concurrency,
      },
    );
    const closingOk = closingOutcomes.filter((o) => !this.findStep(template, o.stepId)?.optional).every((o) => o.ok);
    if (closingOk) {
      context.setResultData({ outcome: "closed", successCriteria: template.successCriteria, closedAt: this.clock() });
      context.archive();
      breaker.reset();
      note("verify-archive", true, template.successCriteria);
      return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "closed", startedAt: args.startedAt, context, archived: true });
    }
    note("verify-archive", false, "收尾步骤未达验收标准");
    return this.buildReport({ event, template, phases, dispatches, decisions, breaker, outcome: "failed", startedAt: args.startedAt, context });
  }

  // ============================================================
  // 步骤调度（拓扑批次 + 超时 + 重试 + 熔断跳过）
  // ============================================================

  private async runSteps(
    steps: ScenarioStep[],
    completedUniverse: ScenarioStep[],
    preSatisfied: string[],
    env: {
      dispatcher: TaskDispatcher;
      context: UnifiedContext;
      breaker: CircuitBreaker;
      dispatches: DispatchOutcome[];
      concurrency: number;
    },
  ): Promise<DispatchOutcome[]> {
    const done = new Set<string>(preSatisfied);   // 前序阶段已完成的步骤直接视为满足
    const outcomes: DispatchOutcome[] = [];
    const pending = [...steps];

    while (pending.length > 0) {
      // 就绪批次：依赖全部满足
      const ready = pending.filter((s) => s.dependsOn.every((d) => done.has(d) || !completedUniverse.some((u) => u.stepId === d)));
      if (ready.length === 0) {
        for (const s of pending) {
          outcomes.push(this.outcome(s, false, `deadlock: unsatisfied deps ${s.dependsOn.join(",")}`));
        }
        break;
      }
      const batch = ready.slice(0, env.concurrency === Infinity ? ready.length : Math.min(ready.length, env.concurrency));
      const results = await Promise.all(batch.map((step) => this.runStep(step, env)));
      for (let i = 0; i < batch.length; i++) {
        done.add(batch[i].stepId);
        outcomes.push(results[i]);
        env.dispatches.push(results[i]);
      }
      for (const s of batch) {pending.splice(pending.indexOf(s), 1);}
      // 失败收敛（§5.3→§5.4 门禁）：必要（非 optional）步骤失败后不再调度后续步骤
      const hardFail = batch.some((s, i) => !results[i].ok && !s.optional);
      if (hardFail) {
        for (const s of pending) {
          const skipped = this.outcome(s, false, "skipped: upstream failure");
          outcomes.push(skipped);
          env.dispatches.push(skipped);
        }
        break;
      }
    }
    return outcomes;
  }

  private async runStep(step: ScenarioStep, env: {
    dispatcher: TaskDispatcher; context: UnifiedContext; breaker: CircuitBreaker; dispatches: DispatchOutcome[];
  }): Promise<DispatchOutcome> {
    const startedAt = this.clock();

    // 熔断暂停的角色直接跳过（§8.3 轻度）
    if (env.breaker.getState().pausedAgents.includes(step.assignee)) {
      return this.outcome(step, false, "paused-by-breaker", startedAt);
    }
    // 权限校验：分类白名单（§7.1）+ 执行步仅 bolero（§7.2 L2）
    const profile = getRoleProfile(step.assignee);
    if (!profile || !profile.toolCategories.includes(step.category)) {
      return this.outcome(step, false, `unauthorized: ${step.assignee} 不能执行 ${step.category}`, startedAt);
    }
    if (step.category === "execution" && step.assignee !== "bolero") {
      return this.outcome(step, false, "execution 仅 bolero 可执行", startedAt);
    }

    const timeoutMs = this.options.stepTimeoutMs ?? 30_000;
    const retryPolicy = step.category === "execution" ? { retries: 1, onlyReadonly: false } : { retries: 2, onlyReadonly: true };

    try {
      const result = await this.withStepTimeout(
        this.withStepRetry(
          () => env.dispatcher.dispatch(step.assignee, step.description, { eventId: env.context.eventId, stepId: step.stepId }),
          retryPolicy,
        ),
        timeoutMs,
      );
      if (result.ok) {
        env.context.appendRoleOutput(step.assignee, { stepId: step.stepId, result: result.result });
        return this.outcome(step, true, undefined, startedAt);
      }
      env.context.appendRoleOutput(step.assignee, { stepId: step.stepId, error: result.error });
      return this.outcome(step, false, result.error, startedAt);
    } catch (err: unknown) {
      const message = (err as Error).message;
      env.context.appendRoleOutput(step.assignee, { stepId: step.stepId, error: message });
      return this.outcome(step, false, message, startedAt);
    }
  }

  private withStepTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
      p,
      new Promise<never>((_, reject) => {
        setTimeout(() => {reject(new Error(`step timeout after ${ms}ms`));}, ms);
      }),
    ]);
  }

  private async withStepRetry<T>(fn: () => Promise<T>, policy: { retries: number }): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= policy.retries; attempt++) {
      try {
        return await fn();
      } catch (err: unknown) {
        lastError = err;
      }
    }
    throw lastError;
  }

  private outcome(step: ScenarioStep, ok: boolean, error?: string, startedAt?: number): DispatchOutcome {
    return {
      stepId: step.stepId,
      assignee: step.assignee,
      ok,
      error,
      durationMs: startedAt === undefined ? 0 : this.clock() - startedAt,
    };
  }

  // ============================================================
  // 决策辅助
  // ============================================================

  /** 风险评估：P0/高影响 → high；P1 → medium；其余 low（§4.3 风险权重简化版） */
  private assessRisk(event: OpsEvent, outcomes: DispatchOutcome[]): RiskLevel {
    if (event.tier === "P0" || event.impactRatio > 0.5) {return "high";}
    if (event.tier === "P1" || event.impactRatio > 0.1) {return "medium";}
    if (outcomes.some((o) => !o.ok)) {return "medium";}
    return "low";
  }

  /** 熔断信号评估（§8.3） */
  private evaluateBreaker(breaker: CircuitBreaker, dispatches: DispatchOutcome[]): void {
    const failures = new Map<string, number>();
    for (const d of dispatches) {
      failures.set(d.assignee, d.ok ? 0 : (failures.get(d.assignee) ?? 0) + 1);
    }
    const total = dispatches.length || 1;
    breaker.evaluate({
      agentConsecutiveFailures: Object.fromEntries(failures),
      timeoutRatio: dispatches.filter((d) => d.error?.includes("timeout")).length / total,
      failureRatio: dispatches.filter((d) => !d.ok).length / total,
      highRiskOpFailed: dispatches.some((d) => !d.ok && d.error?.includes("high-risk")),
      dataInconsistencyRisk: false,
    });
  }

  private findStep(template: ScenarioTemplate, stepId: string): ScenarioStep | undefined {
    return template.steps.find((s) => s.stepId === stepId);
  }

  /** 某步是否（传递性）依赖执行步 → 归入收尾阶段 */
  private transitivelyDependsOnExecution(step: ScenarioStep, template: ScenarioTemplate): boolean {
    const seen = new Set<string>();
    const walk = (s: ScenarioStep): boolean => {
      if (seen.has(s.stepId)) {return false;}
      seen.add(s.stepId);
      return s.dependsOn.some((dep) => {
        const target = template.steps.find((t) => t.stepId === dep);
        if (!target) {return false;}
        return target.category === "execution" || walk(target);
      });
    };
    return walk(step);
  }

  // ============================================================
  // 报告
  // ============================================================

  private buildReport(args: {
    event: OpsEvent; template: ScenarioTemplate; phases: LoopReport["phases"];
    dispatches: DispatchOutcome[]; decisions: DecisionRecord[]; breaker: CircuitBreaker;
    outcome: LoopReport["outcome"]; startedAt: number; context?: UnifiedContext;
    pendingHuman?: boolean; archived?: boolean;
  }): LoopReport {
    const lastDecision = args.decisions[args.decisions.length - 1];
    return {
      eventId: args.event.id,
      scenarioId: args.template.id,
      mode: args.template.mode,
      phases: args.phases,
      dispatches: args.dispatches,
      decisions: args.decisions,
      riskLevel: lastDecision?.riskLevel ?? "low",
      approvalLevel: lastDecision?.approvalLevel ?? "L1-suggest",
      pendingHumanApproval: args.pendingHuman ?? false,
      breaker: args.breaker.getState(),
      outcome: args.outcome,
      archived: args.archived ?? false,
      startedAt: args.startedAt,
      completedAt: this.clock(),
    };
  }

  private report(base: LoopReport, _reason: string): LoopReport {
    return base;
  }
}

// ============================================================
// 生产适配器：AgentOrchestrator → TaskDispatcher
// ============================================================

/** 将既有 AgentOrchestrator 适配为闭环派发器 */
export function createOrchestratorDispatcher(options: {
  submit: (description: string, assignee?: string) => Promise<{ status: string; error?: string; result?: unknown }>;
}): TaskDispatcher {
  return {
    async dispatch(assignee, description, args) {
      const task = await options.submit(`${description} [${JSON.stringify(args.stepId ?? "")}]`, assignee);
      if (task.status === "completed") {
        return { ok: true, result: task.result };
      }
      return { ok: false, error: task.error ?? `task ${task.status}` };
    },
  };
}

// ============================================================
// 工厂与重置
// ============================================================

let _closedLoop: ClosedLoopOrchestrator | null = null;

export function getClosedLoopOrchestrator(options: ClosedLoopOptions): ClosedLoopOrchestrator {
  if (!_closedLoop) {
    _closedLoop = new ClosedLoopOrchestrator(options);
  }
  return _closedLoop;
}

export function resetClosedLoopOrchestrator(): void {
  _closedLoop = null;
}
