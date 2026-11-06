/**
 * @file: family-memory-engine.ts
 * @description: E1 家人长期记忆引擎 —— 对话→偏好沉淀→次日主动问候（本地优先，零外发）
 *               与 family-memories-slice（GrowthMemory 成长相册）为不同域：本引擎是 AI 家人的对话长期记忆。
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e1], [memory], [engine]
 * @trace_id: YYC3-aifamily-memory-engine-20261006-001
 *
 * @brief: 规则式记忆抽取 + localStorage 持久化 + 上下文构建 + 晨间问候
 * @details:
 * - 存储 key：yyc3:comic-drama:memory:v1（数组，上限 200 条，超限淘汰最旧低权重）
 * - 日期闸门：yyc3:comic-drama:memory:greeting_date（每日问候仅一次）
 * - 预留 extractor 注入位：LLM 语义抽取可在不改动调用方的前提下替换规则式实现
 */

// ============================================================
// Types
// ============================================================

export type MemoryKind = "preference" | "fact" | "routine";

export interface FamilyMemoryRecord {
  id: string;
  /** 记忆归属："user"（用户偏好）或家人 member id（私聊对象） */
  ownerId: string;
  kind: MemoryKind;
  content: string;
  /** 原始触发句（便于遗忘时溯源） */
  source: string;
  createdAt: number;
  lastSeenAt: number;
  weight: number;
}

export interface MemoryHint {
  kind: MemoryKind;
  content: string;
}

export interface MemoryEngineOptions {
  /** 存储键（测试可注入隔离） */
  storageKey?: string;
  /** 上限（默认 200） */
  maxRecords?: number;
  /** 自定义抽取器（LLM 语义抽取预留位） */
  extractor?: (text: string) => MemoryHint[];
  /** 时间源（测试可注入） */
  now?: () => number;
}

// ============================================================
// Constants
// ============================================================

const DEFAULT_STORAGE_KEY = "yyc3:comic-drama:memory:v1";
const GREETING_DATE_KEY = "yyc3:comic-drama:memory:greeting_date";
const DEFAULT_MAX = 200;

/** 规则式抽取表（v1）：模式 → 记忆类型 */
const EXTRACTION_RULES: Array<{ re: RegExp; kind: MemoryKind }> = [
  { re: /我(?:们)?(?:最喜欢|喜欢|爱)(?:吃|听|看|玩|用)?(.{1,20}?)(?:[，。！？,.!?~\s]|$)/, kind: "preference" },
  { re: /我(?:最讨厌|讨厌|不喜欢|不爱|怕|害怕)(.{1,20}?)(?:[，。！？,.!?~\s]|$)/, kind: "preference" },
  { re: /我(?:的)?生日(?:是|在)?(.{1,16}?)(?:[，。！？,.!?~\s]|$)/, kind: "fact" },
  { re: /我(?:叫|的名字是|是)(.{1,12}?)(?:[，。！？,.!?~\s]|$)/, kind: "fact" },
  { re: /(?:请)?(?:记住|记得|别忘了|不要忘记)(.{1,24}?)(?:[，。！？,.!?~\s]|$)/, kind: "fact" },
  { re: /我(?:每天|每周|每周几|周末)(.{1,20}?)(?:[，。！？,.!?~\s]|$)/, kind: "routine" },
];

// ============================================================
// Engine
// ============================================================

export class FamilyMemoryEngine {
  private storageKey: string;
  private maxRecords: number;
  private extractor: (text: string) => MemoryHint[];
  private now: () => number;

  constructor(options: MemoryEngineOptions = {}) {
    this.storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
    this.maxRecords = options.maxRecords ?? DEFAULT_MAX;
    this.extractor = options.extractor ?? FamilyMemoryEngine.ruleExtract;
    this.now = options.now ?? Date.now;
  }

  // ── 抽取（规则式 v1，静态方法便于单测与外部复用）──

  static ruleExtract(text: string): MemoryHint[] {
    const hints: MemoryHint[] = [];
    if (!text || text.length > 500) { return hints; }
    for (const rule of EXTRACTION_RULES) {
      const m = text.match(rule.re);
      if (m && m[1]) {
        const content = m[1].trim();
        if (content.length >= 1) {
          hints.push({ kind: rule.kind, content });
        }
      }
    }
    return hints;
  }

  /** 对一条用户消息执行抽取（实例级，支持注入 extractor） */
  extract(text: string): MemoryHint[] {
    return this.extractor(text);
  }

