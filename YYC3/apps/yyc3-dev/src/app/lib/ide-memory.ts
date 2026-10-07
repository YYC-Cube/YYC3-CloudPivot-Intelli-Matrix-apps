/**
 * @file: ide-memory.ts
 * @description: YYC³ IDE · E1 记忆与规则层 —— 三类记忆（用户偏好/项目约定/会话摘要）+ .yycrules 解析 + ≤2KB 注入摘要
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [ide], [memory]
 * @trace_id: YYC3-dev-memory-20261007-001
 *
 * @brief: 跨会话记忆（Windsurf Memories / .cursorrules 对标，本地优先）。
 *         存储：localStorage `yyc3:dev:memory:{preference|convention|session}`。
 *         注入：AgentRunner rules / AIChatPanel system prompt（≤2KB 截断）。
 */

// ============================================================
//  类型
// ============================================================

export type MemoryKind = "preference" | "convention" | "session";

export interface IdeMemoryEntry {
  id: string;
  kind: MemoryKind;
  content: string;
  createdAt: string;
  /** 引用计数：每次注入 +1（衰减治理的依据） */
  hits: number;
}

const STORAGE_PREFIX = "yyc3:dev:memory:";
const KIND_KEY: Record<MemoryKind, string> = {
  preference: `${STORAGE_PREFIX}preference`,
  convention: `${STORAGE_PREFIX}convention`,
  session: `${STORAGE_PREFIX}session`,
};
const KIND_CAP: Record<MemoryKind, number> = { preference: 30, convention: 50, session: 20 };
export const MAX_MEMORY_CONTEXT_CHARS = 2048;

function safeParse(raw: string | null): IdeMemoryEntry[] {
  if (!raw) { return []; }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as IdeMemoryEntry[]) : [];
  } catch {
    return [];
  }
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") { return null; }
    return localStorage;
  } catch {
    return null;
  }
}

// ============================================================
//  CRUD（三类独立存储，命中计数持久化）
// ============================================================

export function listMemories(kind: MemoryKind): IdeMemoryEntry[] {
  const s = storage();
  if (!s) { return []; }
  return safeParse(s.getItem(KIND_KEY[kind]));
}

export function addMemory(kind: MemoryKind, content: string): IdeMemoryEntry | null {
  const trimmed = content.trim();
  if (!trimmed) { return null; }
  const s = storage();
  if (!s) { return null; }
  const list = safeParse(s.getItem(KIND_KEY[kind]));
  // 去重：同内容幂等（命中计数 +1）
  const existing = list.find((m) => m.content === trimmed);
  if (existing) {
    existing.hits += 1;
    s.setItem(KIND_KEY[kind], JSON.stringify(list));
    return existing;
  }
  const entry: IdeMemoryEntry = {
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    content: trimmed,
    createdAt: new Date().toISOString(),
    hits: 1,
  };
  const next = [entry, ...list].slice(0, KIND_CAP[kind]);
  s.setItem(KIND_KEY[kind], JSON.stringify(next));
  return entry;
}

export function removeMemory(kind: MemoryKind, id: string): void {
  const s = storage();
  if (!s) { return; }
  const next = safeParse(s.getItem(KIND_KEY[kind])).filter((m) => m.id !== id);
  s.setItem(KIND_KEY[kind], JSON.stringify(next));
}

export function clearMemories(kind?: MemoryKind): void {
  const s = storage();
  if (!s) { return; }
  const kinds: MemoryKind[] = kind ? [kind] : ["preference", "convention", "session"];
  for (const k of kinds) {
    s.removeItem(KIND_KEY[k]);
  }
}

// ============================================================
//  .yycrules 解析（Markdown 分节 → 记忆条目）
// ============================================================

const SECTION_MAP: Record<string, MemoryKind> = {
  "用户偏好": "preference",
  "项目约定": "convention",
  "偏好": "preference",
  "约定": "convention",
};

export interface YycRulesResult {
  entries: { kind: MemoryKind; content: string }[];
  errors: string[];
}

/**
 * 解析 .yycrules 内容：
 *   ## 用户偏好
 *   - 回复用中文
 *   ## 项目约定
 *   - 组件放 src/components
 * 无分节的普通行按 convention 归档。
 */
export function parseYycRules(text: string): YycRulesResult {
  const entries: YycRulesResult["entries"] = [];
  const errors: string[] = [];
  let current: MemoryKind = "convention";

  for (const [i, rawLine] of text.split("\n").entries()) {
    const line = rawLine.trim();
    if (!line) { continue; }
    const heading = line.match(/^#{1,6}\s*(.+)$/);
    if (heading) {
      const name = heading[1].trim();
      current = SECTION_MAP[name] ?? "convention";
      continue;
    }
    if (line.startsWith("<!--")) { continue; }
    const item = line.replace(/^(?:[-*+]\s*)+/, "").replace(/^\d+\.\s*/, "").trim();
    if (!item) { continue; }
    if (item.length > 300) {
      errors.push(`第 ${i + 1} 行超过 300 字符，已截断`);
    }
    entries.push({ kind: current, content: item.slice(0, 300) });
  }
  return { entries, errors };
}

/** 从 .yycrules 文本导入记忆（幂等） */
export function importYycRules(text: string): YycRulesResult {
  const { entries, errors } = parseYycRules(text);
  for (const e of entries) {
    addMemory(e.kind, e.content);
  }
  return { entries, errors };
}

// ============================================================
//  注入摘要（≤2KB，命中优先）
// ============================================================

export interface MemoryContext {
  digest: string;
  usedCount: number;
  truncated: boolean;
}

const SECTION_TITLES: Record<MemoryKind, string> = {
  preference: "用户偏好",
  convention: "项目约定",
  session: "近期会话摘要",
};

/** 拼装记忆注入摘要：preference → convention → session；命中多者优先；≤2KB */
export function buildMemoryContext(): MemoryContext {
  const sections: string[] = [];
  let usedCount = 0;
  let truncated = false;
  let budget = MAX_MEMORY_CONTEXT_CHARS;

  for (const kind of ["preference", "convention", "session"] as MemoryKind[]) {
    const list = listMemories(kind)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 10);
    if (list.length === 0) { continue; }
    const lines: string[] = [`## ${SECTION_TITLES[kind]}`];
    for (const m of list) {
      const line = `- ${m.content}`;
      if (budget - line.length - 1 < 0) { truncated = true; break; }
      budget -= line.length + 1;
      lines.push(line);
      usedCount++;
    }
    if (lines.length > 1) { sections.push(lines.join("\n")); }
    if (truncated) { break; }
  }

  if (sections.length === 0) {
    return { digest: "", usedCount: 0, truncated: false };
  }
  return {
    digest: `以下是跨会话记忆（.yycrules / 用户偏好），请遵循：\n\n${sections.join("\n\n")}`,
    usedCount,
    truncated,
  };
}

/** 记录一次会话摘要（运行结束后调用） */
export function recordSessionSummary(summary: string): IdeMemoryEntry | null {
  return addMemory("session", summary);
}
