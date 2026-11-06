/**
 * @file: RbacPolicyPage.test.tsx
 * @description: RBAC 策略导入页组件测试 —— 摘要渲染/非法 JSON 拦截/合法导入落库/导出下载/重置
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-11-07
 * @status: active
 * @tags: [test], [rbac], [component], [music]
 * @trace_id: YYC3-music-rbac-import-20261007-002
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import * as React from "react";
import { RbacPolicyPage } from "../modules/admin/RbacPolicyPage";
import { useRbacSlice } from "../store/slices/rbac-slice";
import { createDefaultPolicy } from "../lib/rbac/schema";
import { canAccessRoute } from "../lib/rbac/engine";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "zh-CN", setLocale: vi.fn() }),
}));

const S = () => useRbacSlice.getState();

describe("RbacPolicyPage 组件", () => {
  beforeEach(() => {
    // 重置为默认策略：setState 不经 withChange 盖章 updatedAt（resetPolicy 会盖章致时间敏感断言必失败，对照 ai-assistant 同名测试）
    useRbacSlice.setState({ policy: createDefaultPolicy(), history: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("渲染摘要卡：版本 + 角色/路由/命令数量 + 最后更新时间", () => {
    render(<RbacPolicyPage />);
    expect(screen.getByTestId("rbac-summary")).toBeInTheDocument();
    expect(screen.getByTestId("rbac-summary-version")).toHaveTextContent("1.0.0");
    expect(screen.getByTestId("rbac-summary-roles")).toHaveTextContent("8");
    expect(screen.getByTestId("rbac-summary-routes")).toHaveTextContent("10");
    expect(screen.getByTestId("rbac-summary-commands")).toHaveTextContent("12");
    // 默认 updatedAt 为 2026-10-07T00:00:00.000Z，摘要以本地化简写展示日期部分
    expect(screen.getByTestId("rbac-summary-updated")).toHaveTextContent("2026-10-07");
  });

  it("非法 JSON：预览报错、确认按钮不可用且点击无副作用", () => {
    render(<RbacPolicyPage />);
    const textarea = screen.getByTestId("rbac-import-textarea");
    const confirmBtn = screen.getByTestId("rbac-import-confirm");

    // 未预览时确认按钮禁用
    expect(confirmBtn).toBeDisabled();

    // 粘贴非法 JSON 后预览 → 错误面板出现、确认仍禁用
    fireEvent.change(textarea, { target: { value: "{broken json" } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));
    expect(screen.getByTestId("rbac-import-errors")).toBeInTheDocument();
    expect(confirmBtn).toBeDisabled();

    // 兜底：即使强行点击确认，store 策略不变（ updatedAt 不被改写 ）
    const before = S().policy.updatedAt;
    fireEvent.click(confirmBtn);
    expect(S().policy.updatedAt).toBe(before);
    expect(screen.queryByTestId("rbac-import-diff")).not.toBeInTheDocument();
  });

  it("合法但修改过的策略：预览 ok + diff>0 → 确认导入 → 摘要刷新且授权生效", () => {
    render(<RbacPolicyPage />);
    const textarea = screen.getByTestId("rbac-import-textarea");
    const confirmBtn = screen.getByTestId("rbac-import-confirm");

    // 基于 default policy 修改 developer 授权后序列化
    const modified = JSON.parse(S().exportPolicy());
    modified.updatedAt = "2026-10-07T12:00:00.000Z";
    modified.grants["developer"] = { routes: ["/theme"], commands: [] };
    fireEvent.change(textarea, { target: { value: JSON.stringify(modified) } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));

    // 预览通过：diff 面板出现且确认按钮解锁
    const diffPanel = screen.getByTestId("rbac-import-diff");
    expect(diffPanel).toBeInTheDocument();
    expect(diffPanel.textContent).toContain("developer");
    expect(confirmBtn).not.toBeDisabled();

    // 导入前 developer 可达首页级路由 /music；导入后断言授权生效
    expect(canAccessRoute(S().policy, "developer", "/music")).toBe(true);
    const updatedBefore = S().policy.updatedAt;
    fireEvent.click(confirmBtn);
    expect(canAccessRoute(S().policy, "developer", "/theme")).toBe(true);
    expect(canAccessRoute(S().policy, "developer", "/music")).toBe(false);

    // 摘要刷新：updatedAt 被改写为导入时刻（slice 落库语义），导入框被清空
    expect(S().policy.updatedAt).not.toBe(updatedBefore);
    expect(textarea).toHaveValue("");
    expect(confirmBtn).toBeDisabled();
  });

  it("导出按钮触发 Blob 下载且不抛错", () => {
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURL as unknown as typeof URL.revokeObjectURL;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<RbacPolicyPage />);
    expect(() => fireEvent.click(screen.getByTestId("rbac-export"))).not.toThrow();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("重置默认：confirm 通过后恢复出厂策略；取消则不动", () => {
    // 先制造一次自定义授权（/users 不在 developer 默认路由内，可区分默认矩阵）
    S().setRoleRoutes("developer", ["/users"]);
    expect(canAccessRoute(S().policy, "developer", "/users")).toBe(true);

    render(<RbacPolicyPage />);

    // 取消重置：策略保持不变
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByTestId("rbac-reset"));
    expect(canAccessRoute(S().policy, "developer", "/users")).toBe(true);

    // 确认重置：回落默认矩阵（developer 默认无 /users）
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByTestId("rbac-reset"));
    expect(canAccessRoute(S().policy, "developer", "/users")).toBe(false);
    expect(canAccessRoute(S().policy, "developer", "/music")).toBe(true);
  });
});
