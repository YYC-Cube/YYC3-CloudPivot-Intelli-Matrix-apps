/**
 * @file: index.ts
 * @description: YYC³ Agent 模块入口 · 注册所有内置 Agent
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-04-16
 * @updated: 2026-04-16
 * @status: active
 * @tags: [lib],[agent]
 */

export { AIAgent } from "./agent-base";
export { AgentOrchestrator, getAgentOrchestrator, resetAgentOrchestrator } from "./agent-orchestrator";

// ============================================================
// 闭环编排层（对齐《电商运维场景多Agent编排核心协同框架》v1.0）
// ============================================================
export * from "./orchestration/orchestration-types";
export {
  ROLE_PROFILES, getRoleProfile, listRoleProfiles, roleAllowsCategory, rolesForCategory,
} from "./orchestration/role-registry";
export {
  EventIntakeBus, getEventIntakeBus, resetEventIntakeBus, gradeEvent, fingerprintOf,
} from "./orchestration/event-bus";
export { UnifiedContext } from "./orchestration/unified-context";
export {
  ToolGateway, BUILTIN_TOOLS, getToolGateway, resetToolGateway,
} from "./orchestration/tool-gateway";
export type { AuthorizationResult, ToolExecutor } from "./orchestration/tool-gateway";
export {
  TimeoutError, withTimeout, withRetry, LoopDetector, CircuitBreaker, getCircuitBreaker, resetCircuitBreaker,
} from "./orchestration/resilience";
export type { RetryPolicy, BreakerSignals } from "./orchestration/resilience";
export {
  decideApprovalLevel, requireForcedTakeover, shouldEscalate, escalateLevel, ApprovalTracker,
} from "./orchestration/human-approval";
export type { ApprovalInput, ApprovalDecision, TakeoverInput, EventHistoryEntry, ScenarioMaturity } from "./orchestration/human-approval";
export {
  SCENARIO_TEMPLATES, matchScenario, getScenarioById,
  MARKETING_SCENARIO_TEMPLATES, matchMarketingScenario,
} from "./orchestration/scenario-templates";
export {
  ClosedLoopOrchestrator, createOrchestratorDispatcher, getClosedLoopOrchestrator, resetClosedLoopOrchestrator,
} from "./orchestration/closed-loop-orchestrator";
export type { ClosedLoopOptions } from "./orchestration/closed-loop-orchestrator";

export { NavigatorAgent } from "./agents/navigator-agent";
export { ThinkerAgent } from "./agents/thinker-agent";
export { ProphetAgent } from "./agents/prophet-agent";
export { BoleroAgent } from "./agents/bolero-agent";
export { MetaOracleAgent } from "./agents/meta-oracle-agent";
export { SentinelAgent } from "./agents/sentinel-agent";
export { MasterAgent } from "./agents/master-agent";
export { CreativeAgent } from "./agents/creative-agent";

import { getAgentOrchestrator } from "./agent-orchestrator";
import { NavigatorAgent } from "./agents/navigator-agent";
import { ThinkerAgent } from "./agents/thinker-agent";
import { ProphetAgent } from "./agents/prophet-agent";
import { BoleroAgent } from "./agents/bolero-agent";
import { MetaOracleAgent } from "./agents/meta-oracle-agent";
import { SentinelAgent } from "./agents/sentinel-agent";
import { MasterAgent } from "./agents/master-agent";
import { CreativeAgent } from "./agents/creative-agent";

/** 注册所有内置 Agent 到编排器 */
export function registerBuiltinAgents(): void {
  const orchestrator = getAgentOrchestrator();
  orchestrator.registerAgent(new NavigatorAgent());
  orchestrator.registerAgent(new ThinkerAgent());
  orchestrator.registerAgent(new ProphetAgent());
  orchestrator.registerAgent(new BoleroAgent());
  orchestrator.registerAgent(new MetaOracleAgent());
  orchestrator.registerAgent(new SentinelAgent());
  orchestrator.registerAgent(new MasterAgent());
  orchestrator.registerAgent(new CreativeAgent());
}
