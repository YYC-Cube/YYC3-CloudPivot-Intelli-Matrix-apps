/**
 * @file: terminal-bridge.ts
 * @description: YYC³ IDE · E2 终端桥 —— 命令白名单 + 危险参数拦截 + Electron/模拟双执行器
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [terminal], [security]
 * @trace_id: YYC3-dev-agent-20261007-003
 *
 * @brief: 客户端安全闸：白名单外命令与危险参数（rm/sudo/管道/重定向）一律拦截。
 *         执行器可注入：Electron IPC（shell.execute）/ 模拟器（浏览器闭环演示）。
 */

import type { TerminalExecutor, TerminalResult } from "./types.ts";

// ============================================================
//  白名单（与 PlanService 安全闸一致）
// ============================================================

export const AGENT_ALLOWED_COMMANDS = new Set([
  "pnpm", "npm", "node", "npx", "git",
]);

/** 基础命令允许的子命令（第二条防线：pnpm 只允许生命周期/构建类） */
const ALLOWED_SUBCOMMANDS: Record<string, Set<string> | null> = {
  pnpm: new Set(["build", "test", "lint", "typecheck", "run", "install", "--version"]),
  npm: new Set(["run", "test", "install", "--version"]),
  npx: null, // 任意（仍受危险参数拦截）
  node: null,
  git: new Set(["status", "diff", "log", "branch", "add", "commit"]),
};

/** 危险模式：管道/重定向/命令串联/命令替换/提权/删除 */
const DANGEROUS_ARG_PATTERN = /[|;&`$><\n\r]/;
const DANGEROUS_TOKENS = new Set(["rm", "sudo", "mkfs", "dd", "shutdown", "reboot", "chmod", "chown", "curl", "wget"]);

export interface TerminalCheck {
  ok: boolean;
  reason?: string;
}

/** 纯校验：命令白名单 + 子命令闸 + 危险 token/参数拦截 */
export function checkCommand(cmd: string, args: string[]): TerminalCheck {
  const base = cmd.split("/").pop() ?? cmd;
  if (!AGENT_ALLOWED_COMMANDS.has(base)) {
    return { ok: false, reason: `命令不在白名单: ${base}` };
  }
  for (const arg of args) {
    if (DANGEROUS_ARG_PATTERN.test(arg)) {
      return { ok: false, reason: `参数含危险字符: ${arg}` };
    }
    if (DANGEROUS_TOKENS.has(arg)) {
      return { ok: false, reason: `参数含危险命令: ${arg}` };
    }
    // 参数首词为危险命令（如 "sudo x"、"rm -rf"）同样拦截
    const firstToken = arg.trim().split(/\s+/)[0];
    if (DANGEROUS_TOKENS.has(firstToken)) {
      return { ok: false, reason: `参数含危险命令: ${firstToken}` };
    }
  }
  const sub = ALLOWED_SUBCOMMANDS[base];
  if (sub && args.length > 0 && !sub.has(args[0])) {
    return { ok: false, reason: `${base} 子命令不在白名单: ${args[0]}` };
  }
  return { ok: true };
}

// ============================================================
//  执行器
// ============================================================

interface ElectronLike {
  electronAPI?: {
    shell?: { execute?(command: string, args?: string[]): Promise<string> };
  };
}

/** Electron 执行器：走既有 SHELL_EXECUTE IPC（主进程侧另有白名单） */
export function createElectronExecutor(): TerminalExecutor {
  return async (cmd, args) => {
    const start = Date.now();
    const gate = checkCommand(cmd, args);
    if (!gate.ok) {
      return { ok: false, output: `[拦截] ${gate.reason}`, exitCode: -1, blocked: true, durationMs: 0 };
    }
    const bridge = (globalThis as unknown as ElectronLike).electronAPI?.shell;
    if (!bridge?.execute) {
      return {
        ok: false,
        output: "[环境] Electron shell 桥不可用（浏览器模式请使用模拟执行器）",
        exitCode: -1,
        durationMs: Date.now() - start,
      };
    }
    try {
      const output = await bridge.execute(cmd, args);
      return { ok: true, output, exitCode: 0, durationMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        output: err instanceof Error ? err.message : String(err),
        exitCode: 1,
        durationMs: Date.now() - start,
      };
    }
  };
}

export interface SimulatedProject {
  /** 虚拟项目文件（路径 → 内容），供 build 模拟校验 */
  files: Map<string, string>;
  /** 注入的故障：文件路径 → 构建报错文本（SelfHeal 测试位） */
  failures?: Map<string, string>;
}

export function createSimulatedExecutor(project: SimulatedProject): TerminalExecutor {
  return async (cmd, args) => {
    const start = Date.now();
    const gate = checkCommand(cmd, args);
    if (!gate.ok) {
      return { ok: false, output: `[拦截] ${gate.reason}`, exitCode: -1, blocked: true, durationMs: 0 };
    }
    const sub = args[0] ?? "";
    if (cmd === "git" && sub === "status") {
      const changed = [...project.files.keys()].slice(0, 5).map((f) => `\tmodified:   ${f}`).join("\n");
      return { ok: true, output: `On branch main\nChanges:\n${changed || "\t(nothing)"}`, exitCode: 0, durationMs: Date.now() - start };
    }
    if ((cmd === "pnpm" || cmd === "npm") && (sub === "build" || sub === "run")) {
      // 模拟构建：扫描注入故障
      for (const [file, errText] of project.failures ?? []) {
        if (project.files.has(file)) {
          return {
            ok: false,
            output: `[build] ERROR in ${file}\n${errText}\nBuild failed (simulated)`,
            exitCode: 1,
            durationMs: Date.now() - start,
          };
        }
      }
      const count = project.files.size;
      return { ok: true, output: `[build] transformed ${count} modules\n✓ built in 1.2s (simulated)`, exitCode: 0, durationMs: Date.now() - start };
    }
    if ((cmd === "pnpm" || cmd === "npm") && sub === "test") {
      return { ok: true, output: "Test Files  1 passed (1)\n      Tests  3 passed (3) (simulated)", exitCode: 0, durationMs: Date.now() - start };
    }
    if (cmd === "node" || cmd === "npx") {
      return { ok: true, output: `[${cmd}] executed (simulated)`, exitCode: 0, durationMs: Date.now() - start };
    }
    return { ok: true, output: `[${cmd} ${args.join(" ")}] ok (simulated)`, exitCode: 0, durationMs: Date.now() - start };
  };
}

/** 按环境选择执行器：Electron 优先，浏览器回落模拟 */
export function createDefaultExecutor(project?: SimulatedProject): TerminalExecutor {
  const bridge = (globalThis as unknown as ElectronLike).electronAPI?.shell?.execute;
  if (bridge) { return createElectronExecutor(); }
  return createSimulatedExecutor(project ?? { files: new Map() });
}
