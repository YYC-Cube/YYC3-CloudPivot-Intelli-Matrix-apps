#!/usr/bin/env -S node --experimental-strip-types
/**
 * @file: yyc-ide.ts
 * @description: E4 yyc-ide CLI —— 与桌面端共享 agent/loop 内核的无头执行入口（agent / memory / sandbox 三命令）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [dev], [e4], [cli]
 * @trace_id: YYC3-dev-cli-20261006-001
 *
 * 用法：
 *   node --experimental-strip-types cli/yyc-ide.ts agent "新增一个颜色对比度检查卡片"
 *   node --experimental-strip-types cli/yyc-ide.ts memory list
 *   node --experimental-strip-types cli/yyc-ide.ts sandbox probe
 */

import { AgentRunner, MemoryFilesystem, createDefaultExecutor } from "../src/app/lib/agent/loop/index.ts";
import { listMemories, addMemory, buildMemoryContext } from "../src/app/lib/ide-memory.ts";
import { probeSandbox } from "../src/app/lib/sandbox/wasm-probe.ts";
import { pathToFileURL } from "node:url";

// ── 内联 demo 工作区（与 AgentPanel createDemoFiles 同源语义；Node 无 DOM 故用纯文本）──

const PRESET_TASK = "在 DesignSystemPage 新增一个颜色对比度检查卡片";

/** 预置演示项目（与 AgentPanel createDemoFiles 同源） */
function createDemoFiles(): Record<string, string> {
  return {
    "src/pages/DesignSystemPage.tsx": [
      "export function DesignSystemPage() {",
      "  return (",
      '    <div className="p-4">',
      "      <h1>设计系统</h1>",
      "    </div>",
      "  );",
      "}",
      "",
    ].join("\n"),
    "src/pages/ColorContrastCard.tsx": [
      "export function ColorContrastCard() {",
      "  // @agent-inject-error: undefinedVar.doWork()",
      "  return <div>对比度检查卡片（待实现）</div>;",
      "}",
      "",
    ].join("\n"),
  };
}

// ── 参数解析（零依赖）──

export function parseArgs(argv: string[]): { command: string; args: string[] } {
  const [command = "help", ...args] = argv;
  return { command, args };
}

function printHelp(): void {
  console.log(`yyc-ide · YYC³ IDE CLI（与桌面端共享 agent/loop 内核）

用法:
  yyc-ide agent "<任务>"     无头执行 Agent 闭环（规划→多文件编辑→终端→自愈）
  yyc-ide memory list        查看长期记忆
  yyc-ide sandbox probe      WASM 沙箱能力探测
  yyc-ide help               本帮助`);
}

// ── agent 命令 ──

async function runAgent(task: string): Promise<void> {
  const fs = new MemoryFilesystem(createDemoFiles());
  const runner = new AgentRunner({
    fs,
    llm: { available: () => false, complete: async () => "" }, // 无 LLM → PlanService fallbackPlan（规则式）
    executor: createDefaultExecutor({
      files: fs.files,
      failures: new Map([["src/pages/ColorContrastCard.tsx", "TS2304: Cannot find name 'undefinedVar'"]]),
    }),
    rules: buildMemoryContext().digest || undefined,
    onEvent: (e) => {
      console.log(`▸ [${e.phase}] ${e.detail}`);
    },
    confirmHighRisk: async (step) => {
      console.log(`⚠ 高危步骤放行（演示）: ${step.detail}`);
      return true;
    },
  });

  const report = await runner.run(task);

  console.log("\n── 运行报告 ──");
  console.log(`结果: ${report.success ? "✅ 成功" : "❌ 失败"} · 阶段: ${report.phase} · 步骤: ${report.steps.length} · 总尝试: ${report.totalAttempts}`);
  for (const s of report.steps.filter((x) => x.step.action === "edit")) {
    console.log(`  edit: ${s.step.target}`);
  }
  const changed = [...fs.files.entries()].filter(([f, src]) => createDemoFiles()[f] !== src);
  for (const [f, src] of changed) {
    console.log(`  changed: ${f} (${createDemoFiles()[f]?.length ?? 0} → ${src.length} chars)`);
  }
  console.log(`review: ${report.review.slice(0, 160)}`);
}

// ── 入口 ──

async function main(): Promise<void> {
  const { command, args } = parseArgs(process.argv.slice(2));
  switch (command) {
    case "agent": {
      const task = args.join(" ").trim() || PRESET_TASK;
      await runAgent(task);
      return;
    }
    case "memory": {
      const sub = args[0] ?? "list";
      if (sub === "add") {
        const text = args.slice(1).join(" ").trim();
        if (!text) { console.error("用法: yyc-ide memory add <内容>"); process.exitCode = 1; return; }
        addMemory("convention", text);
        console.log("已写入长期记忆:", text);
        return;
      }
      const items = listMemories("convention");
      console.log(`长期记忆 ${items.length} 条:`);
      for (const m of items) { console.log(`  - ${m.content}`); }
      return;
    }
    case "sandbox": {
      const cap = probeSandbox();
      console.log("WASM 沙箱能力探测:");
      console.log(`  WebGPU: ${cap.webgpu ? "✓" : "✗"}  WASM: ${cap.wasm ? "✓" : "✗"}  跨域隔离: ${cap.crossOriginIsolated ? "✓" : "✗"}`);
      console.log(`  推荐运行时: ${cap.runtime}`);
      for (const n of cap.notes) { console.log(`  注: ${n}`); }
      return;
    }
    default:
      printHelp();
  }
}

// 仅直接执行时运行 main（import 复用 parseArgs 等纯函数不触发副作用）
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((err) => {
    console.error("yyc-ide 错误:", err?.message ?? err);
    process.exitCode = 1;
  });
}
