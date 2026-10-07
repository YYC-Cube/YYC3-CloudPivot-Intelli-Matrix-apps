/**
 * @file: prometheus-adapter.test.ts
 * @description: E1 Prometheus 适配测试 —— 暴露格式解析（标签/时间戳/坏行容错）+ 导出往返
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [prometheus], [monitor]
 * @trace_id: YYC3-monitor-prom-test-001
 */

import { describe, it, expect } from "vitest";
import {
  parseExposition,
  toExposition,
  gaugeFromSeries,
  type ExportMetric,
} from "../lib/prometheus-adapter";

const SAMPLE = `# HELP yyc3_cpu_usage CPU 使用率
# TYPE yyc3_cpu_usage gauge
yyc3_cpu_usage{host="node-1",region="cn-north"} 42.5 1696000000000
yyc3_cpu_usage{host="node-2"} 87.0
yyc3_errors_total 1024
# 一条坏行：非法值
yyc3_bad_metric abc
broken_line_no_value
`;

describe("parseExposition", () => {
  it("解析样本/标签/时间戳", () => {
    const { samples, helps, types, errors } = parseExposition(SAMPLE);
    expect(samples).toHaveLength(3);
    expect(samples[0]).toEqual({
      metric: "yyc3_cpu_usage",
      labels: { host: "node-1", region: "cn-north" },
      value: 42.5,
      timestamp: 1696000000000,
    });
    expect(samples[1].labels).toEqual({ host: "node-2" });
    expect(samples[1].timestamp).toBeUndefined();
    expect(samples[2].labels).toEqual({});
    expect(helps["yyc3_cpu_usage"]).toBe("CPU 使用率");
    expect(types["yyc3_cpu_usage"]).toBe("gauge");
    // 两条坏行
    expect(errors).toHaveLength(2);
  });

  it("标签转义值解析", () => {
    const { samples } = parseExposition('m{a="b\\"c",d="e"} 1');
    expect(samples[0].labels).toEqual({ a: 'b"c', d: "e" });
  });

  it("空输入返回空结果", () => {
    const r = parseExposition("");
    expect(r.samples).toHaveLength(0);
    expect(r.errors).toHaveLength(0);
  });
});

describe("toExposition", () => {
  it("导出含 HELP/TYPE/标签转义", () => {
    const metrics: ExportMetric[] = [
      {
        name: "yyc3_mem_used",
        help: "内存使用",
        type: "gauge",
        samples: [
          { labels: { host: "n\"1" }, value: 123 },
          { value: 456, timestampMs: 1696000000000 },
        ],
      },
      { name: "非法 指标名", samples: [{ value: 1 }] },
    ];
    const text = toExposition(metrics);
    expect(text).toContain("# HELP yyc3_mem_used 内存使用");
    expect(text).toContain('# TYPE yyc3_mem_used gauge');
    expect(text).toContain('yyc3_mem_used{host="n\\"1"} 123');
    expect(text).toContain("yyc3_mem_used 456 1696000000000");
    expect(text).not.toContain("非法");
  });

  it("解析→导出→再解析 往返稳定", () => {
    const first = parseExposition(SAMPLE);
    const metrics: ExportMetric[] = first.samples.map((s) => ({
      name: s.metric,
      type: "gauge",
      samples: [{ labels: s.labels, value: s.value, timestampMs: s.timestamp }],
    }));
    const second = parseExposition(toExposition(metrics));
    expect(second.samples).toHaveLength(first.samples.length);
    expect(second.samples[0].value).toBe(42.5);
    expect(second.samples[0].labels).toEqual(first.samples[0].labels);
  });

  it("gaugeFromSeries 快捷构造", () => {
    const m = gaugeFromSeries("yyc3_qps", "每秒查询", [
      { labels: { svc: "api" }, value: 12 },
      { labels: { svc: "web" }, value: 34 },
    ]);
    const text = toExposition([m]);
    expect(text).toContain('yyc3_qps{svc="api"} 12');
    expect(text).toContain('yyc3_qps{svc="web"} 34');
  });
});
