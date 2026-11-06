/**
 * @file: agent-runner.ts
 * @description: YYC³ IDE · E2 Agent 闭环运行器 —— 编排者规划 → 编码者多文件编辑 → 终端执行 → 自愈 → 评审者核验
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [runner]
 * @trace_id: YYC3-dev-agent-20261007-006
 *
 * @brief: SWE-Agent 四要素闭环编排。内核与 UI/存储解耦（FilesystemPort/LlmPort/TerminalExecutor 注入）。
 */

import { PlanService } from "./plan-service.ts";
import { MultiFileEditor } from "./multi-file-editor.ts";
import { SelfHealEngine, markerRemovalHealer, needsHeal } from "./self-heal.ts";
import type {
  AgentPlan,
  AgentRunReport,
  AgentRole,
  FilesystemPort,
  LlmPort,
  PlanStep,
  StepRunRecord,
  TerminalExecutor,
} from "./types.ts";

/** MCP 注册表最小接口（避免内核硬依赖 MCP 模块，E4 CLI 亦可注入桩） */
export interface McpInvoker {
  has(server: string): boolean;
  call(namespacedId: string, args: Record<string, unknown>): Promise<{ ok: boolean; content: string }>;
}

export interface RunnerEvent {
  phase: "planning" | "step-start" | "step-end" | "healing" | "review" | "completed";
  stepId?: string;
  detail: string;
}

export interface RunnerOptions {
  fs: FilesystemPort;
  llm: LlmPort;
  executor: TerminalExecutor;
  rules?: string;
  /** MCP 工具层（E3）：提供时 tool 步骤可执行 */
  mcp?: McpInvoker;
  /** 进度回调（UI 订阅位） */
  onEvent?: (e: RunnerEvent) => void;
  /** 危险步骤（risk=high）确认闸：返回 false 则跳过该步 */
  confirmHighRisk?: (step: PlanStep) => Promise<boolean> | boolean;
}

export class AgentRunner {
  private planner: PlanService;
  private editor: MultiFileEditor;
  private healer: SelfHealEngine;

  private opts: RunnerOptions;
  constructor(opts: RunnerOptions) {
    this.opts = opts;
  
    this.planner = new PlanService(opts.llm);
    this.editor = new MultiFileEditor(opts.fs);
    this.healer = new SelfHealEngine(opts.llm, markerRemovalHealer);
  }

  private async emit(phase: RunnerEvent["phase"], detail: string, stepId?: string): Promise<void> {
    this.opts.onEvent?.({ phase, detail, stepId });
  }

