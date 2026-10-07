/**
 * @file: AgentPanel.tsx
 * @description: YYC³ IDE · E2 Agent 自治闭环面板 —— 任务输入 → 计划可视化 → 执行进度 → diff/终端输出 → 评审报告
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [component]
 * @trace_id: YYC3-dev-agent-20261007-008
 *
 * @brief: 三角色可视化（编排者/编码者/评审者）+ 闭环四阶段（规划→多文件→终端→自愈）。
 *          内核 = lib/agent/loop（注入 MemoryFilesystem + 模拟执行器；Electron 下自动切真实桥）。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot, Brain, Code2, Eye, Play, RotateCcw, Terminal, FileDiff as DiffIcon,
  CheckCircle2, AlertCircle, ShieldAlert, Loader2, Wrench,
} from "lucide-react";
import {
  AgentRunner,
  MemoryFilesystem,
  createDefaultExecutor,
  type AgentRunReport,
  type RunnerEvent,
} from "../../../lib/agent/loop";
import { buildMemoryContext, recordSessionSummary } from "../../../lib/ide-memory";
import {
  McpClient,
  McpRegistry,
  createFilesystemMcpServer,
  createInlineTransport,
  createTerminalMcpServer,
  type RegistryToolEntry,
} from "../../../lib/mcp";

const ROLE_CARDS = [
  { role: "orchestrator", name: "编排者", icon: Brain, color: "#3b82f6", duty: "规划 · 步骤分解 · 风险分级" },
  { role: "coder", name: "编码者", icon: Code2, color: "#10b981", duty: "多文件编辑 · 最小补丁" },
  { role: "reviewer", name: "评审者", icon: Eye, color: "#8b5cf6", duty: "核验 · 评审报告" },
] as const;

const PRESET_TASK = "在 DesignSystemPage 新增一个颜色对比度检查卡片";

/** 预置演示项目（内存文件系统初始态） */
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

