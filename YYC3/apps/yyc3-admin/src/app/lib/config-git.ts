/**
 * @file: config-git.ts
 * @description: YYC³ Admin · E1 配置三中心 Git 化 —— 快照历史 + 最小 YAML 导出/导入 + 结构 diff（零依赖）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [admin], [config], [git], [yaml]
 * @trace_id: YYC3-admin-config-git-20261007-001
 *
 * @brief: 配置即代码（Backstage app-config 范式对标）：
 *         commit(message, data) 落快照（上限 50），diff 两快照结构差异，
 *         exportYaml/importYaml 往返（最小 YAML 子集：对象/数组/标量）。
 *         持久化：localStorage `yyc3:admin:config-git:{centerId}`。
 */

// ============================================================
//  快照与 diff
// ============================================================

export interface ConfigSnapshot {
  id: string;
  message: string;
  at: string;
  /** 中心标识：config / variables / env */
  center: string;
  data: unknown;
}

export interface ConfigDiffEntry {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
}

const HISTORY_CAP = 50;
const STORAGE_PREFIX = "yyc3:admin:config-git:";

function storage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") { return null; }
    return localStorage;
  } catch {
    return null;
  }
}

export function loadHistory(center: string): ConfigSnapshot[] {
  const s = storage();
  if (!s) { return []; }
  try {
    const parsed: unknown = JSON.parse(s.getItem(`${STORAGE_PREFIX}${center}`) ?? "[]");
    return Array.isArray(parsed) ? (parsed as ConfigSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function commitSnapshot(center: string, message: string, data: unknown): ConfigSnapshot {
  const snapshot: ConfigSnapshot = {
    id: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message: message.trim() || "（无提交说明）",
    at: new Date().toISOString(),
    center,
    data,
  };
  const s = storage();
  if (s) {
    const next = [snapshot, ...loadHistory(center)].slice(0, HISTORY_CAP);
    s.setItem(`${STORAGE_PREFIX}${center}`, JSON.stringify(next));
  }
  return snapshot;
}

export function clearHistory(center: string): void {
  storage()?.removeItem(`${STORAGE_PREFIX}${center}`);
}

/** 深度结构 diff（对象递归 / 数组按索引 / 标量比较；路径以点号连接，数组用 [i]） */
export function diffData(before: unknown, after: unknown, path = ""): ConfigDiffEntry[] {
  if (JSON.stringify(before) === JSON.stringify(after)) { return []; }

  const bothObjects = isPlainObject(before) && isPlainObject(after);
  const bothArrays = Array.isArray(before) && Array.isArray(after);

  if (bothObjects) {
    const out: ConfigDiffEntry[] = [];
    const keys = new Set([...Object.keys(before as object), ...Object.keys(after as object)]);
    for (const k of keys) {
      const childPath = path ? `${path}.${k}` : k;
      const b = (before as Record<string, unknown>)[k];
      const a = (after as Record<string, unknown>)[k];
      if (b === undefined) { out.push({ path: childPath, kind: "added", after: a }); }
      else if (a === undefined) { out.push({ path: childPath, kind: "removed", before: b }); }
      else { out.push(...diffData(b, a, childPath)); }
    }
    return out;
  }

  if (bothArrays) {
    const out: ConfigDiffEntry[] = [];
    const len = Math.max((before as unknown[]).length, (after as unknown[]).length);
    for (let i = 0; i < len; i++) {
      const b = (before as unknown[])[i];
      const a = (after as unknown[])[i];
      if (b === undefined) { out.push({ path: `${path}[${i}]`, kind: "added", after: a }); }
      else if (a === undefined) { out.push({ path: `${path}[${i}]`, kind: "removed", before: b }); }
      else { out.push(...diffData(b, a, `${path}[${i}]`)); }
    }
    return out;
  }

  return [{ path: path || "(root)", kind: "changed", before, after }];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

// ============================================================
//  最小 YAML（发射 + 解析，仅覆盖配置数据子集）
// ============================================================

const NEEDS_QUOTE = /[:#\-[\]{},&*!|>'"%@`\n]|^[\s]|[\s]$|^$|^[-?]|^(?:true|false|null|~|\d+(?:\.\d+)?)$/i;

function scalarToYaml(v: unknown): string {
  if (v === null || v === undefined) { return "null"; }
  if (typeof v === "string") {
    return NEEDS_QUOTE.test(v) ? JSON.stringify(v) : v;
  }
  return String(v);
}

function toYamlLines(value: unknown, indent: number, out: string[]): void {
  const pad = "  ".repeat(indent);
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      const key = NEEDS_QUOTE.test(k) ? JSON.stringify(k) : k;
      if (v !== null && typeof v === "object") {
        if ((Array.isArray(v) && v.length === 0) || (isPlainObject(v) && Object.keys(v).length === 0)) {
          out.push(`${pad}${key}: ${Array.isArray(v) ? "[]" : "{}"}`);
        } else {
          out.push(`${pad}${key}:`);
          toYamlLines(v, indent + 1, out);
        }
      } else {
        out.push(`${pad}${key}: ${scalarToYaml(v)}`);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) {
      if (v !== null && typeof v === "object") {
        const nested: string[] = [];
        toYamlLines(v, indent + 1, nested);
        // 首个键随 "- " 内联
        const first = nested[0];
        out.push(`${pad}- ${first.trimStart()}`);
        out.push(...nested.slice(1));
      } else {
        out.push(`${pad}- ${scalarToYaml(v)}`);
      }
    }
    return;
  }
  out.push(`${pad}${scalarToYaml(value)}`);
}

/** 序列化为 YAML（最小子集：对象/数组/字符串/数字/布尔/null） */
export function toYaml(value: unknown): string {
  const out: string[] = [];
  toYamlLines(value, 0, out);
  return out.join("\n") + "\n";
}

// ── 解析（缩进栈递归下降）──

interface Line {
  indent: number;
  text: string;
}

function preprocess(text: string): Line[] {
  const lines: Line[] = [];
  for (const raw of text.split("\n")) {
    const stripped = raw.replace(/#(?=(?:[^"']*["'][^"']*["'])*[^"']*$).*$/, "").trimEnd();
    if (!stripped.trim()) { continue; }
    const indent = stripped.length - stripped.trimStart().length;
    lines.push({ indent, text: stripped.trim() });
  }
  return lines;
}

function parseScalar(token: string): unknown {
  if (token === "null" || token === "~" || token === "") { return null; }
  if (token === "true") { return true; }
  if (token === "false") { return false; }
  if (/^-?\d+$/.test(token)) { return parseInt(token, 10); }
  if (/^-?\d+\.\d+$/.test(token)) { return parseFloat(token); }
  if (token.length >= 2 && token.startsWith('"') && token.endsWith('"')) {
    return JSON.parse(token);
  }
  if (token.length >= 2 && token.startsWith("'") && token.endsWith("'")) {
    return token.slice(1, -1).replace(/''/g, "'");
  }
  return token;
}

/** 在尊重引号的前提下切分 "key: value"；hasColon=false 表示该行无键值分隔（非法行） */
function splitKeyColon(text: string): { key: string; value: string | null; hasColon: boolean } {
  let inQuote: '"' | "'" | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuote) {
      if (ch === "\\") { i++; continue; }
      if (ch === inQuote) {
        // 单引号内 '' 转义
        if (inQuote === "'" && text[i + 1] === "'") { i++; continue; }
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") { inQuote = ch; continue; }
    if (ch === ":" && (text[i + 1] === " " || i === text.length - 1)) {
      return { key: text.slice(0, i), value: i === text.length - 1 ? null : text.slice(i + 2), hasColon: true };
    }
  }
  return { key: text, value: null, hasColon: false };
}

function parseBlock(lines: Line[], start: number, indent: number): { value: unknown; next: number } {
  if (start >= lines.length) { return { value: null, next: start }; }

  if (lines[start].text.startsWith("- ") || lines[start].text === "-") {
    const arr: unknown[] = [];
    let i = start;
    while (i < lines.length && lines[i].indent === indent && (lines[i].text.startsWith("- ") || lines[i].text === "-")) {
      const inline = lines[i].text === "-" ? "" : lines[i].text.slice(2);
      const inlineSplit = splitKeyColon(inline);
      const isObjectItem = inline.endsWith(":") || inlineSplit.value !== null;
      if (isObjectItem) {
        // 对象数组项：首键内联，其余键缩进更深
        const childIndent = indent + 2;
        const synthetic: Line[] = [{ indent: childIndent, text: inline }];
        i++;
        while (i < lines.length && lines[i].indent >= childIndent && !lines[i].text.startsWith("- ")) {
          synthetic.push({ indent: childIndent, text: lines[i].text });
          i++;
        }
        const { value } = parseBlock(synthetic, 0, childIndent);
        arr.push(value);
      } else {
        arr.push(parseScalar(inline));
        i++;
      }
    }
    return { value: arr, next: i };
  }

  const obj: Record<string, unknown> = {};
  let i = start;
  while (i < lines.length && lines[i].indent === indent) {
    const line = lines[i];
    const { key, value, hasColon } = splitKeyColon(line.text);
    if (value === null && !hasColon) {
      throw new Error(`无法解析的行: ${line.text}`);
    }
    const rawKey = parseScalar(key.trim().replace(/:$/, ""));
    const keyStr = typeof rawKey === "string" ? rawKey : key.trim();
    if (value === null) {
      // 子块：找到下一行确定子缩进
      let childIndent = -1;
      if (i + 1 < lines.length && lines[i + 1].indent > indent) {
        childIndent = lines[i + 1].indent;
      }
      if (childIndent < 0) {
        obj[keyStr] = null;
        i++;
      } else {
        const child = parseBlock(lines, i + 1, childIndent);
        obj[keyStr] = child.value;
        i = child.next;
      }
    } else if (value === "[]") {
      obj[keyStr] = [];
      i++;
    } else if (value === "{}") {
      obj[keyStr] = {};
      i++;
    } else {
      obj[keyStr] = parseScalar(value);
      i++;
    }
  }
  return { value: obj, next: i };
}

/** 解析 toYaml 产出的最小 YAML 子集（容错：注释/空行）；顶层必须是对象 */
export function fromYaml(text: string): Record<string, unknown> {
  const lines = preprocess(text);
  if (lines.length === 0) { throw new Error("空 YAML"); }
  const value = parseBlock(lines, 0, lines[0].indent).value;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("配置顶层必须是对象");
  }
  return value as Record<string, unknown>;
}

// ============================================================
//  便捷门面（三中心共用）
// ============================================================

export interface ConfigGitFacade {
  commit(message: string, data: unknown): ConfigSnapshot;
  history(): ConfigSnapshot[];
  diff(aId: string, bId: string): ConfigDiffEntry[];
  revert(targetId: string, message: string): ConfigSnapshot | null;
  exportYaml(id?: string): string | null;
  importYaml(text: string, message: string): { snapshot: ConfigSnapshot; diffCount: number } | null;
}

export function createConfigGit(center: string): ConfigGitFacade {
  return {
    commit: (message, data) => commitSnapshot(center, message, data),
    history: () => loadHistory(center),
    diff: (aId, bId) => {
      const h = loadHistory(center);
      const a = h.find((s) => s.id === aId);
      const b = h.find((s) => s.id === bId);
      if (!a || !b) { return []; }
      return diffData(a.data, b.data);
    },
    revert: (targetId, message) => {
      const target = loadHistory(center).find((s) => s.id === targetId);
      if (!target) { return null; }
      return commitSnapshot(center, `revert: ${message || target.message}`, target.data);
    },
    exportYaml: (id) => {
      const h = loadHistory(center);
      const snap = id ? h.find((s) => s.id === id) : h[0];
      return snap ? toYaml(snap.data) : null;
    },
    importYaml: (text, message) => {
      try {
        const data = fromYaml(text);
        const before = loadHistory(center)[0]?.data ?? null;
        const diffCount = diffData(before, data).length;
        const snapshot = commitSnapshot(center, message, data);
        return { snapshot, diffCount };
      } catch {
        return null;
      }
    },
  };
}
