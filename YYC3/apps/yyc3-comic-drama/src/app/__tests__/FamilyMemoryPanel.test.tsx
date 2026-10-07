/**
 * @file: FamilyMemoryPanel.test.tsx
 * @description: E1 家人记忆面板组件测试 —— 列表渲染/遗忘/计数
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e1], [memory], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import React from "react";
import { FamilyMemoryPanel } from "../modules/ai-family/components/FamilyMemoryPanel";
import { FamilyMemoryEngine } from "../lib/family-memory-engine";

function freshEngine(): FamilyMemoryEngine {
  return new FamilyMemoryEngine({ storageKey: "test:memory:panel" });
}

describe("FamilyMemoryPanel", () => {
  beforeEach(() => {
    localStorage.clear();
    cleanup();
  });

  it("空状态显示引导文案", () => {
    render(<FamilyMemoryPanel engine={freshEngine()} />);
    expect(screen.getByText(/还没有记忆/)).toBeInTheDocument();
    expect(screen.getByTestId("memory-count")).toHaveTextContent("0");
  });

  it("渲染记忆条目与分类标签", () => {
    const eng = freshEngine();
    eng.capture("我喜欢爵士乐");
    render(<FamilyMemoryPanel engine={eng} />);
    expect(screen.getByTestId("memory-count")).toHaveTextContent("1");
    expect(screen.getByText(/爵士乐/)).toBeInTheDocument();
    expect(screen.getByText("偏好")).toBeInTheDocument();
  });

  it("遗忘按钮删除条目并更新计数", () => {
    const eng = freshEngine();
    const [rec] = eng.capture("我生日是3月12日");
    render(<FamilyMemoryPanel engine={eng} />);
    expect(screen.getByTestId("memory-count")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId(`memory-forget-${rec.id}`));
    expect(screen.getByTestId("memory-count")).toHaveTextContent("0");
    expect(screen.queryByText(/3月12日/)).not.toBeInTheDocument();
  });

  it("折叠按钮切换展开态", () => {
    const eng = freshEngine();
    eng.capture("我喜欢爵士乐");
    render(<FamilyMemoryPanel engine={eng} defaultOpen={false} />);
    // 折叠态不显示条目
    expect(screen.queryByText(/爵士乐/)).not.toBeInTheDocument();
    // 点击头部展开
    fireEvent.click(screen.getByText(/家人记忆/));
    expect(screen.getByText(/爵士乐/)).toBeInTheDocument();
  });
});
