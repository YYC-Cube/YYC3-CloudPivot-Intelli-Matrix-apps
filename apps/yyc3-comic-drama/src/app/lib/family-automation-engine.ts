/**
 * @file: family-automation-engine.ts
 * @description: E3 家族自动化引擎 —— 时间/关键词/记忆三触发 → 家人动作（消息 + 可选播报），模板变量替换
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e3], [automation], [engine]
 * @trace_id: YYC3-aifamily-automation-engine-20261006-001
 *
 * @brief: 触发器→动作编排层；动作经 familyAutomationBus 桥接进 FamilyChat 消息流
 * @details:
 * - 存储：yyc3:comic-drama:automation:v1（规则数组 + 每规则 lastFiredDate 时间去重）
 * - 内置模板变量：{{时间}} {{家人}} {{记忆数}}（与 admin 变量中心同概念，跨应用同步为家族级演进）
 * - 调度：FamilyChat 挂载期 30s tick（离线补偿为后续项）
 */

import { EventEmitter } from "eventemitter3";
import { familyMemoryEngine } from "./family-memory-engine";

// ============================================================
// Types
// ============================================================

export type AutomationTriggerType = "time" | "keyword" | "memory";

export interface AutomationTrigger {
  type: AutomationTriggerType;
  /** time：每天 HH:MM（24h） */
  hhmm?: string;
  /** keyword：聊天消息包含（不区分大小写） */
  keyword?: string;
}

export interface AutomationRule {
  id: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  /** 执行动作的家人 id */
  actorId: string;
  /** 消息模板，支持 {{时间}} {{家人}} {{记忆数}} */
  template: string;
  /** 是否语音播报（E2 speak） */
  speak: boolean;
  /** time 规则当日去重 */
  lastFiredDate?: string;
  createdAt: number;
}

export interface FamilyAutomationEvent {
  type: "family-message";
  senderId: string;
  text: string;
  speak: boolean;
  ruleId: string;
}

// ============================================================
// Bus — 桥接引擎动作 → FamilyChat 消息流
// ============================================================

export class FamilyAutomationBus extends EventEmitter {
  emitAction(evt: FamilyAutomationEvent): void {
    this.emit("action", evt);
  }
}

export const familyAutomationBus = new FamilyAutomationBus();

// ============================================================
// Engine
// ============================================================

export interface AutomationEngineOptions {
  storageKey?: string;
  /** 时间源（测试注入） */
  now?: () => number;
  /** 记忆数变量来源（默认 E1 引擎） */
  memoryCount?: () => number;
  /** 动作出口（默认全局总线；测试注入收集器） */
  bus?: FamilyAutomationBus;
}

export class FamilyAutomationEngine {
  private storageKey: string;
  private now: () => number;
  private memoryCount: () => number;
  private bus: FamilyAutomationBus;

  constructor(options: AutomationEngineOptions = {}) {
    this.storageKey = options.storageKey ?? "yyc3:comic-drama:automation:v1";
    this.now = options.now ?? Date.now;
    this.memoryCount = options.memoryCount ?? (() => familyMemoryEngine.count());
    this.bus = options.bus ?? familyAutomationBus;
  }

  // ── CRUD ──

  list(): AutomationRule[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as AutomationRule[]) : [];
    } catch {
      return [];
    }
  }

  add(rule: Omit<AutomationRule, "id" | "createdAt" | "lastFiredDate">): AutomationRule {
    const all = this.list();
    const full: AutomationRule = {
      ...rule,
      id: `rule-${this.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: this.now(),
    };
    all.push(full);
    this.write(all);
    return full;
  }

  update(id: string, patch: Partial<Pick<AutomationRule, "enabled" | "template" | "speak" | "trigger" | "actorId">>): boolean {
    const all = this.list();
    const target = all.find((r) => r.id === id);
    if (!target) { return false; }
    Object.assign(target, patch);
    this.write(all);
    return true;
  }

  remove(id: string): boolean {
    const all = this.list();
    const next = all.filter((r) => r.id !== id);
    if (next.length === all.length) { return false; }
    this.write(next);
    return true;
  }

  private write(rules: AutomationRule[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(rules));
    } catch {
      // 降级为会话级
    }
  }

  // ── 模板变量 ──

  renderTemplate(template: string, actorName: string): string {
    const d = new Date(this.now());
    const time = `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
    return template
      .replace(/\{\{时间\}\}/g, time)
      .replace(/\{\{家人\}\}/g, actorName)
      .replace(/\{\{记忆数\}\}/g, String(this.memoryCount()));
  }

  // ── 触发评估 ──

  /** 时间规则：FamilyChat 30s tick 调用；每规则每日触发一次 */
  tick(memberNameOf: (id: string) => string): void {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    const d = new Date(this.now());
    const hhmm = `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
    const all = this.list();
    let changed = false;
    for (const rule of all) {
      if (!rule.enabled || rule.trigger.type !== "time" || !rule.trigger.hhmm) { continue; }
      if (rule.lastFiredDate === today) { continue; }
      if (hhmm >= rule.trigger.hhmm) {
        rule.lastFiredDate = today;
        changed = true;
        this.fire(rule, memberNameOf(rule.actorId));
      }
    }
    if (changed) { this.write(all); }
  }

  /** 关键词规则：聊天消息钩子 */
  onChatMessage(text: string, memberNameOf: (id: string) => string): void {
    const lower = (text ?? "").toLowerCase();
    if (!lower) { return; }
    for (const rule of this.list()) {
      if (!rule.enabled || rule.trigger.type !== "keyword" || !rule.trigger.keyword) { continue; }
      if (lower.includes(rule.trigger.keyword.toLowerCase())) {
        this.fire(rule, memberNameOf(rule.actorId));
      }
    }
  }

  /** 记忆规则：E1 capture 后钩子 */
  onMemoryCaptured(memberNameOf: (id: string) => string): void {
    for (const rule of this.list()) {
      if (!rule.enabled || rule.trigger.type !== "memory") { continue; }
      this.fire(rule, memberNameOf(rule.actorId));
    }
  }

  private fire(rule: AutomationRule, actorName: string): void {
    const text = this.renderTemplate(rule.template, actorName);
    this.bus.emitAction({
      type: "family-message",
      senderId: rule.actorId,
      text,
      speak: rule.speak,
      ruleId: rule.id,
    });
  }
}

/** 应用级默认实例 */
export const familyAutomationEngine = new FamilyAutomationEngine();
