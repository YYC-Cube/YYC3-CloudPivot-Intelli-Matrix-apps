/**
 * @file: PrometheusPage.test.tsx
 * @description: Prometheus 抓取页测试 —— 双 Tab 渲染 / 解析样本表与坏行 / 导出文本与复制容错
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [prometheus], [monitor]
 * @trace_id: YYC3-monitor-prom-page-20261007-002
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { toast } from "sonner";
import { PrometheusPage } from "../modules/monitor/PrometheusPage";

// ── 与既有组件测试范式一致：mock useI18n / sonner ──
vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: "zh-CN",
    setLocale: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

// 与页面预填示例同构：HELP/TYPE + 标签/时间戳样本 + 一条坏行
const PASTE_TEXT = [
  '# HELP yyc3_cpu_usage CPU 使用率',
  '# TYPE yyc3_cpu_usage gauge',
  'yyc3_cpu_usage{host="node-1",region="cn-north"} 42.5 1696000000000',
  'yyc3_cpu_usage{host="node-2"} 87.0',
  '# HELP yyc3_errors_total 累计错误数',
  '# TYPE yyc3_errors_total counter',
  'yyc3_errors_total 1024',
  '# 一条坏行：非法值',
  'yyc3_bad_metric abc',
].join("\n");

describe("PrometheusPage 组件", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("渲染两个 Tab（抓取解析 / 文本导出）", () => {
    render(<PrometheusPage />);
    expect(screen.getByTestId("prom-tab-parse")).toBeInTheDocument();
    expect(screen.getByTestId("prom-tab-export")).toBeInTheDocument();
    // 默认落在抓取解析 Tab：输入框可见
    expect(screen.getByTestId("prom-input")).toBeInTheDocument();
  });

  it("粘贴示例文本点解析 → 样本表出现行，坏行进 errors", async () => {
    render(<PrometheusPage />);
    const input = screen.getByTestId("prom-input") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: PASTE_TEXT } });
    fireEvent.click(screen.getByTestId("prom-parse-btn"));

    // 样本表出现且包含好样本（同名多条 → getAllByText）
    const table = screen.getByTestId("prom-samples-table");
    expect(within(table).getAllByText("yyc3_cpu_usage").length).toBe(2);
    expect(within(table).getByText("yyc3_errors_total")).toBeInTheDocument();
    expect(within(table).getByText("42.5")).toBeInTheDocument();

    // HELP/TYPE 元信息可见（正则部分匹配会同时命中行元素与父容器 → getAllByText）
    expect(screen.getAllByText(/# HELP yyc3_cpu_usage/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/# TYPE yyc3_errors_total counter/).length).toBeGreaterThan(0);

    // 坏行进 errors（"非法值: abc"），且样本表不含坏指标
    const errors = screen.getByTestId("prom-errors");
    expect(errors).toBeInTheDocument();
    expect(errors.textContent).toContain("非法值");
    expect(errors.textContent).toContain("abc");
    expect(within(table).queryByText("yyc3_bad_metric")).not.toBeInTheDocument();
  });

  it("解析后切导出 Tab → 导出文本包含指标名与 # TYPE，复制按钮触发 toast", async () => {
    render(<PrometheusPage />);
    const input = screen.getByTestId("prom-input") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: PASTE_TEXT } });
    fireEvent.click(screen.getByTestId("prom-parse-btn"));

    fireEvent.click(screen.getByTestId("prom-tab-export"));
    const exportArea = screen.getByTestId("prom-export-text") as HTMLTextAreaElement;
    expect(exportArea.value).toContain("yyc3_cpu_usage");
    expect(exportArea.value).toContain("# TYPE yyc3_cpu_usage gauge");
    expect(exportArea.value).toContain("# TYPE yyc3_errors_total counter");
    // 自监控 gauge 也在导出中
    expect(exportArea.value).toContain("yyc3_prom_page_samples");

    // 复制：jsdom 无 Clipboard → 容错路径，不抛错且给出 toast 反馈
    fireEvent.click(screen.getByTestId("prom-copy-btn"));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
    });
  });

  it("未解析时导出 Tab 显示引导文案且复制禁用", () => {
    render(<PrometheusPage />);
    fireEvent.click(screen.getByTestId("prom-tab-export"));
    expect(screen.getByText("prom.noParse")).toBeInTheDocument();
    expect(screen.getByTestId("prom-copy-btn")).toBeDisabled();
  });

  it("重置按钮恢复示例文本并清空解析结果", () => {
    render(<PrometheusPage />);
    const input = screen.getByTestId("prom-input") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "broken_line" } });
    fireEvent.click(screen.getByTestId("prom-parse-btn"));
    fireEvent.click(screen.getByTestId("prom-reset-btn"));
    const restored = screen.getByTestId("prom-input") as HTMLTextAreaElement;
    expect(restored.value).toContain("# HELP yyc3_cpu_usage");
    expect(screen.queryByTestId("prom-samples-table")).not.toBeInTheDocument();
  });
});
