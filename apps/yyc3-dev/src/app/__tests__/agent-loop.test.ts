/**
 * @file: agent-loop.test.ts
 * @description: E2 Agent 闭环内核测试 —— 规划/白名单/补丁/自愈/全链路 e2e（含自愈恢复与失败升级）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [agent], [dev]
 * @trace_id: YYC3-dev-agent-test-001
 */

import { describe, it, expect, vi } from "vitest";
import {
  PlanService,
  buildFallbackPlan,
  enforceWhitelistOnTerminalSteps,
  MultiFileEditor,
  MemoryFilesystem,
  computeDiff,
  checkCommand,
  createSimulatedExecutor,
  SelfHealEngine,
  markerRemovalHealer,
  needsHeal,
  MAX_HEAL_ATTEMPTS,
  AgentRunner,
  type LlmPort,
  type Patch,
  type PlanStep,
} from "../lib/agent/loop";

const noopLlm: LlmPort = { available: () => false, complete: async () => "" };

// ============================================================
//  PlanService
// ============================================================

describe("PlanService", () => {
  it("无 LLM 时回退启发式计划（edit→terminal→verify 三步）", async () => {
    const svc = new PlanService(noopLlm);
    const plan = await svc.plan({ task: "新增卡片", files: ["src/pages/A.tsx"] });
    expect(plan.source).toBe("fallback");
    expect(plan.steps.map((s) => s.action)).toEqual(["edit", "terminal", "verify"]);
    expect(plan.steps.length).toBeLessThanOrEqual(8);
  });

  it("LLM 结构化输出解析为步骤", async () => {
    const llm: LlmPort = {
      available: () => true,
      complete: async () =>
        JSON.stringify({
          steps: [
            { id: "p1", action: "edit", target: "src/a.ts", detail: "改函数", risk: "mid" },
            { id: "p2", action: "terminal", target: "pnpm build", detail: "构建", risk: "low" },
          ],
        }),
    };
    const svc = new PlanService(llm);
    const plan = await svc.plan({ task: "t", files: [] });
    expect(plan.source).toBe("llm");
    expect(plan.steps).toHaveLength(2);
    expect(plan.steps[0].risk).toBe("mid");
  });

  it("LLM 输出非 JSON 时回退兜底计划", async () => {
    const llm: LlmPort = { available: () => true, complete: async () => "我觉得应该改改看" };
    const svc = new PlanService(llm);
    const plan = await svc.plan({ task: "t", files: ["x.ts"] });
    expect(plan.source).toBe("fallback");
  });

  it("安全闸：白名单外 terminal 步骤降级为 verify", () => {
    const steps = [
      { id: "s1", action: "terminal", target: "curl http://evil", detail: "d", risk: "low" },
      { id: "s2", action: "terminal", target: "pnpm build", detail: "d", risk: "low" },
    ] as PlanStep[];
    const out = enforceWhitelistOnTerminalSteps(steps);
    expect(out[0].action).toBe("verify");
    expect(out[0].detail).toContain("安全闸");
    expect(out[1].action).toBe("terminal");
    expect(out[1].command).toEqual({ cmd: "pnpm", args: ["build"] });
  });

  it("兜底计划在空文件列表下仍可生成", () => {
    const plan = buildFallbackPlan("空项目任务", []);
    expect(plan.steps[0].target).toBe("src/main.ts");
  });
});

// ============================================================
//  终端桥
// ============================================================

describe("terminal-bridge 白名单", () => {
  it("放行白名单命令", () => {
    expect(checkCommand("pnpm", ["build"]).ok).toBe(true);
    expect(checkCommand("git", ["status"]).ok).toBe(true);
  });
  it("拦截白名单外命令", () => {
    const r = checkCommand("rm", ["-rf", "/"]);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain("白名单");
  });
  it("拦截危险参数与危险 token", () => {
    expect(checkCommand("pnpm", ["build", ";", "rm -rf"]).ok).toBe(false);
    expect(checkCommand("node", ["-e", "sudo x"]).ok).toBe(false);
    expect(checkCommand("git", ["commit", "-m", "a`id`"]).ok).toBe(false);
  });
  it("子命令闸：pnpm 只允许生命周期命令", () => {
    expect(checkCommand("pnpm", ["publish"]).ok).toBe(false);
    expect(checkCommand("git", ["push", "--force"]).ok).toBe(false);
  });
  it("模拟执行器：注入故障时构建失败（SelfHeal 触发位）", async () => {
    const files = new Map([["src/bad.ts", "// @agent-inject-error: x"]]);
    const exec = createSimulatedExecutor({ files, failures: new Map([["src/bad.ts", "TS2304: boom"]]) });
    const r = await exec("pnpm", ["build"]);
    expect(r.ok).toBe(false);
    expect(r.output).toContain("ERROR in src/bad.ts");
  });
  it("模拟执行器：无故障构建通过", async () => {
    const files = new Map([["src/ok.ts", "export {};"]]);
    const exec = createSimulatedExecutor({ files });
    const r = await exec("pnpm", ["build"]);
    expect(r.ok).toBe(true);
  });
});

