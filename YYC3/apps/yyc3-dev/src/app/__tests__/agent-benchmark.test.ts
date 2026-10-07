/**
 * @file: agent-benchmark.test.ts
 * @description: E2 Agent 闭环 E2E 基准 —— 10 基准任务自治完成率（演进文档 §五 闸门 ≥70%，本基准取 ≥8/10）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [agent], [benchmark], [dev]
 * @trace_id: YYC3-dev-agent-benchmark-20261007-001
 *
 * @brief: 基准任务矩阵：7 个清洁任务（编辑→构建→核验）+ 3 个注入故障任务（构建失败→离线自愈→重试通过）。
 *          口径：AgentRunner 离线模式（无 LLM），覆盖规划兜底/多文件编辑/终端白名单/自愈全链路。
 */

import { describe, it, expect } from "vitest";
import {
  AgentRunner,
  MemoryFilesystem,
  createSimulatedExecutor,
  type AgentRunReport,
} from "../lib/agent/loop";

interface BenchTask {
  name: string;
  files: Record<string, string>;
  /** 注入构建故障：文件 → 报错文本（该文件需含 @agent-inject-error 标记行供离线自愈移除） */
  failure?: { file: string; error: string };
}

const BASE_FILE = (page: string): Record<string, string> => ({
  [`src/pages/${page}.tsx`]: `export function ${page}() {\n  return <div>${page}</div>;\n}\n`,
});

const TASKS: BenchTask[] = [
  { name: "任务1 清洁：新增仪表板卡片", files: BASE_FILE("DashboardCard") },
  { name: "任务2 清洁：新增设置面板", files: BASE_FILE("SettingsPanel") },
  { name: "任务3 清洁：新增用户列表页", files: BASE_FILE("UserListPage") },
  { name: "任务4 清洁：新增报表导出组件", files: BASE_FILE("ReportExport") },
  { name: "任务5 清洁：新增通知中心", files: BASE_FILE("NotificationCenter") },
  { name: "任务6 清洁：新增搜索抽屉", files: BASE_FILE("SearchDrawer") },
  { name: "任务7 清洁：新增主题切换器", files: BASE_FILE("ThemeSwitcher") },
  {
    name: "任务8 故障：新增对比度卡片（TS2304 未定义变量→自愈）",
    files: {
      "src/pages/ContrastCard.tsx": "export const C = () => <div />;\n// @agent-inject-error: undefinedVar.doWork()\n",
    },
    failure: { file: "src/pages/ContrastCard.tsx", error: "TS2304: Cannot find name 'undefinedVar'" },
  },
  {
    name: "任务9 故障：新增格式化工具（TS2305 缺少导出→自愈）",
    files: {
      "src/utils/format.ts": "export const fmt = (s: string) => s.trim();\n// @agent-inject-error: missingExport.call()\n",
    },
    failure: { file: "src/utils/format.ts", error: "TS2305: Module has no exported member 'missingExport'" },
  },
  {
    name: "任务10 故障：新增图表组件（TS7006 隐式 any→自愈）",
    files: {
      "src/components/Chart.tsx": "export const Chart = () => <svg />;\n// @agent-inject-error: badFn()\n",
    },
    failure: { file: "src/components/Chart.tsx", error: "TS7006: Parameter implicitly has an any type" },
  },
];

/** 带自愈语义的模拟构建：故障仅在目标文件仍含标记行时生效（自愈移除标记后重跑通过） */
function makeExecutor(fs: MemoryFilesystem, failure?: BenchTask["failure"]) {
  return createSimulatedExecutor({
    files: fs.files,
    failures: failure ? new Map([[failure.file, failure.error]]) : undefined,
  });
}

/** 带自愈语义判定的执行器：createSimulatedExecutor 的故障表是静态的，
 *  这里用包装器在每次构建时重查标记行是否存在（自愈移除后放行） */
function makeHealingExecutor(fs: MemoryFilesystem, failure?: BenchTask["failure"]) {
  const base = makeExecutor(fs, undefined);
  return async (cmd: string, args: string[]) => {
    if (failure && (cmd === "pnpm" || cmd === "npm") && (args[0] === "build" || args[0] === "run")) {
      const content = await fs.readFile(failure.file);
      if (content !== null && content.includes("@agent-inject-error")) {
        return {
          ok: false,
          output: `[build] ERROR in ${failure.file}\n${failure.error}\nBuild failed (simulated)`,
          exitCode: 1,
          durationMs: 1,
        };
      }
    }
    return base(cmd, args);
  };
}

describe("Agent 闭环 E2E 基准（10 任务自治完成率）", () => {
  const reports: AgentRunReport[] = [];

  for (const task of TASKS) {
    it(task.name, async () => {
      const fs = new MemoryFilesystem(task.files);
      const runner = new AgentRunner({
        fs,
        llm: { available: () => false, complete: async () => "" },
        executor: makeHealingExecutor(fs, task.failure),
      });
      const report = await runner.run(task.name);
      reports.push(report);
      // 单任务断言：闭环完成（编辑落盘 + 构建通过 + 评审通过）
      expect(report.success).toBe(true);
      expect(report.steps.some((s) => s.step.action === "edit" && s.status === "success")).toBe(true);
      const terminal = report.steps.find((s) => s.step.action === "terminal");
      expect(terminal && (terminal.status === "success" || terminal.status === "healed")).toBe(true);
    });
  }

  it("基准汇总：自治完成率 ≥ 8/10（演进文档 §五 闸门 70% 上浮）", () => {
    expect(reports).toHaveLength(TASKS.length);
    const completed = reports.filter((r) => r.success).length;
    expect(completed).toBeGreaterThanOrEqual(8);
  });

  it("故障任务全部经自愈通道恢复（healed 状态出现）", () => {
    const faultReports = reports.filter((_, i) => TASKS[i].failure !== undefined);
    expect(faultReports).toHaveLength(3);
    for (const r of faultReports) {
      expect(r.steps.some((s) => s.status === "healed" || (s.healTrace?.length ?? 0) > 0)).toBe(true);
    }
  });
});