  async run(task: string): Promise<AgentRunReport> {
    const startedAt = new Date().toISOString();
    const records: StepRunRecord[] = [];
    let totalAttempts = 0;
    let allEdits: Awaited<ReturnType<MultiFileEditor["applyPatches"]>> = [];

    // ── 规划（编排者）──
    await this.emit("planning", `编排者规划任务：${task}`);
    const files = await this.opts.fs.listFiles();
    const plan: AgentPlan = await this.planner.plan({ task, files, rules: this.opts.rules });

    // ── 执行 ──
    await this.emit("step-start", `计划共 ${plan.steps.length} 步（来源：${plan.source}）`);
    let runFailed = false;

    for (const step of plan.steps) {
      if (runFailed) {
        records.push({ step, role: roleOf(step), status: "skipped", attempts: 0, output: "前序失败，跳过" });
        continue;
      }

      // 危险步骤确认闸
      if (step.risk === "high" && this.opts.confirmHighRisk) {
        const allowed = await this.opts.confirmHighRisk(step);
        if (!allowed) {
          records.push({ step, role: roleOf(step), status: "skipped", attempts: 0, output: "高危步骤被拒绝，跳过" });
          continue;
        }
      }

      const role = roleOf(step);
      await this.emit("step-start", `${roleName(role)} 执行：${step.detail}`, step.id);

      if (step.action === "edit") {
        const record = await this.runEditStep(step, role);
        records.push(record);
        totalAttempts += record.attempts;
        if (record.diffs) { allEdits = [...allEdits, ...record.diffs]; }
        if (record.status === "failed") { runFailed = true; }
        await this.emit("step-end", `编辑完成（+${record.diffs?.reduce((s, d) => s + d.added, 0) ?? 0} 行）`, step.id);
        continue;
      }

      if (step.action === "terminal") {
        const record = await this.runTerminalStep(step, role);
        records.push(record);
        totalAttempts += record.attempts;
        if (record.status === "failed") { runFailed = true; }
        await this.emit("step-end", record.output.split("\n")[0], step.id);
        continue;
      }

      if (step.action === "tool") {
        const record = await this.runToolStep(step);
        records.push(record);
        totalAttempts += record.attempts;
        if (record.status === "failed") { runFailed = true; }
        await this.emit("step-end", record.output.split("\n")[0], step.id);
        continue;
      }

      // verify（评审者）
      const record = this.runVerifyStep(step, records);
      records.push(record);
      await this.emit("step-end", record.output, step.id);
    }
    // ── 评审 ──
    await this.emit("review", "评审者核验全链路");
    const success = !runFailed && records.some((r) => r.status === "success" || r.status === "healed");
    const review = this.composeReview(plan, records, allEdits.length);

    const report: AgentRunReport = {
      taskId: plan.taskId,
      task,
      success,
      phase: success ? "completed" : "failed",
      steps: records,
      totalAttempts,
      review,
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    await this.emit("completed", success ? "闭环完成" : "闭环失败（详见评审意见）");
    return report;
  }

  /** 编辑步骤：无补丁时由编码者生成脚手架补丁；应用失败进自愈 */
  private async runEditStep(step: PlanStep, role: AgentRole): Promise<StepRunRecord> {
    let attempts = 0;
    let patches = step.patches ?? [];
    const trace: string[] = [];

    while (attempts < 3) {
      attempts++;
      if (patches.length === 0) {
        patches = [await this.editor.scaffoldPatch(step.target, step.detail)];
      }
      try {
        const diffs = await this.editor.applyPatches(patches);
        return { step, role, status: "success", attempts, output: `应用 ${patches.length} 个补丁`, diffs, healTrace: trace };
      } catch (err) {
        const failure = err instanceof Error ? err.message : String(err);
        trace.push(`尝试 ${attempts} 失败：${failure}`);
        await this.emit("healing", `编辑失败进入自愈（第 ${attempts} 次）：${failure}`, step.id);
        const outcome = await this.healer.heal(
          { step, failure, files: await this.snapshotFiles([step.target]) },
          attempts,
        );
        trace.push(...outcome.trace);
        if (!outcome.healed) {
          return { step, role, status: "failed", attempts, output: failure, healTrace: trace, ...(outcome.escalation ? {} : {}) };
        }
        patches = outcome.patches;
      }
    }
    return { step, role, status: "failed", attempts, output: "编辑自愈超限", healTrace: trace };
  }

  /** 终端步骤：执行 → 失败自愈（补丁应用+重跑 ≤3） */
  private async runTerminalStep(step: PlanStep, role: AgentRole): Promise<StepRunRecord> {
    const trace: string[] = [];
    let attempts = 0;
    const cmd = step.command ?? { cmd: step.target.split(/\s+/)[0], args: step.target.split(/\s+/).slice(1) };

    let result = await this.opts.executor(cmd.cmd, cmd.args);
    attempts++;
    let patches = step.patches ?? [];

    while (needsHeal(result) && attempts < 3) {
      trace.push(`尝试 ${attempts} 失败：${result.output.split("\n")[0]}`);
      await this.emit("healing", `终端失败进入自愈（第 ${attempts} 次）`, step.id);
      const touched = (result.output.match(/ERROR in (\S+)/)?.[1] ?? "").trim();
      const outcome = await this.healer.heal(
        { step, failure: result.output, files: await this.snapshotFiles(touched ? [touched] : []) },
        attempts,
      );
      trace.push(...outcome.trace);
      if (!outcome.healed) { break; }
      patches = [...patches, ...outcome.patches];
      if (patches.length > 0) {
        try {
          const diffs = await this.editor.applyPatches(patches);
          void diffs;
          patches = [];
        } catch (err) {
          trace.push(`自愈补丁应用失败：${(err as Error).message}`);
          break;
        }
      }
      result = await this.opts.executor(cmd.cmd, cmd.args);
      attempts++;
    }

    const status = result.ok ? (attempts > 1 ? "healed" : "success") : result.blocked ? "skipped" : "failed";
    return { step, role, status, attempts, output: result.output, healTrace: trace };
  }

  /** MCP 工具步骤（E3）：未注入注册表/服务器未注册 → 失败（原因可见）；调用失败进自愈（≤3 次重试调用） */
  private async runToolStep(step: PlanStep): Promise<StepRunRecord> {
    const trace: string[] = [];
    const nsId = step.tool ? `${step.tool.server}:${step.tool.name}` : step.target;

    if (!this.opts.mcp) {
      return { step, role: "orchestrator", status: "failed", attempts: 1, output: "MCP 工具层未注入（RunnerOptions.mcp）", healTrace: trace };
    }
    if (!step.tool || !this.opts.mcp.has(step.tool.server)) {
      return { step, role: "orchestrator", status: "failed", attempts: 1, output: `MCP 服务器未注册: ${nsId}`, healTrace: trace };
    }

    let attempts = 0;
    let lastOutput = "";
    while (attempts < 3) {
      attempts++;
      const result = await this.opts.mcp.call(nsId, step.tool.args);
      lastOutput = result.content;
      if (result.ok) {
        return {
          step,
          role: "orchestrator",
          status: attempts > 1 ? "healed" : "success",
          attempts,
          output: lastOutput.slice(0, 500),
          healTrace: trace,
        };
      }
      trace.push(`尝试 ${attempts} 失败：${lastOutput.split("\n")[0]}`);
      await this.emit("healing", `MCP 工具失败进入自愈（第 ${attempts} 次）`, step.id);
    }
    return { step, role: "orchestrator", status: "failed", attempts, output: lastOutput.slice(0, 500), healTrace: trace };
  }

  /** 验证步骤：基于既有记录做评审核验（不执行外部命令） */
  private runVerifyStep(step: PlanStep, prior: StepRunRecord[]): StepRunRecord {
    const failed = prior.filter((r) => r.status === "failed");
    const healed = prior.filter((r) => r.status === "healed");
    const ok = failed.length === 0;
    const lines = [
      ok ? "✓ 全部前序步骤通过" : `✗ 存在 ${failed.length} 个失败步骤`,
      healed.length > 0 ? `自愈恢复 ${healed.length} 步` : "无自愈介入",
      `核验点：${step.target}`,
    ];
    return { step, role: "reviewer", status: ok ? "success" : "failed", attempts: 1, output: lines.join("；") };
  }

  private async snapshotFiles(paths: string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const p of paths) {
      const content = await this.opts.fs.readFile(p);
      if (content !== null) { out[p] = content; }
    }
    return out;
  }

  private composeReview(plan: AgentPlan, records: StepRunRecord[], editCount: number): string {
    const ok = records.filter((r) => r.status === "success" || r.status === "healed").length;
    const healed = records.filter((r) => r.status === "healed").length;
    const parts = [
      `计划 ${plan.steps.length} 步（${plan.source === "llm" ? "LLM 规划" : "离线规划"}），成功 ${ok} 步`,
      editCount > 0 ? `变更 ${editCount} 个文件（diff 可回滚）` : "无文件变更",
      healed > 0 ? `自愈介入 ${healed} 次` : "无自愈",
    ];
    const failed = records.filter((r) => r.status === "failed");
    if (failed.length > 0) {
      parts.push(`失败：${failed.map((f) => `${f.step.id}(${f.output.split("\n")[0].slice(0, 40)})`).join("、")}`);
    }
    return parts.join(" · ");
  }
}

function roleOf(step: PlanStep): AgentRole {
  if (step.action === "edit") { return "coder"; }
  if (step.action === "verify") { return "reviewer"; }
  return "orchestrator";
}

function roleName(role: AgentRole): string {
  return role === "coder" ? "编码者" : role === "reviewer" ? "评审者" : "编排者";
}
