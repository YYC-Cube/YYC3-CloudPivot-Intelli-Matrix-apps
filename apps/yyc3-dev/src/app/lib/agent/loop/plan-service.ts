/**
 * @file: plan-service.ts
 * @description: YYC³ IDE · E2 PlanService —— LLM 结构化输出规划 + 离线启发式兜底（步骤≤8 · 风险分级）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [planner]
 * @trace_id: YYC3-dev-agent-20261007-002
 *
 * @brief: 规划者（Orchestrator）角色内核。LLM 输出 JSON 步骤清单；
 *         无 provider / 解析失败时回退启发式计划，保证闭环始终可运行。
 */

import type { AgentPlan, LlmPort, PlanStep, RiskLevel } from "./types.ts";

export const PLANNER_SYSTEM_PROMPT = `你是 YYC³ IDE 的规划智能体（Planner）。输入：用户任务 + 项目结构摘要 + .yycrules 约定。
输出 JSON：{ "steps": [{ "id", "action": "edit|terminal|verify|tool", "target", "detail", "risk": "low|mid|high" }] }
规则：步骤 ≤ 8；涉及删除/覆盖必须标 risk=high 并要求确认；terminal 步骤仅用白名单命令（pnpm build / pnpm test / pnpm lint / node / git status）；
tool 步骤 target 为 "server:tool"（如 filesystem:fs_list、terminal:terminal_run），需要参数时附带 command: { "cmd", "args" }（terminal 工具的 cmd/args）；
每步必须可独立验证。用中文输出 detail 字段。只输出 JSON，不要多余文本。`;

const STEP_ID_PREFIX = "s";
const MAX_STEPS = 8;

/** 白名单命令（与终端桥一致；细节校验在 terminal-bridge） */
const WHITELIST = new Set(["pnpm", "npm", "node", "git", "npx"]);

/** LLM 计划中 tool 步骤的 target 解析："server:tool" */
export function parseToolTarget(target: string): { server: string; name: string } | null {
  const idx = target.indexOf(":");
  if (idx <= 0 || idx === target.length - 1) { return null; }
  return { server: target.slice(0, idx), name: target.slice(idx + 1) };
}

// ============================================================
//  解析
// ============================================================

function parseSteps(raw: string): PlanStep[] {
  const jsonStr = raw
    .replace(/```json\s*/i, "")
    .replace(/```/g, "")
    .trim();
  const start = jsonStr.indexOf("{");
  const end = jsonStr.lastIndexOf("}");
  if (start < 0 || end <= start) { throw new Error("LLM 输出中未找到 JSON"); }
  const parsed: unknown = JSON.parse(jsonStr.slice(start, end + 1));
  if (parsed === null || typeof parsed !== "object" || !Array.isArray((parsed as { steps?: unknown }).steps)) {
    throw new Error("JSON 缺少 steps 数组");
  }
  const rawSteps = (parsed as { steps: Record<string, unknown>[] }).steps;
  const steps: PlanStep[] = [];
  for (const [i, s] of rawSteps.entries()) {
    if (steps.length >= MAX_STEPS) { break; }
    const action = s.action === "edit" || s.action === "terminal" || s.action === "verify" || s.action === "tool" ? s.action : null;
    if (!action) { continue; }
    const risk: RiskLevel = s.risk === "high" || s.risk === "mid" ? s.risk : "low";
    // LLM 的 command（cmd/args）透传（terminal 步骤与 tool 步骤折叠参数共用）
    const rawCmd = s.command as { cmd?: unknown; args?: unknown } | undefined;
    const command = rawCmd && typeof rawCmd.cmd === "string" && Array.isArray(rawCmd.args)
      ? { cmd: rawCmd.cmd, args: rawCmd.args.map(String) }
      : undefined;
    steps.push({
      id: typeof s.id === "string" && s.id ? s.id : `${STEP_ID_PREFIX}${i + 1}`,
      action,
      target: typeof s.target === "string" ? s.target : "",
      detail: typeof s.detail === "string" ? s.detail : "",
      risk,
      ...(command ? { command } : {}),
    });
  }
  if (steps.length === 0) { throw new Error("steps 为空"); }
  return steps;
}

