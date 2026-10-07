/**
 * @file: index.ts
 * @description: YYC³ IDE · E2 Agent 闭环内核出口（与 UI 解耦，E4 CLI 复用位）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent]
 * @trace_id: YYC3-dev-agent-20261007-007
 */

export * from "./types.ts";
export { PlanService, buildFallbackPlan, enforceWhitelistOnTerminalSteps, PLANNER_SYSTEM_PROMPT } from "./plan-service.ts";
export {
  MultiFileEditor,
  MemoryFilesystem,
  computeDiff,
} from "./multi-file-editor.ts";
export {
  checkCommand,
  AGENT_ALLOWED_COMMANDS,
  createElectronExecutor,
  createSimulatedExecutor,
  createDefaultExecutor,
} from "./terminal-bridge.ts";
export {
  SelfHealEngine,
  markerRemovalHealer,
  needsHeal,
  MAX_HEAL_ATTEMPTS,
  SELF_HEAL_SYSTEM_PROMPT,
} from "./self-heal.ts";
export { AgentRunner, type RunnerEvent, type RunnerOptions, type McpInvoker } from "./agent-runner.ts";