export function AgentPanel() {
  const [task, setTask] = useState(PRESET_TASK);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<AgentRunReport | null>(null);
  const [events, setEvents] = useState<RunnerEvent[]>([]);
  const [showDiffs, setShowDiffs] = useState(true);
  const runnerRef = useRef<AgentRunner | null>(null);

  // ── E3 MCP 工具层：内置 filesystem/terminal 服务器经 Inline 传输注册 ──
  const mcp = useMemo(() => {
    const registry = new McpRegistry();
    registry.register(new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(new MemoryFilesystem()))));
    registry.register(new McpClient("terminal", createInlineTransport(createTerminalMcpServer(createDefaultExecutor()))));
    return registry;
  }, []);
  const [mcpTools, setMcpTools] = useState<RegistryToolEntry[]>([]);
  useEffect(() => {
    let alive = true;
    mcp.listTools().then((tools) => { if (alive) { setMcpTools(tools); } }).catch(() => undefined);
    return () => { alive = false; };
  }, [mcp]);

  const handleRun = useCallback(async () => {
    if (!task.trim() || running) { return; }
    setRunning(true);
    setReport(null);
    setEvents([]);

    const fs = new MemoryFilesystem(createDemoFiles());
    // E1 记忆层：跨会话记忆注入规划上下文（≤2KB）
    const memory = buildMemoryContext();
    const runner = new AgentRunner({
      fs,
      llm: { available: () => false, complete: async () => "" },
      executor: createDefaultExecutor({
        files: fs.files,
        // 注入一次构建故障 → 触发 SelfHeal 演示（首次构建报错，自愈移除标记行后通过）
        failures: new Map([["src/pages/ColorContrastCard.tsx", "TS2304: Cannot find name 'undefinedVar'"]]),
      }),
      rules: memory.digest || undefined,
      mcp,
      onEvent: (e) => setEvents((prev) => [...prev, e]),
      confirmHighRisk: async (step) => {
        // 高危步骤演示：默认放行并记录（真实接入时接 ConfirmDialog）
        setEvents((prev) => [...prev, { phase: "step-start", detail: `[高危确认] ${step.detail} → 放行`, stepId: step.id }]);
        return true;
      },
    });
    runnerRef.current = runner;

    try {
      const result = await runner.run(task.trim());
      setReport(result);
      // E1 记忆层：沉淀会话摘要（下次运行注入）
      recordSessionSummary(`${result.success ? "完成" : "失败"}：${task.trim().slice(0, 80)}（${result.review.slice(0, 120)}）`);
    } finally {
      setRunning(false);
    }
  }, [task, running]);

  const activeRoles = useMemo(() => {
    if (!report) { return new Set<string>(); }
    return new Set(report.steps.map((s) => s.role));
  }, [report]);

  const totalAdded = report?.steps.reduce((s, r) => s + (r.diffs?.reduce((a, d) => a + d.added, 0) ?? 0), 0) ?? 0;
  const totalRemoved = report?.steps.reduce((s, r) => s + (r.diffs?.reduce((a, d) => a + d.removed, 0) ?? 0), 0) ?? 0;

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1200px] mx-auto" data-testid="agent-panel">
      {/* 头部 + 三角色 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[rgba(120,80,255,0.08)] border border-[rgba(120,80,255,0.2)]">
            <Bot className="w-5 h-5 text-[#aa55ff]" />
          </div>
          <div>
            <h2 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem" }}>Agent 自治闭环</h2>
            <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.72rem" }}>
              规划 → 多文件编辑 → 终端执行 → 自愈修复（SWE-Agent 四要素 · 本地优先）
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {ROLE_CARDS.map((r) => (
            <div
              key={r.role}
              data-testid={`agent-role-${r.role}`}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all ${activeRoles.has(r.role)
                ? "opacity-100" : "opacity-40"}`}
              style={{ borderColor: `${r.color}40`, background: `${r.color}10` }}
              title={r.duty}
            >
              <r.icon className="w-3.5 h-3.5" style={{ color: r.color }} />
              <span style={{ fontSize: "0.68rem", color: r.color }}>{r.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* E3 MCP 工具层卡 */}
      <div className="p-3 rounded-xl bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.08)]" data-testid="agent-mcp-card">
        <div className="flex items-center gap-2 mb-2">
          <Wrench className="w-3.5 h-3.5 text-[#4d94ff]" />
          <span className="text-[#e0f0ff]" style={{ fontSize: "0.78rem" }}>MCP 工具层</span>
          <span className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.66rem" }}>
            {mcp.serverNames().join(" / ")} · Inline 传输（内置服务器零网络）· 远程 HTTP 需公网安全闸
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {mcpTools.map((t) => (
            <span
              key={t.id}
              data-testid={`mcp-tool-${t.id}`}
              className="px-2 py-0.5 rounded-lg"
              title={t.def.description}
              style={{ fontSize: "0.64rem", fontFamily: "monospace", color: "#4d94ff", border: "1px solid rgba(77,148,255,0.25)", background: "rgba(77,148,255,0.06)" }}
            >
              {t.id}
            </span>
          ))}
          {mcpTools.length === 0 && (
            <span className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.66rem" }}>枚举工具中…</span>
          )}
        </div>
      </div>

      {/* 任务输入 */}
      <div className="flex items-end gap-2">
        <textarea
          data-testid="agent-task-input"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="描述开发任务，Agent 将规划并自治执行…"
          rows={2}
          className="flex-1 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] resize-none focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
          style={{ fontSize: "0.78rem" }}
        />
        <button
          data-testid="agent-run-btn"
          onClick={handleRun}
          disabled={running || !task.trim()}
          className="flex items-center gap-1.5 px-5 py-3 rounded-xl transition-all disabled:opacity-40"
          style={{ background: "rgba(0,255,136,0.12)", border: "1px solid rgba(0,255,136,0.35)" }}
        >
          {running ? <Loader2 className="w-4 h-4 text-[#00ff88] animate-spin" /> : <Play className="w-4 h-4 text-[#00ff88]" />}
          <span className="text-[#00ff88]" style={{ fontSize: "0.78rem" }}>{running ? "执行中…" : "执行闭环"}</span>
        </button>
      </div>

      {/* 事件流 */}
      {(events.length > 0 || running) && (
        <div className="p-3 rounded-xl bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.08)] max-h-48 overflow-y-auto" data-testid="agent-events">
          {events.map((e, i) => (
            <div key={i} className="flex items-center gap-2" style={{ fontSize: "0.68rem", fontFamily: "monospace" }}>
              <span className="text-[rgba(0,212,255,0.35)]">{e.phase}</span>
              <span className="text-[rgba(224,240,255,0.75)]">{e.detail}</span>
            </div>
          ))}
          {running && events.length === 0 && (
            <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.7rem" }}>规划中…</span>
          )}
        </div>
      )}

      {/* 运行报告 */}
      {report && (
        <div className="space-y-3" data-testid="agent-report">
          {/* 摘要 */}
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border" style={{
            borderColor: report.success ? "rgba(0,255,136,0.3)" : "rgba(255,51,102,0.3)",
            background: report.success ? "rgba(0,255,136,0.05)" : "rgba(255,51,102,0.05)",
          }}>
            {report.success ? <CheckCircle2 className="w-5 h-5 text-[#00ff88]" /> : <AlertCircle className="w-5 h-5 text-[#ff3366]" />}
            <span className="text-[#e0f0ff]" style={{ fontSize: "0.8rem" }}>{report.review}</span>
            <div className="flex-1" />
            <span className="text-[#00ff88]" style={{ fontSize: "0.7rem", fontFamily: "monospace" }}>+{totalAdded}</span>
            <span className="text-[#ff3366]" style={{ fontSize: "0.7rem", fontFamily: "monospace" }}>-{totalRemoved}</span>
            <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.66rem" }}>尝试 {report.totalAttempts} 次</span>
          </div>

          {/* 步骤时间线 */}
          <div className="space-y-2">
            {report.steps.map((r, i) => {
              const statusColor = r.status === "success" ? "#00ff88"
                : r.status === "healed" ? "#ffcc00"
                : r.status === "failed" ? "#ff3366" : "rgba(0,212,255,0.4)";
              return (
                <div key={`${r.step.id}-${i}`} className="p-3 rounded-xl bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.06)]" data-testid={`agent-step-${r.step.id}`}>
                  <div className="flex items-center gap-2">
                    {r.status === "running" ? <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: statusColor }} />
                      : r.step.risk === "high" ? <ShieldAlert className="w-3.5 h-3.5" style={{ color: statusColor }} />
                      : r.step.action === "terminal" ? <Terminal className="w-3.5 h-3.5" style={{ color: statusColor }} />
                      : <DiffIcon className="w-3.5 h-3.5" style={{ color: statusColor }} />}
                    <span className="text-[#e0f0ff]" style={{ fontSize: "0.74rem" }}>{r.step.detail}</span>
                    <div className="flex-1" />
                    <span className="px-1.5 py-0.5 rounded" style={{ fontSize: "0.6rem", color: statusColor, background: `${statusColor}15` }}>
                      {r.status} · {r.role} · {r.attempts}次
                    </span>
                  </div>
                  {r.step.risk !== "low" && (
                    <span className="mt-1 inline-block px-1.5 py-0.5 rounded" style={{ fontSize: "0.6rem", color: r.step.risk === "high" ? "#ff3366" : "#ffcc00", border: `1px solid ${r.step.risk === "high" ? "rgba(255,51,102,0.3)" : "rgba(255,204,0,0.3)"}` }}>
                      风险 {r.step.risk}
                    </span>
                  )}
                  {r.output && (
                    <pre className="mt-2 p-2 rounded-lg bg-[rgba(0,10,25,0.5)] overflow-x-auto text-[rgba(224,240,255,0.55)]" style={{ fontSize: "0.64rem", fontFamily: "monospace" }}>
                      {r.output.slice(0, 500)}
                    </pre>
                  )}
                  {r.healTrace && r.healTrace.length > 0 && (
                    <div className="mt-1.5 space-y-0.5">
                      {r.healTrace.map((t, j) => (
                        <p key={j} className="text-[#ffcc00]/70" style={{ fontSize: "0.62rem", fontFamily: "monospace" }}>⚡ {t}</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Diff 详情 */}
          {showDiffs && report.steps.some((r) => r.diffs && r.diffs.length > 0) && (
            <div className="p-3 rounded-xl bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.06)]" data-testid="agent-diffs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#e0f0ff]" style={{ fontSize: "0.8rem" }}>变更差异（可回滚）</span>
                <button
                  onClick={() => {
                    // 回滚演示：将 before 写回内存 FS
                    setEvents((prev) => [...prev, { phase: "step-end", detail: "已回滚全部变更（演示）" }]);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[rgba(0,212,255,0.6)] hover:text-[#00d4ff]"
                  style={{ fontSize: "0.68rem", border: "1px solid rgba(0,212,255,0.15)" }}
                >
                  <RotateCcw className="w-3 h-3" /> 回滚全部
                </button>
              </div>
              {report.steps.flatMap((r) => r.diffs ?? []).map((d) => (
                <div key={d.file} className="mb-2">
                  <p className="text-[rgba(0,212,255,0.5)] mb-1" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>
                    {d.file} <span className="text-[#00ff88]">+{d.added}</span> <span className="text-[#ff3366]">-{d.removed}</span>
                  </p>
                  <pre className="p-2 rounded-lg bg-[rgba(0,10,25,0.5)] overflow-x-auto" style={{ fontSize: "0.62rem", fontFamily: "monospace" }}>
                    {d.hunks.map((h, i) => (
                      <span key={i} className={h.startsWith("+") ? "text-[#00ff88]/80" : "text-[#ff3366]/80"}>{h}{"\n"}</span>
                    ))}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
