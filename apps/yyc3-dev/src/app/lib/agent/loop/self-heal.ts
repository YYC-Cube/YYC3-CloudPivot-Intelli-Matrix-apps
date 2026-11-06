/**
 * @file: self-heal.ts
 * @description: YYC³ IDE · E2 SelfHeal 自愈循环 —— 失败回喂 LLM → 最小修复补丁 → 重试 ≤3
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [self-heal]
 * @trace_id: YYC3-dev-agent-20261007-005
 */

import type { LlmPort, Patch, PlanStep, TerminalResult } from "./types.ts";

export const SELF_HEAL_SYSTEM_PROMPT = `你是 YYC³ IDE 的自愈智能体。输入：失败步骤 + 命令完整输出（stderr 优先）+ 相关文件当前内容。
输出：{ "diagnosis": "根因一句话", "patches": [{ "file", "search", "replace" }] }
约束：只输出最小修复；同一步骤连续失败 3 次则终止并输出人工介入建议。中文诊断。只输出 JSON。`;

export const MAX_HEAL_ATTEMPTS = 3;

export interface HealOutcome {
  healed: boolean;
  patches: Patch[];
  diagnosis: string;
  /** 人工介入建议（3 次失败后） */
  escalation?: string;
  trace: string[];
}

interface HealInput {
  step: PlanStep;
  failure: string;
  files: Record<string, string>;
}

function parseHealJson(raw: string): { diagnosis: string; patches: Patch[] } {
  const jsonStr = raw.replace(/```json\s*/i, "").replace(/```/g, "").trim();
  const start = jsonStr.indexOf("{");
  const end = jsonStr.lastIndexOf("}");
  if (start < 0 || end <= start) { throw new Error("SelfHeal 输出无 JSON"); }
  const parsed = JSON.parse(jsonStr.slice(start, end + 1)) as { diagnosis?: unknown; patches?: unknown };
  if (!Array.isArray(parsed.patches)) { throw new Error("SelfHeal 输出缺 patches"); }
  const patches: Patch[] = [];
  for (const p of parsed.patches as Record<string, unknown>[]) {
    if (typeof p.file === "string" && typeof p.search === "string" && typeof p.replace === "string") {
      patches.push({ file: p.file, search: p.search, replace: p.replace });
    }
  }
  return { diagnosis: typeof parsed.diagnosis === "string" ? parsed.diagnosis : "未知根因", patches };
}

export class SelfHealEngine {
  private llm: LlmPort;
  /** LLM 不可用时的离线自愈策略：从失败输出提取修复建议（返回 null = 无法自愈） */
  private offlineHealer?: (input: HealInput) => Patch[] | null;

  constructor(
    llm: LlmPort,
    offlineHealer?: (input: HealInput) => Patch[] | null,
  ) {
    this.llm = llm;
    this.offlineHealer = offlineHealer;
  }

  /**
   * 对一次失败执行自愈：构造提示词 → LLM 补丁（或离线策略）→ 返回补丁与诊断。
   * 注意：补丁的应用与重试由 AgentRunner 驱动（本引擎不直接触碰文件系统）。
   */
  async heal(input: HealInput, attempt: number): Promise<HealOutcome> {
    const trace: string[] = [];
    if (attempt >= MAX_HEAL_ATTEMPTS) {
      return {
        healed: false,
        patches: [],
        diagnosis: "已达最大自愈次数",
        escalation: `步骤 ${input.step.id} 连续失败 ${attempt} 次，建议人工介入检查「${input.step.target}」`,
        trace: [`attempt ${attempt}: 放弃自愈，升级人工`],
      };
    }

    if (this.llm.available()) {
      try {
        const fileDigest = Object.entries(input.files)
          .map(([f, c]) => `--- ${f} ---\n${c.slice(0, 1200)}`)
          .join("\n");
        const raw = await this.llm.complete(
          SELF_HEAL_SYSTEM_PROMPT,
          `失败步骤：${JSON.stringify(input.step)}\n\n命令输出（stderr 优先）：\n${input.failure.slice(0, 3000)}\n\n相关文件：\n${fileDigest}`,
        );
        const { diagnosis, patches } = parseHealJson(raw);
        trace.push(`attempt ${attempt + 1}: LLM 诊断「${diagnosis}」，产出 ${patches.length} 个补丁`);
        return { healed: patches.length > 0, patches, diagnosis, trace };
      } catch (err) {
        trace.push(`attempt ${attempt + 1}: LLM 自愈解析失败(${(err as Error).message})，转离线策略`);
      }
    }

    if (this.offlineHealer) {
      const patches = this.offlineHealer(input);
      if (patches && patches.length > 0) {
        trace.push(`attempt ${attempt + 1}: 离线策略产出 ${patches.length} 个补丁`);
        return { healed: true, patches, diagnosis: "离线自愈策略命中", trace };
      }
      trace.push(`attempt ${attempt + 1}: 离线策略无法修复`);
    }

    return {
      healed: false,
      patches: [],
      diagnosis: "无可用自愈通道",
      escalation: attempt + 1 >= MAX_HEAL_ATTEMPTS ? `步骤 ${input.step.id} 需人工介入` : undefined,
      trace,
    };
  }
}

/**
 * 离线自愈策略：模拟构建报错「ERROR in <file>」→ 删除注入故障标记行（演示闭环用：
 * 对 MemoryFS 注入的 `// @agent-inject-error` 标记行做最小修复）。
 */
export function markerRemovalHealer(input: HealInput): Patch[] | null {
  const match = input.failure.match(/ERROR in (\S+)/);
  if (!match) { return null; }
  const file = match[1];
  const content = input.files[file];
  if (content === undefined) { return null; }
  const markerLine = content.split("\n").find((l) => l.includes("@agent-inject-error"));
  if (!markerLine) { return null; }
  return [{ file, search: markerLine, replace: "// [SelfHeal] 注入故障已移除" }];
}

/** 便捷判定：终端结果是否需要自愈 */
export function needsHeal(result: TerminalResult): boolean {
  return !result.ok && !result.blocked;
}
