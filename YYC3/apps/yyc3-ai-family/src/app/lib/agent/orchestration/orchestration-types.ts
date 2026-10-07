/**
 * @file: orchestration-types.ts
 * @description: YYC³ Agent 闭环编排类型定义 · 对齐《电商运维场景多Agent编排核心协同框架》
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[types]
 *
 * @brief: 闭环编排层类型 — 事件分级、角色权限、统一上下文、决策轨迹、熔断、人机协同
 */

// ============================================================
// 事件接入（框架 §5.1 / §一）
// ============================================================

/** 事件等级（P0-P3，对齐框架分级标准） */
export type EventTier = "P0" | "P1" | "P2" | "P3";

/** 事件来源类型 */
export type OpsEventSource =
  | "monitor-alert"    // 监控告警
  | "schedule"         // 定时任务
  | "human-command"    // 人工指令
  | "system-event"     // 系统事件
  | "business-event";  // 业务事件

/** 标准化运维事件 */
export interface OpsEvent {
  id: string;
  type: string;               // 事件类型（如 payment_error_rate_surge）
  source: OpsEventSource;
  tier: EventTier;
  summary: string;            // 现象描述
  coreLink: boolean;          // 是否命中核心交易链路（下单/支付/库存）
  impactRatio: number;        // 影响面估算 0-1
  evidence: Record<string, unknown>;  // 证据（指标快照/日志样例/TraceID）
  links: string[];            // 关联链路
  occurredAt: number;
  fingerprint: string;        // 去重指纹（type+source+links）
}

/** 事件接入结果（去重判定） */
export interface IntakeResult {
  accepted: boolean;
  reason?: "duplicate-suppressed" | "filtered-low-value";
  event?: OpsEvent;
  suppressedCount?: number;   // 该指纹累计抑制次数
}

// ============================================================
// 角色权限（框架 §四 / §7）
// ============================================================

/** 权限等级（L0 只读 → L3 决策） */
export type PermissionTier = "L0" | "L1" | "L2" | "L3";

/** 工具分类（框架 §7.1） */
export type ToolCategory =
  | "monitoring"     // 监控观测（全员只读）
  | "logging"        // 日志分析（sentinel/thinker/master）
  | "analysis"       // 分析预测（prophet/thinker）
  | "config-query"   // 配置查询（master/bolero）
  | "execution"      // 执行操作（仅 bolero，L2）
  | "notification"   // 通知交互（navigator）
  | "documentation"; // 文档生成（creative）

/** 角色画像（对齐框架角色卡） */
export interface RoleProfile {
  agentId: string;
  displayName: string;
  duty: string;                       // 电商运维定位
  permissionTier: PermissionTier;
  toolCategories: ToolCategory[];     // 可用工具分类白名单
  boundary: string;                   // 不可越权边界（一句话）
}

// ============================================================
// 统一上下文（框架 §6）
// ============================================================

/** 上下文七段结构键 */
export type ContextSegment =
  | "event_info"       // 事件基础信息
  | "business_context" // 业务上下文
  | "task_context"     // 任务上下文
  | "role_contexts"    // 各角色执行上下文
  | "tool_calls"       // 工具调用记录
  | "decision_trace"   // 决策轨迹
  | "result_data";     // 最终结果数据

/** 上下文版本快照 */
export interface ContextVersion {
  version: number;
  at: number;
  mutatedBy: string;   // 变更方（agentId / "system" / "orchestrator"）
}

/** 只读片段视图（按需授权裁剪后） */
export type SegmentView = Partial<Record<ContextSegment, unknown>>;

// ============================================================
// 工具调用审计（框架 §7.3）
// ============================================================

/** 工具定义 */
export interface ToolSpec {
  name: string;
  category: ToolCategory;
  highRisk: boolean;          // 高危（执行类/资金相关）需二次鉴权令牌
  description: string;
}

/** 工具调用审计记录 */
export interface ToolCallRecord {
  id: string;
  caller: string;             // agentId
  toolName: string;
  args: Record<string, unknown>;
  result?: unknown;
  authorized: boolean;
  denialReason?: string;
  approvalToken?: string;     // 高危操作二次鉴权令牌
  startedAt: number;
  completedAt?: number;
}

