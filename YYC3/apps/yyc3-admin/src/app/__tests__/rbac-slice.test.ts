/**
 * @file: rbac-slice.test.ts
 * @description: RBAC Zustand Slice 测试 —— 授权切换/收窄展开/导入导出/预览 diff/变更历史
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rbac], [store], [admin]
 * @trace_id: YYC3-admin-rbac-test-002
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useRbacSlice } from "../store/slices/rbac-slice";
import { useLogSlice } from "../store/slices/log-slice";
import { createDefaultPolicy } from "../lib/rbac/schema";
import { canAccessRoute, canRunCommand } from "../lib/rbac/engine";

const S = () => useRbacSlice.getState();

beforeEach(() => {
  S().resetPolicy("test");
  S().history.length = 0; // 重置历史（resetPolicy 本身也记一条，直接清空）
});

describe("rbac-slice 授权切换", () => {
  it("toggleRoleRoute：授予→撤销→再授予", () => {
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(true);
    S().toggleRoleRoute("data-analyst", "/data-editor");
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(false);
    S().toggleRoleRoute("data-analyst", "/data-editor");
    expect(canAccessRoute(S().policy, "data-analyst", "/data-editor")).toBe(true);
  });

  it("从全通(*)点掉单项时展开为除该项外的全部路由", () => {
    S().toggleRoleRoute("super-admin", "/users");
    expect(S().policy.grants["super-admin"].routes).not.toContain("*");
    expect(canAccessRoute(S().policy, "super-admin", "/users")).toBe(false);
    expect(canAccessRoute(S().policy, "super-admin", "/audit")).toBe(true);
  });

  it("toggleRoleCommand：从全通收窄展开为全部命令减一项", () => {
    S().toggleRoleCommand("super-admin", "rbac:manage");
    expect(canRunCommand(S().policy, "super-admin", "rbac:manage")).toBe(false);
    expect(canRunCommand(S().policy, "super-admin", "config:read")).toBe(true);
  });

  it("setRoleRoutes 全量替换", () => {
    S().setRoleRoutes("developer", ["/theme"]);
    expect(canAccessRoute(S().policy, "developer", "/theme")).toBe(true);
    expect(canAccessRoute(S().policy, "developer", "/config-center")).toBe(false);
  });

  it("每次切换记录变更历史且含 diff 计数", () => {
    const before = S().history.length;
    S().toggleRoleRoute("data-analyst", "/performance");
    expect(S().history.length).toBe(before + 1);
    expect(S().history[0].diffCount).toBeGreaterThan(0);
    expect(S().history[0].actor).toBe("current-user");
  });

  it("策略变更同步写入操作审计流水（OperationAudit 联动）", () => {
    const logsBefore = useLogSlice.getState().logs.length;
    S().toggleRoleRoute("qa-engineer", "/pwa");
    const logs = useLogSlice.getState().logs;
    expect(logs.length).toBe(logsBefore + 1);
    const last = logs[logs.length - 1];
    expect(last.source).toBe("rbac");
    expect(last.message).toContain("[RBAC]");
    expect(last.level).toBe("warn"); // 有差异 → warn 级
  });
});

describe("rbac-slice 导入/导出", () => {
  it("导出→导入往返：策略等价（diff 为空）", () => {
    S().toggleRoleCommand("developer", "audit:export"); // 默认未授予 → 切换为授予
    const json = S().exportPolicy();
    S().resetPolicy("test");
    expect(S().previewImport(json).diff.length).toBeGreaterThan(0);
    const errors = S().importPolicy(json, "test");
    expect(errors).toBeNull();
    expect(S().previewImport(S().exportPolicy()).diff).toHaveLength(0);
    expect(canRunCommand(S().policy, "developer", "audit:export")).toBe(true);
  });

  it("非法 JSON 拒绝并返回错误", () => {
    expect(S().importPolicy("{not json", "test")).not.toBeNull();
  });

  it("校验失败（缺 roles）拒绝落库", () => {
    const errors = S().importPolicy(JSON.stringify({ version: "1.0.0", family: "yyc3" }), "test");
    expect(errors).not.toBeNull();
    expect(S().policy.roles).toHaveLength(8);
  });

  it("主版本不兼容拒绝导入", () => {
    const future = { ...createDefaultPolicy(), version: "9.0.0" };
    expect(S().importPolicy(JSON.stringify(future), "test")).not.toBeNull();
  });

  it("previewImport 不落库", () => {
    const modified = createDefaultPolicy();
    modified.grants["ops-engineer"].routes = ["/performance"];
    const snapshot = S().policy;
    const result = S().previewImport(JSON.stringify(modified));
    expect(result.ok).toBe(true);
    expect(result.diff.length).toBeGreaterThan(0);
    expect(S().policy).toBe(snapshot);
  });
});

describe("rbac-slice 重置", () => {
  it("resetPolicy 回到默认策略", () => {
    S().setRoleCommands("ai-researcher", ["config:read"]);
    S().resetPolicy("test");
    expect(canRunCommand(S().policy, "ai-researcher", "variables:read")).toBe(true);
    expect(S().policy.grants["super-admin"].routes).toContain("*");
  });
});
