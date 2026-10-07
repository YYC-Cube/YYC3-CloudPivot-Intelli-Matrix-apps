/**
 * @file: unified-context.ts
 * @description: 统一上下文管理器 · 七段结构、版本控制、按需授权（框架 §6）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[context]
 *
 * @brief: 全链路统一上下文 — 只追加、带版本、按角色裁剪读取、闭环归档
 */

import type {
  Clock,
  ContextSegment,
  ContextVersion,
  DecisionRecord,
  OpsEvent,
  SegmentView,
  ToolCallRecord,
} from "./orchestration-types";
import { getRoleProfile } from "./role-registry";

// ============================================================
// 上下文内部存储
// ============================================================

interface ContextStore {
  event_info: OpsEvent;
  business_context: Record<string, unknown>;
  task_context: Record<string, unknown>;
  role_contexts: Record<string, unknown>;        // agentId → 输出（只追加数组）
  tool_calls: ToolCallRecord[];
  decision_trace: DecisionRecord[];
  result_data: Record<string, unknown>;
}

/** 各角色可读片段（框架 §6.2 按需授权：基础信息全局可读，他人角色上下文不可读） */
const GLOBAL_SEGMENTS: ContextSegment[] = ["event_info", "result_data"];

export class UnifiedContext {
  readonly eventId: string;
  private readonly store: ContextStore;
  private readonly clock: Clock;
  private _version = 0;
  private readonly history: ContextVersion[] = [];
  private _archived = false;

  constructor(event: OpsEvent, options?: { clock?: Clock }) {
    this.eventId = event.id;
    this.clock = options?.clock ?? (() => Date.now());
    this.store = {
      event_info: event,
      business_context: {},
      task_context: {},
      role_contexts: {},
      tool_calls: [],
      decision_trace: [],
      result_data: {},
    };
  }

  // ========== 版本控制（§6.2 版本号） ==========

  get version(): number {
    return this._version;
  }

  get archived(): boolean {
    return this._archived;
  }

  getVersionHistory(): ContextVersion[] {
    return [...this.history];
  }

  private commit(mutation: (store: ContextStore) => void, mutatedBy: string): void {
    if (this._archived) {
      throw new Error("context archived: read-only after closure (§6.3 归档)");
    }
    mutation(this.store);
    this._version += 1;
    this.history.push({ version: this._version, at: this.clock(), mutatedBy });
  }

  // ========== 写入（只追加语义，§6.2） ==========

  /** 初始化任务上下文（编排器专用） */
  initTaskContext(task: Record<string, unknown>): void {
    this.commit((s) => {
      s.task_context = { ...s.task_context, ...task };
    }, "orchestrator");
  }

  /** 写入业务上下文（编排器专用） */
  setBusinessContext(patch: Record<string, unknown>): void {
    this.commit((s) => {
      s.business_context = { ...s.business_context, ...patch };
    }, "orchestrator");
  }

  /** 角色输出：仅追加自身，不修改他人（§6.2 增量写入） */
  appendRoleOutput(agentId: string, output: unknown): void {
    this.commit((s) => {
      const bucket = s.role_contexts[agentId];
      if (Array.isArray(bucket)) {
        bucket.push({ at: this.clock(), output });
      } else {
        s.role_contexts[agentId] = [{ at: this.clock(), output }];
      }
    }, agentId);
  }

  /** 工具调用审计记录 */
  recordToolCall(record: ToolCallRecord): void {
    this.commit((s) => {
      s.tool_calls.push(record);
    }, record.caller);
  }

  /** 决策轨迹记录 */
  recordDecision(record: DecisionRecord): void {
    this.commit((s) => {
      s.decision_trace.push(record);
    }, record.decidedBy);
  }

  /** 最终结果数据（闭环阶段写入） */
  setResultData(patch: Record<string, unknown>): void {
    this.commit((s) => {
      s.result_data = { ...s.result_data, ...patch };
    }, "orchestrator");
  }

  // ========== 读取（按需授权，§6.2） ==========

  /**
   * 按角色读取片段视图：
   * - meta-oracle（L3 编排）：全量可读
   * - 其他角色：全局片段 + 自身 role_contexts + 任务状态摘要
   * - 未知角色：仅全局片段
   */
  read(agentId: string, segments?: ContextSegment[]): SegmentView {
    const profile = getRoleProfile(agentId);
    const wants = segments ?? [
      "event_info", "business_context", "task_context", "role_contexts", "tool_calls", "decision_trace", "result_data",
    ];
    const view: SegmentView = {};

    for (const seg of wants) {
      if (this.canRead(agentId, seg, profile?.permissionTier)) {
        view[seg] = this.readSegment(seg, agentId);
      }
    }
    return view;
  }

  private canRead(agentId: string, segment: ContextSegment, tier?: string): boolean {
    if (tier === "L3") {return true;}                      // 编排总控全量
    if (GLOBAL_SEGMENTS.includes(segment)) {return true;} // 基础信息全局可读
    if (segment === "role_contexts") {return true;}        // 经裁剪后仅见自身
    if (segment === "task_context") {return true;}         // 任务状态全局可读（摘要）
    return false;                                          // tool_calls / decision_trace / business_context 仅编排层
  }

  private readSegment(segment: ContextSegment, agentId: string): unknown {
    if (segment === "role_contexts") {
      const profile = getRoleProfile(agentId);
      if (profile?.permissionTier === "L3") {return { ...this.store.role_contexts };}
      return { [agentId]: this.store.role_contexts[agentId] ?? [] };  // 仅自身片段
    }
    if (segment === "task_context") {
      const profile = getRoleProfile(agentId);
      if (profile?.permissionTier === "L3") {return { ...this.store.task_context };}
      return { status: this.store.task_context["status"] ?? "unknown" };  // 非编排层仅状态摘要
    }
    return (this.store as unknown as Record<ContextSegment, unknown>)[segment];
  }

  // ========== 归档（§6.3 生命周期） ==========

  /** 闭环归档：冻结写入，返回全量快照 */
  archive(): SegmentView {
    if (!this._archived) {
      this._archived = true;
    }
    return this.read("meta-oracle");
  }
}
