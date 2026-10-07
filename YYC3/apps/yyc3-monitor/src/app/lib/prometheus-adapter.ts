/**
 * @file: prometheus-adapter.ts
 * @description: YYC³ Monitor · E1 Prometheus 适配 —— Exposition 格式解析（拉）+ 文本导出（推/Pushgateway），本地优先
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [monitor], [prometheus], [adapter]
 * @trace_id: YYC3-monitor-prom-20261007-001
 *
 * @brief: 双向适配器：parseExposition(text) 解析 /metrics 抓取文本；
 *         toExposition(metrics) 把监控中心指标导出为 Prometheus 文本（供抓取或 Pushgateway）。
 */

// ============================================================
//  类型
// ============================================================

export interface MetricSample {
  metric: string;
  labels: Record<string, string>;
  value: number;
  /** 毫秒时间戳（可缺省） */
  timestamp?: number;
}

export interface ParsedExposition {
  samples: MetricSample[];
  /** # HELP 文本：metric → help */
  helps: Record<string, string>;
  /** # TYPE 文本：metric → type */
  types: Record<string, string>;
  errors: string[];
}

// ============================================================
//  解析（Exposition 格式 → 样本）
// ============================================================

/** 标签串解析：name="v",name2="v2"（处理转义引号与逗号） */
function parseLabels(inner: string): Record<string, string> {
  const labels: Record<string, string> = {};
  let i = 0;
  while (i < inner.length) {
    const eq = inner.indexOf("=", i);
    if (eq < 0) { break; }
    const name = inner.slice(i, eq).trim();
    if (inner[eq + 1] !== `"`) { break; }
    let value = "";
    let j = eq + 2;
    while (j < inner.length) {
      if (inner[j] === "\\") { value += inner[j + 1] ?? ""; j += 2; continue; }
      if (inner[j] === `"`) { break; }
      value += inner[j];
      j++;
    }
    labels[name] = value;
    i = j + 1;
    while (i < inner.length && (inner[i] === "," || inner[i] === " ")) { i++; }
  }
  return labels;
}

const METRIC_NAME_RE = /^[a-zA-Z_:][a-zA-Z0-9_:]*$/;

/** 解析 Prometheus 文本暴露格式（/metrics）；坏行进 errors 不中断 */
export function parseExposition(text: string): ParsedExposition {
  const samples: MetricSample[] = [];
  const helps: Record<string, string> = {};
  const types: Record<string, string> = {};
  const errors: string[] = [];

  for (const [idx, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line) { continue; }
    if (line.startsWith("#")) {
      const parts = line.split(/\s+/);
      const directive = parts[0] === "#" ? parts[1] : parts[0];
      if (directive === "HELP" && parts.length >= 3) {
        const nameIdx = parts[0] === "#" ? 3 : 2;
        helps[parts[nameIdx - 1]] = parts.slice(nameIdx).join(" ");
      } else if (directive === "TYPE" && parts.length >= 4) {
        const nameIdx = parts[0] === "#" ? 3 : 2;
        types[parts[nameIdx - 1]] = parts[nameIdx];
      }
      continue;
    }
    try {
      const braceStart = line.indexOf("{");
      const spaceIdx = findValueSeparator(line);
      if (spaceIdx < 0) { throw new Error("缺少值"); }
      let metric: string;
      let labels: Record<string, string> = {};
      if (braceStart >= 0 && braceStart < spaceIdx) {
        metric = line.slice(0, braceStart);
        const braceEnd = line.indexOf("}", braceStart);
        if (braceEnd < 0) { throw new Error("标签括号未闭合"); }
        labels = parseLabels(line.slice(braceStart + 1, braceEnd));
      } else {
        metric = line.slice(0, spaceIdx);
      }
      if (!METRIC_NAME_RE.test(metric)) { throw new Error(`非法指标名: ${metric}`); }
      const rest = line.slice(spaceIdx + 1).trim().split(/\s+/);
      const value = Number(rest[0]);
      if (!Number.isFinite(value)) { throw new Error(`非法值: ${rest[0]}`); }
      const timestamp = rest[1] !== undefined ? Number(rest[1]) : undefined;
      samples.push({
        metric,
        labels,
        value,
        timestamp: timestamp !== undefined && Number.isFinite(timestamp) ? timestamp : undefined,
      });
    } catch (err) {
      errors.push(`第 ${idx + 1} 行: ${(err as Error).message}`);
    }
  }

  return { samples, helps, types, errors };
}

/** 值分隔：找到标签外第一个空格 */
function findValueSeparator(line: string): number {
  let inBrace = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "{") { inBrace = true; }
    else if (line[i] === "}") { inBrace = false; }
    else if (line[i] === " " && !inBrace) { return i; }
  }
  return -1;
}

// ============================================================
//  导出（内部指标 → Exposition 文本）
// ============================================================

function escapeLabel(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

export interface ExportMetric {
  name: string;
  help?: string;
  type?: "counter" | "gauge" | "histogram" | "summary" | "untyped";
  samples: { labels?: Record<string, string>; value: number; timestampMs?: number }[];
}

/** 导出为 Prometheus 文本（可投喂 node exporter 语义的抓取器或 Pushgateway） */
export function toExposition(metrics: ExportMetric[]): string {
  const out: string[] = [];
  for (const m of metrics) {
    if (!METRIC_NAME_RE.test(m.name)) { continue; }
    if (m.help) { out.push(`# HELP ${m.name} ${m.help}`); }
    out.push(`# TYPE ${m.name} ${m.type ?? "untyped"}`);
    for (const s of m.samples) {
      const labelStr = s.labels && Object.keys(s.labels).length > 0
        ? `{${Object.entries(s.labels).map(([k, v]) => `${k}="${escapeLabel(v)}"`).join(",")}}`
        : "";
      const ts = s.timestampMs !== undefined ? ` ${s.timestampMs}` : "";
      out.push(`${m.name}${labelStr} ${s.value}${ts}`);
    }
  }
  return out.join("\n") + "\n";
}

/** 从监控中心的时序点集快捷构造 ExportMetric（gauge 语义） */
export function gaugeFromSeries(
  name: string,
  help: string,
  series: { labels?: Record<string, string>; value: number }[],
): ExportMetric {
  return { name, help, type: "gauge", samples: series.map((s) => ({ labels: s.labels, value: s.value })) };
}
