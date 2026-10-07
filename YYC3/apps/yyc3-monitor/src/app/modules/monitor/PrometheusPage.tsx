/**
 * @file: PrometheusPage.tsx
 * @description: YYC³ Monitor · E1 演进 UI 化 —— Prometheus 抓取页：Exposition 文本解析（拉）+ 文本导出（推/Pushgateway）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [monitor], [prometheus], [page]
 * @trace_id: YYC3-monitor-prom-page-20261007-001
 *
 * @brief: 两个 Tab —— Tab1 粘贴 /metrics 抓取文本 → parseExposition 解析为样本表/元信息/坏行；
 *         Tab2 把解析结果转换为 ExportMetric[]（附加自监控指标）→ toExposition 生成导出文本并支持复制。
 */

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Play,
  Radio,
  RotateCcw,
  ScanLine,
  Table2,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "../shared/GlassCard";
import { useI18n } from "../../hooks/useI18n";
import {
  parseExposition,
  toExposition,
  gaugeFromSeries,
  type ExportMetric,
  type ParsedExposition,
} from "../../lib/prometheus-adapter";

// ============================================================
//  预填示例：含 HELP/TYPE、带标签与时间戳样本、一条坏行
// ============================================================

const SAMPLE_TEXT = `# HELP yyc3_cpu_usage CPU 使用率
# TYPE yyc3_cpu_usage gauge
yyc3_cpu_usage{host="node-1",region="cn-north"} 42.5 1696000000000
yyc3_cpu_usage{host="node-2"} 87.0
# HELP yyc3_errors_total 累计错误数
# TYPE yyc3_errors_total counter
yyc3_errors_total 1024
# 一条坏行：非法值
yyc3_bad_metric abc
`;

// ============================================================
//  解析结果 → ExportMetric[]（按指标名分组，附加自监控 gauge）
// ============================================================

function toExportMetrics(parsed: ParsedExposition): ExportMetric[] {
  const groups = new Map<string, { labels?: Record<string, string>; value: number; timestampMs?: number }[]>();
  for (const s of parsed.samples) {
    const arr = groups.get(s.metric) ?? [];
    arr.push({
      labels: Object.keys(s.labels).length > 0 ? s.labels : undefined,
      value: s.value,
      timestampMs: s.timestamp,
    });
    groups.set(s.metric, arr);
  }
  const metrics: ExportMetric[] = [];
  for (const [name, samples] of groups) {
    metrics.push({
      name,
      help: parsed.helps[name],
      type: (parsed.types[name] as ExportMetric["type"]) ?? "untyped",
      samples,
    });
  }
  // 自监控指标：本页解析吞吐与坏行计数（gaugeFromSeries 快捷构造）
  metrics.push(
    gaugeFromSeries("yyc3_prom_page_samples", "抓取页解析样本总数", [
      { labels: { source: "prom-page" }, value: parsed.samples.length },
    ]),
    gaugeFromSeries("yyc3_prom_page_errors", "抓取页解析坏行总数", [
      { labels: { source: "prom-page" }, value: parsed.errors.length },
    ]),
  );
  return metrics;
}

// ============================================================
//  页面组件
// ============================================================