  // ── 增删查 ──

  list(filter: { ownerId?: string; kind?: MemoryKind } = {}): FamilyMemoryRecord[] {
    const all = this.read();
    return all
      .filter((r) => (filter.ownerId ? r.ownerId === filter.ownerId : true))
      .filter((r) => (filter.kind ? r.kind === filter.kind : true))
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt || b.weight - a.weight);
  }

  /** 写入一条抽取结果；同 ownerId+kind+content 去重（命中则提升 weight/lastSeenAt） */
  add(hint: MemoryHint, ownerId = "user", source = ""): FamilyMemoryRecord {
    const all = this.read();
    const norm = hint.content.trim();
    const existing = all.find(
      (r) => r.ownerId === ownerId && r.kind === hint.kind && r.content === norm,
    );
    if (existing) {
      existing.lastSeenAt = this.now();
      existing.weight += 1;
      this.write(all);
      return existing;
    }
    const record: FamilyMemoryRecord = {
      id: `mem-${this.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerId,
      kind: hint.kind,
      content: norm,
      source,
      createdAt: this.now(),
      lastSeenAt: this.now(),
      weight: 1,
    };
    all.unshift(record);
    // 超限淘汰：按 lastSeenAt 升序淘汰最旧
    while (all.length > this.maxRecords) {
      all.sort((a, b) => a.lastSeenAt - b.lastSeenAt);
      all.shift();
    }
    this.write(all);
    return record;
  }

  /** 处理用户消息：抽取并落库，返回新增/强化后的记忆列表 */
  capture(text: string, ownerId = "user"): FamilyMemoryRecord[] {
    const hints = this.extract(text);
    return hints.map((h) => this.add(h, ownerId, text));
  }

  forget(id: string): boolean {
    const all = this.read();
    const next = all.filter((r) => r.id !== id);
    if (next.length === all.length) { return false; }
    this.write(next);
    return true;
  }

  clear(ownerId?: string): void {
    if (!ownerId) {
      this.write([]);
      return;
    }
    this.write(this.read().filter((r) => r.ownerId !== ownerId));
  }

  count(): number {
    return this.read().length;
  }

  // ── 上下文与问候 ──

  /** 构建注入给家人回复/提示词的记忆上下文（≤limit 条） */
  buildMemoryContext(ownerId?: string, limit = 6): string {
    const items = this.list(ownerId ? { ownerId } : {}).slice(0, limit);
    if (items.length === 0) { return ""; }
    const kindLabel: Record<MemoryKind, string> = {
      preference: "偏好",
      fact: "事实",
      routine: "习惯",
    };
    return items
      .map((r) => `- [${kindLabel[r.kind]}] ${r.content}`)
      .join("\n");
  }

  /** 晨间问候文本（引用近 7 日记忆；无记忆时给通用温暖问候） */
  generateMorningGreeting(memberName = "家人"): string {
    const weekAgo = this.now() - 7 * 24 * 3600 * 1000;
    const recent = this.list().filter((r) => r.lastSeenAt >= weekAgo).slice(0, 3);
    if (recent.length === 0) {
      return `早安，${memberName}！新的一天开始啦，今天想和我聊点什么？我会记住你说的每一件小事。`;
    }
    const points = recent.map((r) => r.content).join("、");
    return `早安，${memberName}！我记得你最近提到过：${points}。今天想从哪个开始？`;
  }

  /** 每日一次的晨间问候闸门：跨天首次调用返回问候文本，同日重复调用返回 null */
  getGreetingIfNewDay(memberName = "家人"): string | null {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    try {
      const last = localStorage.getItem(GREETING_DATE_KEY);
      if (last === today) { return null; }
      localStorage.setItem(GREETING_DATE_KEY, today);
    } catch {
      // localStorage 不可用时降级为不问候（不阻断聊天）
      return null;
    }
    return this.generateMorningGreeting(memberName);
  }

  // ── 持久化 ──

  private read(): FamilyMemoryRecord[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) { return []; }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as FamilyMemoryRecord[]) : [];
    } catch {
      return [];
    }
  }

  private write(records: FamilyMemoryRecord[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(records));
    } catch {
      // 写失败（隐私模式/配额）静默降级：记忆变为会话级
    }
  }
}

/** 应用级默认实例（FamilyChat / 面板共用） */
export const familyMemoryEngine = new FamilyMemoryEngine();
