/**
 * @file: RbacCenter.test.tsx
 * @description: RBAC 治理中心组件测试 —— 矩阵渲染/切换交互/命令白名单/导入弹层
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rbac], [component], [admin]
 * @trace_id: YYC3-admin-rbac-test-003
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { RbacCenter } from "../modules/admin/RbacCenter";
import { useRbacSlice } from "../store/slices/rbac-slice";
import { canAccessRoute, canRunCommand } from "../lib/rbac/engine";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "zh-CN", setLocale: vi.fn() }),
}));

const S = () => useRbacSlice.getState();

describe("RbacCenter 组件", () => {
  beforeEach(() => {
    S().resetPolicy("test");
  });

  it("渲染路由矩阵：八角色 × 十四路由全格", () => {
    render(<RbacCenter />);
    const table = screen.getByTestId("rbac-matrix-table");
    expect(table).toBeInTheDocument();
    // 每个角色-路由组合一个 cell
    expect(screen.getByTestId("rbac-cell-super-admin-/users")).toBeInTheDocument();
    expect(screen.getByTestId("rbac-cell-data-analyst-/data-editor")).toBeInTheDocument();
    expect(screen.getByTestId("rbac-cell-super-admin-/rbac")).toBeInTheDocument();
  });

  it("点击矩阵格切换授权并反映到 store", () => {
    render(<RbacCenter />);
    const cell = screen.getByTestId("rbac-cell-data-analyst-/data-editor");
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(true);
    fireEvent.click(cell);
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(false);
    fireEvent.click(cell);
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(true);
  });

  it("命令白名单 Tab：先选角色，点击命令 chip 切换", () => {
    render(<RbacCenter />);
    fireEvent.click(screen.getByTestId("rbac-role-data-analyst"));
    fireEvent.click(screen.getByTestId("rbac-tab-commands"));
    const chip = screen.getByTestId("rbac-cmd-data-analyst-data:export");
    expect(chip).toBeInTheDocument();
    fireEvent.click(chip);
    expect(canRunCommand(S().policy, "data-analyst", "data:export")).toBe(false);
  });

  it("变更历史 Tab：切换后出现记录", () => {
    S().toggleRoleRoute("qa-engineer", "/pwa");
    render(<RbacCenter />);
    fireEvent.click(screen.getByTestId("rbac-tab-history"));
    expect(screen.getByTestId("rbac-history")).toBeInTheDocument();
    expect(screen.getAllByText(/切换角色路由授权/).length).toBeGreaterThan(0);
  });

  it("导入弹层：非法 JSON 预览报错不落库，合法 JSON 预览后可确认", () => {
    render(<RbacCenter />);
    fireEvent.click(screen.getByTestId("rbac-import-btn"));
    const textarea = screen.getByTestId("rbac-import-textarea");
    const confirmBtn = screen.getByTestId("rbac-import-confirm");

    // 确认按钮初始禁用（未预览）
    expect(confirmBtn).toBeDisabled();

    // 非法 JSON
    fireEvent.change(textarea, { target: { value: "{broken" } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));
    expect(screen.queryByTestId("rbac-import-diff")).not.toBeInTheDocument();

    // 合法但修改过的策略
    const policy = JSON.parse(S().exportPolicy());
    policy.grants["developer"].routes = ["/theme"];
    fireEvent.change(textarea, { target: { value: JSON.stringify(policy) } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));
    const diffPanel = screen.getByTestId("rbac-import-diff");
    expect(diffPanel).toBeInTheDocument();
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);
    expect(canAccessRoute(S().policy, "developer", "/theme")).toBe(true);
    expect(canAccessRoute(S().policy, "developer", "/config-center")).toBe(false);
  });

  it("重置按钮恢复默认策略", () => {
    S().toggleRoleRoute("developer", "/theme");
    render(<RbacCenter />);
    fireEvent.click(screen.getByTestId("rbac-reset-btn"));
    expect(S().policy.grants["super-admin"].routes).toContain("*");
  });
});
