/**
 * @file: RbacPolicyPage.test.tsx
 * @description: RBAC 策略导入页测试 —— 摘要卡渲染 / 非法 JSON 拒绝 / 合法策略导入落库 / 导出下载
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rbac], [ai-family]
 * @trace_id: YYC3-ai-family-rbac-import-test-001
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { RbacPolicyPage } from "../modules/admin/RbacPolicyPage";
import { useRbacSlice } from "../store/slices/rbac-slice";
import { createDefaultPolicy } from "../lib/rbac/schema";
import { canAccessRoute } from "../lib/rbac/engine";

// ── mock sonner（toast 断言 + 避免 jsdom 渲染弹层）──
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// ── mock useI18n（页面为中文硬编码，防透传依赖）──
vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: "zh-CN",
    setLocale: vi.fn(),
  }),
}));

// ── URL.createObjectURL 桩（导出下载不抛错）──
const createObjectURLMock = vi.fn(() => "blob:mock-url");
const revokeObjectURLMock = vi.fn(() => undefined);

beforeAll(() => {
  Object.defineProperty(URL, "createObjectURL", { value: createObjectURLMock, writable: true, configurable: true });
  Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURLMock, writable: true, configurable: true });
});

// 每个用例前重置 store 为默认策略（zustand 全局单例，防用例间串扰）
beforeEach(() => {
  useRbacSlice.setState({ policy: createDefaultPolicy(), history: [] });
});

describe("RbacPolicyPage · 摘要卡", () => {
  it("渲染当前策略摘要：版本/角色数/路由数/命令数/最后更新", () => {
    render(<RbacPolicyPage />);
    const summary = screen.getByTestId("rbac-summary");
    expect(summary).toBeInTheDocument();
    expect(summary).toHaveTextContent("1.0.0");   // Schema 版本
    expect(summary).toHaveTextContent("8");        // 角色数
    expect(summary).toHaveTextContent("25");       // 路由数（24 + /rbac）
    expect(summary).toHaveTextContent("13");       // 命令数（12 + rbac:import）
  });
});

describe("RbacPolicyPage · 非法输入", () => {
  it("非法 JSON → 预览报错且确认按钮不可用", () => {
    render(<RbacPolicyPage />);
    const textarea = screen.getByTestId("rbac-import-textarea") as HTMLTextAreaElement;
    const confirmBtn = screen.getByTestId("rbac-import-confirm") as HTMLButtonElement;

    // 初始态确认不可用
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.change(textarea, { target: { value: "{ not-valid-json !!!" } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));

    // 预览错误面板出现，确认仍不可用
    expect(screen.getByTestId("rbac-import-error")).toBeInTheDocument();
    expect((screen.getByTestId("rbac-import-confirm") as HTMLButtonElement).disabled).toBe(true);
  });

  it("校验不通过的结构化策略（grants 引用未定义角色）→ 拒绝导入", () => {
    render(<RbacPolicyPage />);
    const textarea = screen.getByTestId("rbac-import-textarea");
    const bad = createDefaultPolicy();
    bad.grants["ghost-role"] = { routes: [], commands: [] };

    fireEvent.change(textarea, { target: { value: JSON.stringify(bad) } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));

    expect(screen.getByTestId("rbac-import-error")).toBeInTheDocument();
    expect(screen.getByTestId("rbac-import-error")).toHaveTextContent("ghost-role");
    expect((screen.getByTestId("rbac-import-confirm") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("RbacPolicyPage · 合法策略导入", () => {
  it("导出后修改 grants → 预览 ok + diff>0 → 确认导入 → 摘要刷新且授权生效", () => {
    render(<RbacPolicyPage />);

    // 从当前策略导出并构造一个"有差异"的合法策略：给 data-analyst 增加 /rbac 路由
    const exported = JSON.parse(useRbacSlice.getState().exportPolicy()) as ReturnType<typeof createDefaultPolicy>;
    expect(canAccessRoute(exported, "data-analyst", "/rbac")).toBe(false);
    exported.grants["data-analyst"].routes = [...exported.grants["data-analyst"].routes, "/rbac"];
    const json = JSON.stringify(exported);

    const textarea = screen.getByTestId("rbac-import-textarea") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: json } });
    fireEvent.click(screen.getByTestId("rbac-import-preview"));

    // 预览通过：diff 面板展示 1 项差异
    const diffPanel = screen.getByTestId("rbac-import-diff");
    expect(diffPanel).toBeInTheDocument();
    expect(diffPanel).toHaveTextContent("差异 1 项");
    expect(diffPanel).toHaveTextContent("data-analyst");
    expect(diffPanel).toHaveTextContent("/rbac");
    expect(diffPanel).toHaveTextContent("✗→✓");

    // 确认按钮可用 → 导入
    const confirmBtn = screen.getByTestId("rbac-import-confirm") as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(false);
    fireEvent.click(confirmBtn);

    // 落库断言：store 内授权生效 + updatedAt 刷新
    const state = useRbacSlice.getState();
    expect(canAccessRoute(state.policy, "data-analyst", "/rbac")).toBe(true);
    expect(state.policy.updatedAt).not.toBe(createDefaultPolicy().updatedAt);
    expect(state.history[0]?.summary).toBe("导入 RBAC 策略");
  });
});

describe("RbacPolicyPage · 导出与重置", () => {
  it("导出触发 Blob 下载且不抛错", () => {
    render(<RbacPolicyPage />);
    expect(() => fireEvent.click(screen.getByTestId("rbac-export"))).not.toThrow();
    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-url");
  });

  it("重置默认后恢复工厂策略（授权回到默认）", () => {
    // 先人为污染：移除 data-analyst 的 /ai-family 授权
    const dirty = createDefaultPolicy();
    dirty.grants["data-analyst"].routes = ["/ai-family/data"];
    useRbacSlice.setState({ policy: dirty });
    expect(canAccessRoute(useRbacSlice.getState().policy, "data-analyst", "/ai-family/growth")).toBe(false);

    render(<RbacPolicyPage />);
    fireEvent.click(screen.getByTestId("rbac-reset"));

    expect(canAccessRoute(useRbacSlice.getState().policy, "data-analyst", "/ai-family/growth")).toBe(true);
  });
});
