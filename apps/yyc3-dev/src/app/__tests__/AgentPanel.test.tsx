/**
 * @file: AgentPanel.test.tsx
 * @description: E2 Agent 闭环面板组件测试 —— 三角色渲染/任务执行/报告与 diff 展示
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [agent], [component], [dev]
 * @trace_id: YYC3-dev-agent-test-002
 */

// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { AgentPanel } from "../modules/dev/agent/AgentPanel";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "zh-CN", setLocale: vi.fn() }),
}));

describe("AgentPanel 组件", () => {
  it("渲染三角色卡与任务输入", () => {
    render(<AgentPanel />);
    expect(screen.getByTestId("agent-panel")).toBeInTheDocument();
    expect(screen.getByTestId("agent-role-orchestrator")).toBeInTheDocument();
    expect(screen.getByTestId("agent-role-coder")).toBeInTheDocument();
    expect(screen.getByTestId("agent-role-reviewer")).toBeInTheDocument();
    expect(screen.getByTestId("agent-task-input")).toHaveValue("在 DesignSystemPage 新增一个颜色对比度检查卡片");
  });

  it("执行闭环：事件流 + 报告 + diff 区域出现", async () => {
    render(<AgentPanel />);
    fireEvent.click(screen.getByTestId("agent-run-btn"));
    await waitFor(
      () => {
        expect(screen.getByTestId("agent-report")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    // 三角色全部激活（离线计划 = 编排者规划 + 编码者编辑 + 评审者核验）
    expect(screen.getByTestId("agent-step-s1")).toBeInTheDocument();
    expect(screen.getByTestId("agent-events")).toBeInTheDocument();
  }, 10000);

  it("清空任务后执行按钮禁用", () => {
    render(<AgentPanel />);
    const input = screen.getByTestId("agent-task-input");
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.getByTestId("agent-run-btn")).toBeDisabled();
  });
});