// ============================================================
// 决策与风险（框架 §5.4 / §九）
// ============================================================

/** 风险等级 */
export type RiskLevel = "low" | "medium" | "high";

/** 人机协同分级（框架 §九） */
export type ApprovalLevel = "L1-suggest" | "L2-review" | "L3-auto";

/** 决策记录（decision_trace 单条） */
export interface DecisionRecord {
  id: string;
  phase: string;              // 决策发生阶段
  conclusion: string;         // 结论
  rationale: string;          // 依据
  riskLevel: RiskLevel;
  approvalLevel: ApprovalLevel;
  requireHumanTakeover: boolean;  // 强制人工接管
  decidedBy: string;          // 决策方（通常 meta-oracle）
  alternatives: string[];     // 备选方案
  at: number;
}

// ============================================================
// 熔断与韧性（框架 §八）
// ============================================================

/** 熔断等级 */
export type BreakerLevel = "none" | "light" | "medium" | "severe";

/** 熔断动作描述 */
export interface BreakerState {
  level: BreakerLevel;
  reason: string;
  pausedAgents: string[];     // 轻度：暂停的角色
  humanNotified: boolean;
  allDecisionsToHuman: boolean;   // 中度
  executionLocked: boolean;       // 重度
  triggeredAt: number;
}

// ============================================================
// 编排模式与场景（框架 §三 / §10）
// ============================================================

/** 四种编排模式 */
export type OrchestrationMode =
  | "hierarchical"   // 层级指挥（故障处置）
  | "parallel"       // 并行协作（巡检/容量评估）
  | "chain"          // 链式流转（工单/对账）
  | "negotiation";   // 自主协商（资源调度）

/** 场景子任务定义 */
export interface ScenarioStep {
  stepId: string;
  assignee: string;           // agentId
  description: string;
  category: ToolCategory;     // 声明的工具分类（网关授权依据）
  dependsOn: string[];        // 依赖的 stepId
  optional?: boolean;         // 允许失败不阻断
}

/** 场景模板（框架 §10） */
export interface ScenarioTemplate {
  id: string;
  name: string;
  mode: OrchestrationMode;
  matchKeywords: string[];
  matchTiers?: EventTier[];
  steps: ScenarioStep[];
  successCriteria: string;    // 效果校验标准描述
  verifyAssignee: string;     // 校验角色（通常 master）
}

// ============================================================
// 闭环执行（框架 §五 六阶段）
// ============================================================

/** 六个标准阶段 */
export type LoopPhase =
  | "intake"          // 1 事件触发与接入
  | "decompose"       // 2 任务分解与角色分派
  | "dispatch"        // 3 并行执行与中间同步
  | "decide"          // 4 结果聚合与综合决策
  | "execute-feedback"// 5 指令下发与执行反馈
  | "verify-archive"; // 6 效果校验与闭环归档

/** 子任务派发结果 */
export interface DispatchOutcome {
  stepId: string;
  assignee: string;
  ok: boolean;
  result?: unknown;
  error?: string;
  durationMs: number;
}

/** 闭环报告 */
export interface LoopReport {
  eventId: string;
  scenarioId: string;
  mode: OrchestrationMode;
  phases: Array<{ phase: LoopPhase; at: number; ok: boolean; note?: string }>;
  dispatches: DispatchOutcome[];
  decisions: DecisionRecord[];
  riskLevel: RiskLevel;
  approvalLevel: ApprovalLevel;
  pendingHumanApproval: boolean;    // L1/L2 待人工确认
  breaker: BreakerState;
  outcome: "closed" | "pending-human" | "aborted" | "failed";
  archived: boolean;
  startedAt: number;
  completedAt?: number;
}

// ============================================================
// 派发器抽象（生产接 AgentOrchestrator，测试接桩）
// ============================================================

/** 子任务派发器 */
export interface TaskDispatcher {
  dispatch(assignee: string, description: string, args: Record<string, unknown>): Promise<
    | { ok: true; result: unknown }
    | { ok: false; error: string }
  >;
}

/** 时钟抽象（可注入测试时钟） */
export type Clock = () => number;
