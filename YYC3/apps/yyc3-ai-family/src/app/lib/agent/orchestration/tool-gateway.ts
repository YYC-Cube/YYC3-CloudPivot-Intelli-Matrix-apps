/**
 * @file: tool-gateway.ts
 * @description: 工具调用网关 · L0-L3 权限分级、白名单鉴权、全量审计（框架 §7）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[gateway],[audit]
 *
 * @brief: 所有工具调用唯一入口 — 先鉴权、后执行、全留痕，高危操作二次鉴权
 */

import type { Clock, ToolCallRecord, ToolSpec } from "./orchestration-types";
import { roleAllowsCategory } from "./role-registry";

// ============================================================
// 内置工具目录（对齐框架 §7.1，可按需注册扩展）
// ============================================================

export const BUILTIN_TOOLS: ToolSpec[] = [
  { name: "metrics_query",   category: "monitoring",    highRisk: false, description: "指标查询" },
  { name: "topology_view",   category: "monitoring",    highRisk: false, description: "拓扑查看" },
  { name: "log_search",      category: "logging",       highRisk: false, description: "日志检索" },
  { name: "trace_query",     category: "logging",       highRisk: false, description: "链路追踪" },
  { name: "trend_forecast",  category: "analysis",      highRisk: false, description: "时序预测" },
  { name: "rca_analyze",     category: "analysis",      highRisk: false, description: "根因分析" },
  { name: "config_read",     category: "config-query",  highRisk: false, description: "配置读取" },
  { name: "config_diff",     category: "config-query",  highRisk: false, description: "版本对比" },
  { name: "scale_execute",   category: "execution",     highRisk: true,  description: "扩缩容执行" },
  { name: "traffic_switch",  category: "execution",     highRisk: true,  description: "流量切换" },
  { name: "config_rollback", category: "execution",     highRisk: true,  description: "配置回滚" },
  { name: "notify_push",     category: "notification",  highRisk: false, description: "告警推送" },
  { name: "ticket_sync",     category: "notification",  highRisk: false, description: "工单同步" },
  { name: "report_generate", category: "documentation", highRisk: false, description: "报告生成" },
  { name: "kb_write",        category: "documentation", highRisk: false, description: "知识库写入" },
];

/** 鉴权结果 */
export interface AuthorizationResult {
  authorized: boolean;
  denialReason?: string;
}

/** 执行器抽象（生产对接 MCP/AgentOrchestrator，测试接桩） */
export type ToolExecutor = (
  toolName: string,
  args: Record<string, unknown>,
) => Promise<unknown>;

export class ToolGateway {
  private readonly tools = new Map<string, ToolSpec>();
  private auditLog: ToolCallRecord[] = [];
  private readonly clock: Clock;
  private counter = 0;

  constructor(options?: { tools?: ToolSpec[]; clock?: Clock }) {
    for (const tool of options?.tools ?? BUILTIN_TOOLS) {
      this.tools.set(tool.name, tool);
    }
    this.clock = options?.clock ?? (() => Date.now());
  }

  // ========== 注册与查询 ==========

  registerTool(spec: ToolSpec): void {
    this.tools.set(spec.name, spec);
  }

  getToolSpec(toolName: string): ToolSpec | undefined {
    return this.tools.get(toolName);
  }

  listTools(): ToolSpec[] {
    return Array.from(this.tools.values());
  }

  // ========== 鉴权（§7.1 白名单 + §7.2 分级 + §7.3 高危二次鉴权） ==========

  /** 静态鉴权：工具存在性 + 角色分类白名单 + 高危令牌 */
  authorize(
    caller: string,
    toolName: string,
    approvalToken?: string,
  ): AuthorizationResult {
    const spec = this.tools.get(toolName);
    if (!spec) {
      return { authorized: false, denialReason: `unknown tool: ${toolName}` };
    }
    if (!roleAllowsCategory(caller, spec.category)) {
      return { authorized: false, denialReason: `${caller} not allowed category ${spec.category} (tool ${toolName})` };
    }
    if (spec.highRisk && !approvalToken) {
      return { authorized: false, denialReason: `high-risk tool ${toolName} requires approval token (二次鉴权)` };
    }
    return { authorized: true };
  }

  // ========== 调用（鉴权 → 执行 → 审计） ==========

  /** 经网关调用工具：拒绝时记录审计并抛错 */
  async call(
    caller: string,
    toolName: string,
    args: Record<string, unknown>,
    options?: { approvalToken?: string; executor?: ToolExecutor },
  ): Promise<unknown> {
    const startedAt = this.clock();
    const verdict = this.authorize(caller, toolName, options?.approvalToken);

    if (!verdict.authorized) {
      this.record({ caller, toolName, args, authorized: false, denialReason: verdict.denialReason, startedAt });
      throw new Error(`tool-gateway denied: ${verdict.denialReason}`);
    }

    const executor: ToolExecutor = options?.executor ?? (() => Promise.resolve(null));
    let result: unknown;
    try {
      result = await executor(toolName, args);
    } catch (err: unknown) {
      this.record({ caller, toolName, args, authorized: true, startedAt, failure: (err as Error).message });
      throw err;
    }
    this.record({ caller, toolName, args, authorized: true, startedAt, result });
    return result;
  }

  private record(input: {
    caller: string;
    toolName: string;
    args: Record<string, unknown>;
    authorized: boolean;
    startedAt: number;
    result?: unknown;
    denialReason?: string;
    failure?: string;
  }): void {
    const record: ToolCallRecord = {
      id: `tc-${++this.counter}-${input.startedAt}`,
      caller: input.caller,
      toolName: input.toolName,
      args: input.args,
      result: input.result ?? (input.failure ? { error: input.failure } : undefined),
      authorized: input.authorized,
      denialReason: input.denialReason,
      startedAt: input.startedAt,
      completedAt: this.clock(),
    };
    this.auditLog.push(record);
  }

  // ========== 审计（§7.3 全量记录、可回放） ==========

  getAuditLog(): ToolCallRecord[] {
    return [...this.auditLog];
  }

  getAuditLogFor(caller: string): ToolCallRecord[] {
    return this.auditLog.filter((r) => r.caller === caller);
  }
}

// ============================================================
// 工厂与重置
// ============================================================

let _gateway: ToolGateway | null = null;

export function getToolGateway(): ToolGateway {
  if (!_gateway) {
    _gateway = new ToolGateway();
  }
  return _gateway;
}

export function resetToolGateway(): void {
  _gateway = null;
}