export function PrometheusPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<"parse" | "export">("parse");
  const [rawText, setRawText] = useState<string>(SAMPLE_TEXT);
  const [parsed, setParsed] = useState<ParsedExposition | null>(null);

  const handleParse = () => {
    setParsed(parseExposition(rawText));
  };

  const handleReset = () => {
    setRawText(SAMPLE_TEXT);
    setParsed(null);
  };

  // 导出文本：随解析结果派生（Tab2 只读展示）
  const exportText = useMemo(() => (parsed ? toExposition(toExportMetrics(parsed)) : ""), [parsed]);

  // 复制：优先 Clipboard API，jsdom / 非安全上下文降级 execCommand，均失败仅提示
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      toast.success(t("prom.copied"));
    } catch {
      try {
        const el = document.querySelector<HTMLTextAreaElement>('[data-testid="prom-export-text"]');
        if (!el) { throw new Error("textarea not found"); }
        el.select();
        document.execCommand("copy");
        toast.success(t("prom.copied"));
      } catch {
        toast.error(t("prom.copyFailed"));
      }
    }
  };

  const stats = [
    { label: t("prom.samplesTitle"), value: parsed?.samples.length ?? 0, color: "#00ff88", icon: Table2 },
    { label: t("prom.metaTitle"), value: parsed ? Object.keys(parsed.helps).length + Object.keys(parsed.types).length : 0, color: "#00d4ff", icon: Tags },
    { label: t("prom.errorsTitle"), value: parsed?.errors.length ?? 0, color: "#ffaa00", icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen p-4 md:p-6 space-y-4">
      {/* ── 页头 ── */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[rgba(0,212,255,0.08)] flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5 text-[#00d4ff]" />
          </div>
          <div>
            <h1 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem", letterSpacing: "0.04em" }}>
              {t("prom.title")}
            </h1>
            <p className="text-[rgba(0,212,255,0.45)]" style={{ fontSize: "0.72rem" }}>
              {t("prom.subtitle")}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* ── 统计条 ── */}
      <div className="grid grid-cols-3 gap-3">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <GlassCard key={item.label} className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-3.5 h-3.5" style={{ color: item.color }} />
                <span className="text-[rgba(0,212,255,0.5)] truncate" style={{ fontSize: "0.66rem" }}>{item.label}</span>
              </div>
              <div style={{ fontSize: "1.25rem", color: item.color, fontFamily: "'Orbitron', sans-serif" }}>
                {item.value}
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* ── Tab 切换 ── */}
      <div className="flex gap-2">
        <button
          data-testid="prom-tab-parse"
          onClick={() => setTab("parse")}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg border transition-all duration-150
            ${tab === "parse"
              ? "bg-[rgba(0,212,255,0.1)] border-[rgba(0,212,255,0.4)] text-[#00d4ff]"
              : "bg-[rgba(8,25,55,0.5)] border-[rgba(0,180,255,0.12)] text-[rgba(0,212,255,0.4)] hover:text-[rgba(0,212,255,0.7)]"
            }
          `}
          style={{ fontSize: "0.75rem" }}
        >
          <ScanLine className="w-3.5 h-3.5" />
          {t("prom.tabParse")}
        </button>
        <button
          data-testid="prom-tab-export"
          onClick={() => setTab("export")}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg border transition-all duration-150
            ${tab === "export"
              ? "bg-[rgba(0,255,136,0.08)] border-[rgba(0,255,136,0.35)] text-[#00ff88]"
              : "bg-[rgba(8,25,55,0.5)] border-[rgba(0,180,255,0.12)] text-[rgba(0,212,255,0.4)] hover:text-[rgba(0,212,255,0.7)]"
            }
          `}
          style={{ fontSize: "0.75rem" }}
        >
          <ClipboardCopy className="w-3.5 h-3.5" />
          {t("prom.tabExport")}
        </button>
      </div>

      {/* ── Tab1 抓取解析 ── */}
      {tab === "parse" && (
        <div className="space-y-4">
          <GlassCard className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[rgba(0,212,255,0.6)]" style={{ fontSize: "0.72rem" }}>{t("prom.inputLabel")}</span>
              <div className="flex gap-2">
                <button
                  data-testid="prom-reset-btn"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[rgba(0,180,255,0.15)] text-[rgba(0,212,255,0.5)] hover:text-[#00d4ff] hover:border-[rgba(0,212,255,0.3)] transition-all"
                  style={{ fontSize: "0.7rem" }}
                >
                  <RotateCcw className="w-3 h-3" />
                  {t("prom.resetBtn")}
                </button>
                <button
                  data-testid="prom-parse-btn"
                  onClick={handleParse}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[rgba(0,212,255,0.12)] border border-[rgba(0,212,255,0.35)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.2)] transition-all"
                  style={{ fontSize: "0.7rem" }}
                >
                  <Play className="w-3 h-3" />
                  {t("prom.parseBtn")}
                </button>
              </div>
            </div>
            <textarea
              data-testid="prom-input"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={t("prom.inputPlaceholder")}
              spellCheck={false}
              className="w-full h-48 rounded-lg bg-[rgba(2,8,20,0.8)] border border-[rgba(0,180,255,0.12)] p-3 text-[#8fd8ff] font-mono resize-y focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
              style={{ fontSize: "0.72rem", lineHeight: 1.6 }}
            />
          </GlassCard>

          {parsed && (
            <>
              {/* 样本表 */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Table2 className="w-3.5 h-3.5 text-[#00ff88]" />
                  <span className="text-[rgba(0,212,255,0.7)]" style={{ fontSize: "0.74rem" }}>{t("prom.samplesTitle")}</span>
                </div>
                <div className="overflow-x-auto">
                  <table data-testid="prom-samples-table" className="w-full text-left" style={{ fontSize: "0.7rem" }}>
                    <thead>
                      <tr className="text-[rgba(0,212,255,0.45)] border-b border-[rgba(0,180,255,0.12)]">
                        <th className="py-1.5 pr-3 font-normal">{t("prom.metricCol")}</th>
                        <th className="py-1.5 pr-3 font-normal">{t("prom.labelsCol")}</th>
                        <th className="py-1.5 pr-3 font-normal">{t("prom.valueCol")}</th>
                        <th className="py-1.5 font-normal">{t("prom.tsCol")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.samples.map((s, i) => (
                        <tr key={`${s.metric}-${i}`} className="text-[#c8e8ff] border-b border-[rgba(0,180,255,0.06)]">
                          <td className="py-1.5 pr-3 font-mono text-[#00ff88]">{s.metric}</td>
                          <td className="py-1.5 pr-3 font-mono text-[rgba(0,212,255,0.6)]">
                            {Object.keys(s.labels).length > 0
                              ? `{${Object.entries(s.labels).map(([k, v]) => `${k}="${v}"`).join(",")}}`
                              : "-"}
                          </td>
                          <td className="py-1.5 pr-3 font-mono text-[#ffcc00]">{s.value}</td>
                          <td className="py-1.5 font-mono text-[rgba(200,232,255,0.5)]">{s.timestamp ?? "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </GlassCard>

              {/* HELP / TYPE 元信息 */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Tags className="w-3.5 h-3.5 text-[#00d4ff]" />
                  <span className="text-[rgba(0,212,255,0.7)]" style={{ fontSize: "0.74rem" }}>{t("prom.metaTitle")}</span>
                </div>
                <div className="space-y-1 font-mono" style={{ fontSize: "0.7rem" }}>
                  {Object.entries(parsed.helps).map(([name, help]) => (
                    <div key={`help-${name}`} className="text-[rgba(0,255,136,0.7)]"># HELP {name} {help}</div>
                  ))}
                  {Object.entries(parsed.types).map(([name, type]) => (
                    <div key={`type-${name}`} className="text-[rgba(0,212,255,0.7)]"># TYPE {name} {type}</div>
                  ))}
                  {Object.keys(parsed.helps).length === 0 && Object.keys(parsed.types).length === 0 && (
                    <div className="text-[rgba(0,212,255,0.35)]">{t("common.noData")}</div>
                  )}
                </div>
              </GlassCard>

              {/* 坏行错误 */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  {parsed.errors.length > 0
                    ? <AlertTriangle className="w-3.5 h-3.5 text-[#ffaa00]" />
                    : <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff88]" />}
                  <span className="text-[rgba(0,212,255,0.7)]" style={{ fontSize: "0.74rem" }}>{t("prom.errorsTitle")}</span>
                </div>
                {parsed.errors.length > 0 ? (
                  <ul data-testid="prom-errors" className="space-y-1" style={{ fontSize: "0.7rem" }}>
                    {parsed.errors.map((err, i) => (
                      <li key={`err-${i}`} className="font-mono text-[#ffaa00]">{err}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-[rgba(0,255,136,0.6)]" style={{ fontSize: "0.7rem" }}>{t("prom.noErrors")}</div>
                )}
              </GlassCard>
            </>
          )}
        </div>
      )}

      {/* ── Tab2 导出 ── */}
      {tab === "export" && (
        <GlassCard className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[rgba(0,212,255,0.6)]" style={{ fontSize: "0.72rem" }}>{t("prom.exportHint")}</span>
            <button
              data-testid="prom-copy-btn"
              onClick={handleCopy}
              disabled={!parsed}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.35)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.2)] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              style={{ fontSize: "0.7rem" }}
            >
              <ClipboardCopy className="w-3 h-3" />
              {t("prom.copyBtn")}
            </button>
          </div>
          {parsed ? (
            <textarea
              data-testid="prom-export-text"
              value={exportText}
              readOnly
              spellCheck={false}
              className="w-full h-64 rounded-lg bg-[rgba(2,8,20,0.8)] border border-[rgba(0,180,255,0.12)] p-3 text-[#8fd8ff] font-mono resize-y focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
              style={{ fontSize: "0.72rem", lineHeight: 1.6 }}
            />
          ) : (
            <div className="text-[rgba(0,212,255,0.35)] py-10 text-center" style={{ fontSize: "0.74rem" }}>
              {t("prom.noParse")}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}