// ============================================================
//  离线启发式计划（无 LLM 时的最小可用闭环）
// ============================================================

export function buildFallbackPlan(task: string, files: string[]): AgentPlan {
  const targetFile =
    files.find((f) => /\.(ts|tsx|js|jsx)$/.test(f) && !f.includes("test")) ?? files[0] ?? "src/main.ts";
  const steps: PlanStep[] = [
    {
      id: "s1",
      action: "edit",
      target: targetFile,
      detail: `依据任务「${task}」修改 ${targetFile}（离线模式：由编码者模板补丁执行）`,
      risk: "mid",
    },
    {
      id: "s2",
      action: "terminal",
      target: "pnpm build",
      detail: "终端执行构建验证（白名单命令）",
      risk: "low",
      command: { cmd: "pnpm", args: ["build"] },
    },
    {
      id: "s3",
      action: "verify",
      target: "build 输出",
      detail: "评审者核验构建结果与差异",
      risk: "low",
    },
  ];
  return {
    taskId: `task-${Date.now()}`,
    task,
    steps,
    createdAt: new Date().toISOString(),
    source: "fallback",
  };
}

// ============================================================
//  服务
// ============================================================

export interface PlanContext {
  task: string;
  files: string[];
  rules?: string;
}

export class PlanService {
  private llm: LlmPort;
  constructor(llm: LlmPort) {
    this.llm = llm;
  }

  async plan(ctx: PlanContext): Promise<AgentPlan> {
    if (this.llm.available()) {
      try {
        const projectDigest = ctx.files.slice(0, 40).join("\n");
        const raw = await this.llm.complete(
          PLANNER_SYSTEM_PROMPT,
          `用户任务：${ctx.task}\n\n项目结构：\n${projectDigest}\n\n.yycrules：${ctx.rules ?? "（无）"}`,
        );
        const steps = parseSteps(raw);
        const normalized = steps.map((s) => {
          if (s.action !== "tool") { return s; }
          const t = parseToolTarget(s.target);
          if (!t) {
            return { ...s, action: "verify" as const, detail: `[安全闸] 工具 target 非法（应为 server:tool）: ${s.target}` };
          }
          // LLM 计划携带 command 时折叠为工具参数（terminal_run 的 cmd/args 约定）
          const toolArgs: Record<string, unknown> = s.command
            ? { cmd: s.command.cmd, args: s.command.args }
            : {};
          return { ...s, tool: { server: t.server, name: t.name, args: toolArgs } };
        });
        return {
          taskId: `task-${Date.now()}`,
          task: ctx.task,
          steps: enforceWhitelistOnTerminalSteps(normalized),
          createdAt: new Date().toISOString(),
          source: "llm",
        };
      } catch {
        // 解析失败 → 兜底
      }
    }
    return buildFallbackPlan(ctx.task, ctx.files);
  }
}

/** LLM 计划中的 terminal 步骤若命令不在白名单，降级为 verify（安全闸）；tool 步骤补全 tool 规格 */
export function enforceWhitelistOnTerminalSteps(steps: PlanStep[]): PlanStep[] {
  return steps.map((s) => {
    if (s.action !== "terminal") { return s; }
    const cmd = s.command?.cmd ?? s.target.split(/\s+/)[0];
    const base = cmd.split("/").pop() ?? cmd;
    if (!WHITELIST.has(base)) {
      return { ...s, action: "verify", command: undefined, detail: `[安全闸] 命令 ${cmd} 不在白名单，降级为人工核验：${s.detail}` };
    }
    return { ...s, command: { cmd: base, args: s.command?.args ?? s.target.split(/\s+/).slice(1) } };
  });
}
