/**
 * @file: types.ts
 * @description: YYC³ IDE · E2 Agent 闭环类型 —— 计划/步骤/补丁/执行结果/运行报告
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [types]
 * @trace_id: YYC3-dev-agent-20261007-001
 *
 * @brief: SWE-Agent 闭环四要素的数据契约：Plan → MultiFile Edit → Terminal → SelfHeal
 */

// ============================================================
//  计划
// ============================================================

export type PlanAction = "edit" | "terminal" | "verify" | "tool";
export type RiskLevel = "low" | "mid" | "high";

export interface McpToolStepSpec {
  /** MCP 服务器名 */
  server: string;
  /** 工具名（服务端命名空间内） */
  name: string;
  args: Record<string, unknown>;
}

export interface PlanStep {
  id: string;
  action: PlanAction;
  /** edit=目标文件；terminal/verify=命令或验证说明；tool=命名空间 id "server:tool" */
  target: string;
  detail: string;
  risk: RiskLevel;
  /** edit 步骤携带的补丁（LLM 产出或自愈产出） */
  patches?: Patch[];
  /** terminal 步骤的命令与参数 */
  command?: { cmd: string; args: string[] };
  /** tool 步骤的 MCP 调用规格（E3） */
  tool?: McpToolStepSpec;
}

export interface AgentPlan {
  taskId: string;
  task: string;
  steps: PlanStep[];
  createdAt: string;
  /** planner 来源：llm=模型结构化输出；fallback=离线启发式 */
  source: "llm" | "fallback";
}

// ============================================================
//  补丁与差异
// ============================================================

/** 精确替换补丁（SelfHeal 提示词契约：最小修复） */
export interface Patch {
  file: string;
  search: string;
  replace: string;
}

export interface FileDiff {
  file: string;
  added: number;
  removed: number;
  /** 统一 diff 片段（+/- 行） */
  hunks: string[];
  before: string;
  after: string;
}

// ============================================================
//  终端
// ============================================================

export interface TerminalResult {
  ok: boolean;
  output: string;
  exitCode: number;
  /** 白名单拒绝时为 true */
  blocked?: boolean;
  durationMs: number;
}

// ============================================================
//  运行状态与报告
// ============================================================

export type AgentRole = "orchestrator" | "coder" | "reviewer";
export type StepStatus = "pending" | "running" | "success" | "failed" | "healed" | "skipped";

export interface StepRunRecord {
  step: PlanStep;
  role: AgentRole;
  status: StepStatus;
  attempts: number;
  output: string;
  diffs?: FileDiff[];
  healTrace?: string[];
}

export type RunPhase = "idle" | "planning" | "executing" | "healing" | "reviewing" | "completed" | "failed";

export interface AgentRunReport {
  taskId: string;
  task: string;
  success: boolean;
  phase: RunPhase;
  steps: StepRunRecord[];
  totalAttempts: number;
  review: string;
  startedAt: string;
  finishedAt?: string;
}

// ============================================================
//  端口（内核与 UI/Electron 解耦的注入面）
// ============================================================

/** 文件系统端口：IDE FileStore 或内存实现注入 */
export interface FilesystemPort {
  readFile(path: string): Promise<string | null>;
  writeFile(path: string, content: string): Promise<void>;
  listFiles(): Promise<string[]>;
}

/** LLM 端口：四通道底座（智谱/DeepSeek/Ollama/WebGPU）或测试桩注入 */
export interface LlmPort {
  /** 单轮补全（system + user → 文本） */
  complete(system: string, user: string): Promise<string>;
  /** 是否可用（无 provider 时 runner 走 fallback 路径） */
  available(): boolean;
}

/** 终端执行端口：Electron IPC 或模拟器注入 */
export type TerminalExecutor = (cmd: string, args: string[]) => Promise<TerminalResult>;