// ============================================================
//  MultiFileEditor
// ============================================================

describe("MultiFileEditor", () => {
  it("精确补丁应用 + diff 统计", async () => {
    const fs = new MemoryFilesystem({ "a.ts": "const x = 1;\nconst y = 2;\n" });
    const editor = new MultiFileEditor(fs);
    const diffs = await editor.applyPatches([{ file: "a.ts", search: "const y = 2;", replace: "const y = 42;" }]);
    expect(diffs).toHaveLength(1);
    expect(diffs[0].added).toBe(1);
    expect(diffs[0].removed).toBe(1);
    expect(await fs.readFile("a.ts")).toContain("const y = 42;");
  });

  it("锚点未命中/不唯一 抛错", async () => {
    const fs = new MemoryFilesystem({ "a.ts": "dup\ndup\n" });
    const editor = new MultiFileEditor(fs);
    await expect(editor.applyPatches([{ file: "a.ts", search: "missing", replace: "x" }])).rejects.toThrow("未命中");
    await expect(editor.applyPatches([{ file: "a.ts", search: "dup", replace: "x" }])).rejects.toThrow("不唯一");
  });

  it("rollback 还原 before", async () => {
    const fs = new MemoryFilesystem({ "a.ts": "original\n" });
    const editor = new MultiFileEditor(fs);
    const diffs = await editor.applyPatches([{ file: "a.ts", search: "original", replace: "changed" }]);
    await editor.rollback(diffs);
    expect(await fs.readFile("a.ts")).toBe("original\n");
  });

  it("scaffoldPatch 追加脚手架注释", async () => {
    const fs = new MemoryFilesystem({ "a.ts": "code\n" });
    const editor = new MultiFileEditor(fs);
    const patch = await editor.scaffoldPatch("a.ts", "任务X");
    const diffs = await editor.applyPatches([patch]);
    expect(diffs[0].added).toBeGreaterThan(0);
    expect((await fs.readFile("a.ts"))!).toContain("任务X");
  });

  it("computeDiff 压缩公共前后缀", () => {
    const d = computeDiff("a\nb\nc\n", "a\nB\nc\n");
    expect(d.hunks).toEqual(["-b", "+B"]);
  });
});

// ============================================================
//  SelfHeal
// ============================================================

describe("SelfHealEngine", () => {
  const healStep: PlanStep = { id: "s1", action: "terminal", target: "pnpm build", detail: "d", risk: "low" };

  it("LLM 补丁解析与诊断提取", async () => {
    const llm: LlmPort = {
      available: () => true,
      complete: async () =>
        JSON.stringify({ diagnosis: "变量未定义", patches: [{ file: "src/bad.ts", search: "undefinedVar.doWork()", replace: "// fixed" }] }),
    };
    const engine = new SelfHealEngine(llm);
    const out = await engine.heal({ step: healStep, failure: "TS2304", files: {} }, 0);
    expect(out.healed).toBe(true);
    expect(out.patches[0].replace).toBe("// fixed");
  });

  it("离线策略：markerRemovalHealer 移除注入故障行", async () => {
    const engine = new SelfHealEngine(noopLlm, markerRemovalHealer);
    const out = await engine.heal(
      { step: healStep, failure: "ERROR in src/bad.ts\nTS2304", files: { "src/bad.ts": "// @agent-inject-error: x()" } },
      0,
    );
    expect(out.healed).toBe(true);
    expect(out.patches[0].search).toContain("@agent-inject-error");
  });

  it("超限升级人工介入", async () => {
    const engine = new SelfHealEngine(noopLlm);
    const out = await engine.heal({ step: healStep, failure: "boom", files: {} }, MAX_HEAL_ATTEMPTS);
    expect(out.healed).toBe(false);
    expect(out.escalation).toContain("人工介入");
  });

  it("needsHeal 区分失败与拦截", () => {
    expect(needsHeal({ ok: false, output: "", exitCode: 1, durationMs: 0 })).toBe(true);
    expect(needsHeal({ ok: false, output: "", exitCode: -1, blocked: true, durationMs: 0 })).toBe(false);
  });
});

// ============================================================
//  AgentRunner 全链路 e2e
// ============================================================

