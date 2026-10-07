/**
 * @file: FamilyAutomationPanel.test.tsx
 * @description: E3 家族自动化面板测试 —— 新建/启停/删除/计数
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e3], [automation], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import React from "react";
import { FamilyAutomationPanel } from "../modules/ai-family/components/FamilyAutomationPanel";
import { FamilyAutomationEngine } from "../lib/family-automation-engine";

function freshEngine(): FamilyAutomationEngine {
  return new FamilyAutomationEngine({ storageKey: "test:automation:panel" });
}

const MEMBERS = [
  { id: "navigator", name: "千行" },
  { id: "thinker", name: "万物" },
];

describe("FamilyAutomationPanel", () => {
  beforeEach(() => {
    localStorage.clear();
    cleanup();
  });

  it("空状态引导 + 计数 0", () => {
    render(<FamilyAutomationPanel engine={freshEngine()} members={MEMBERS} defaultOpen />);
    expect(screen.getByText(/还没有自动化规则/)).toBeInTheDocument();
    expect(screen.getByTestId("automation-count")).toHaveTextContent("0");
  });

  it("新建时间规则：表单 → 列表 → 持久化", () => {
    const eng = freshEngine();
    render(<FamilyAutomationPanel engine={eng} members={MEMBERS} defaultOpen />);
    fireEvent.click(screen.getByTestId("automation-new"));
    // 默认 time 触发 + 08:00
    fireEvent.change(screen.getByTestId("automation-hhmm"), { target: { value: "07:30" } });
    fireEvent.change(screen.getByTestId("automation-template"), { target: { value: "{{时间}} 早安简报" } });
    fireEvent.click(screen.getByTestId("automation-create-btn"));
    expect(screen.getByTestId("automation-count")).toHaveTextContent("1");
    expect(screen.getByText(/早安简报/)).toBeInTheDocument();
    expect(eng.list()[0].trigger).toEqual({ type: "time", hhmm: "07:30" });
  });

  it("新建关键词规则", () => {
    const eng = freshEngine();
    render(<FamilyAutomationPanel engine={eng} members={MEMBERS} defaultOpen />);
    fireEvent.click(screen.getByTestId("automation-new"));
    fireEvent.click(screen.getByTestId("automation-trigger-keyword"));
    fireEvent.change(screen.getByTestId("automation-keyword"), { target: { value: "天气" } });
    fireEvent.change(screen.getByTestId("automation-template"), { target: { value: "播报天气" } });
    fireEvent.click(screen.getByTestId("automation-create-btn"));
    expect(eng.list()[0].trigger).toEqual({ type: "keyword", keyword: "天气" });
  });

  it("启停开关切换 enabled", () => {
    const eng = freshEngine();
    const r = eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "navigator", template: "确认", speak: false });
    render(<FamilyAutomationPanel engine={eng} members={MEMBERS} defaultOpen />);
    fireEvent.click(screen.getByTestId(`automation-toggle-${r.id}`));
    expect(eng.list()[0].enabled).toBe(false);
  });

  it("删除规则", () => {
    const eng = freshEngine();
    const r = eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "navigator", template: "确认", speak: false });
    render(<FamilyAutomationPanel engine={eng} members={MEMBERS} defaultOpen />);
    fireEvent.click(screen.getByTestId(`automation-del-${r.id}`));
    expect(screen.getByTestId("automation-count")).toHaveTextContent("0");
  });
});