describe("AgentRunner 闭环 e2e", () => {
  it("失败 → 离线自愈 → 重试通过（healed 状态 + 闭环成功）", async () => {
    const fs = new MemoryFilesystem({
      "src/ColorCard.tsx": "export const C = () => <div />;\n// @agent-inject-error: undefinedVar.doWork()\n",
    });
    const project = {
      files: fs.files,
      failures: new Map([["src/ColorCard.tsx", "TS2304: Cannot find name 'undefinedVar'"]]),
    };
    // 模拟执行器读取注入故障：自愈补丁会移除标记行，此后 failures 仍指向该文件 —— 需让模拟器在标记行移除后放行
    const exec = createSimulatedExecutorWithHealSemantics(fs, project.failures!);

    const runner = new AgentRunner({ fs, llm: noopLlm, executor: exec });
    const report = await runner.run("新增颜色对比度卡片");

    const terminalSteps = report.steps.filter((s) => s.step.action === "terminal");
    expect(terminalSteps.length).toBeGreaterThan(0);
    const healed = terminalSteps.find((s) => s.status === "healed" || s.status === "success");
    expect(healed).toBeDefined();
    expect(report.success).toBe(true);
    expect(report.phase).toBe("completed");
    expect(report.steps.some((s) => s.role === "coder")).toBe(true);
    expect(report.steps.some((s) => s.role === "reviewer")).toBe(true);
  });

  it("无法自愈时闭环失败并给出评审意见", async () => {
    const fs = new MemoryFilesystem({ "src/a.ts": "x" });
    const exec = createSimulatedExecutor({ files: fs.files, failures: new Map([["src/ghost.ts", "E: no fix"]]) });
    const runner = new AgentRunner({ fs, llm: noopLlm, executor: exec });
    const report = await runner.run("不可能完成的任务");
    expect(report.success).toBe(false);
    expect(report.phase).toBe("failed");
    expect(report.review).toContain("失败");
  });

  it("高危步骤确认闸：拒绝则跳过", async () => {
    const fs = new MemoryFilesystem({ "src/a.ts": "x" });
    const highRisk: Patch[] = [];
    void highRisk;
    const llm: LlmPort = {
      available: () => true,
      complete: async () =>
        JSON.stringify({
          steps: [
            { id: "h1", action: "edit", target: "src/a.ts", detail: "删除文件内容", risk: "high" },
            { id: "h2", action: "verify", target: "结果", detail: "核验", risk: "low" },
          ],
        }),
    };
    const runner = new AgentRunner({
      fs,
      llm,
      executor: createSimulatedExecutor({ files: fs.files }),
      confirmHighRisk: () => false,
    });
    const report = await runner.run("高危任务");
    const skipped = report.steps.find((s) => s.step.id === "h1");
    expect(skipped?.status).toBe("skipped");
  });

  it("事件流覆盖四阶段", async () => {
    const fs = new MemoryFilesystem({ "src/a.ts": "x" });
    const events: string[] = [];
    const runner = new AgentRunner({
      fs,
      llm: noopLlm,
      executor: createSimulatedExecutor({ files: fs.files }),
      onEvent: (e) => events.push(e.phase),
    });
    await runner.run("事件测试");
    expect(events).toContain("planning");
    expect(events).toContain("step-start");
    expect(events).toContain("review");
    expect(events).toContain("completed");
  });
});

/**
 * 带自愈语义的模拟构建：注入故障仅在目标文件仍含 @agent-inject-error 标记时生效。
 * （SelfHeal 补丁移除标记行后，重跑构建应通过 —— 复刻真实"修复→重试"语义）
 */
function createSimulatedExecutorWithHealSemantics(
  fs: MemoryFilesystem,
  failures: Map<string, string>,
) {
  return async (cmd: string, args: string[]) => {
    const start = Date.now();
    const gate = checkCommand(cmd, args);
    if (!gate.ok) {
      return { ok: false, output: `[拦截] ${gate.reason}`, exitCode: -1, blocked: true, durationMs: 0 };
    }
    if ((cmd === "pnpm" || cmd === "npm") && (args[0] === "build" || args[0] === "run")) {
      for (const [file, errText] of failures) {
        const content = await fs.readFile(file);
        if (content !== null && content.includes("@agent-inject-error")) {
          return {
            ok: false,
            output: `[build] ERROR in ${file}\n${errText}\nBuild failed (simulated)`,
            exitCode: 1,
            durationMs: Date.now() - start,
          };
        }
      }
      return { ok: true, output: `[build] ✓ built in 1.1s (simulated)`, exitCode: 0, durationMs: Date.now() - start };
    }
    if (cmd === "git" && args[0] === "status") {
      return { ok: true, output: "On branch main", exitCode: 0, durationMs: Date.now() - start };
    }
    return { ok: true, output: `[${cmd}] ok (simulated)`, exitCode: 0, durationMs: Date.now() - start };
  };
}
