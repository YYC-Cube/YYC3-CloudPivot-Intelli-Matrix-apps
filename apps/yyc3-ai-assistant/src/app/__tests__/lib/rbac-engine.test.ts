/**
 * @file: rbac-engine.test.ts
 * @description: RBAC 纯引擎单元测试 —— 通配匹配/路由命令判定/角色映射/策略 diff/导入校验
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rbac], [ai-assistant]
 * @trace_id: YYC3-ai-assistant-rbac-test-001
 */

import { describe, it, expect } from "vitest";
import {
  createDefaultPolicy,
  validatePolicy,
  isImportable,
  RBAC_SCHEMA_VERSION,
} from "../../lib/rbac/schema";
import {
  matchGrant,
  canAccessRoute,
  canRunCommand,
  allowedRoutes,
  allowedCommands,
  commandRisk,
  mapAuthRoleToRbacRole,
  diffPolicy,
} from "../../lib/rbac/engine";

describe("RBAC schema", () => {
  it("默认策略：八角色 × 十一路由 × 命令注册表完整", () => {
    const policy = createDefaultPolicy();
    expect(policy.version).toBe(RBAC_SCHEMA_VERSION);
    expect(policy.roles).toHaveLength(8);
    expect(policy.routes).toHaveLength(11);
    expect(policy.commands.length).toBeGreaterThanOrEqual(11);
    expect(Object.keys(policy.grants)).toHaveLength(8);
  });

  it("默认策略通过自校验且可导入", () => {
    const policy = createDefaultPolicy();
    expect(validatePolicy(policy).ok).toBe(true);
    expect(isImportable(policy)).toBe(true);
  });

  it("工厂返回深拷贝 —— 修改副本不影响后续工厂产物", () => {
    const a = createDefaultPolicy();
    a.grants["super-admin"].routes.push("/injected");
    const b = createDefaultPolicy();
    expect(b.grants["super-admin"].routes).not.toContain("/injected");
  });

  it("校验器拒绝：非对象/缺版本/角色 id 重复/grants 引用未定义角色", () => {
    expect(validatePolicy(null).ok).toBe(false);
    expect(validatePolicy({}).ok).toBe(false);
    const bad = createDefaultPolicy();
    bad.roles.push({ ...bad.roles[0] });
    expect(validatePolicy(bad).ok).toBe(false);
    const orphan = createDefaultPolicy();
    orphan.grants["ghost-role"] = { routes: [], commands: [] };
    const v = validatePolicy(orphan);
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => e.includes("ghost-role"))).toBe(true);
  });

  it("isImportable 拒绝主版本不兼容", () => {
    const future = { ...createDefaultPolicy(), version: "2.0.0" };
    expect(isImportable(future)).toBe(false);
  });
});

describe("RBAC engine · matchGrant 通配", () => {
  it("* 全通", () => {
    expect(matchGrant("*", "/anything")).toBe(true);
    expect(matchGrant("*", "prompt:write")).toBe(true);
  });
  it("精确匹配", () => {
    expect(matchGrant("/users", "/users")).toBe(true);
    expect(matchGrant("/users", "/settings")).toBe(false);
  });
  it("前缀通配 prefix:* 只命中同域", () => {
    expect(matchGrant("prompt:*", "prompt:read")).toBe(true);
    expect(matchGrant("prompt:*", "prompt:write")).toBe(true);
    expect(matchGrant("prompt:*", "chat:send")).toBe(false);
  });
});

describe("RBAC engine · 判定", () => {
  const policy = createDefaultPolicy();

  it("超级管理员全路由全命令", () => {
    for (const r of policy.routes) {
      expect(canAccessRoute(policy, "super-admin", r.path)).toBe(true);
    }
    expect(canRunCommand(policy, "super-admin", "models:manage")).toBe(true);
    expect(canRunCommand(policy, "super-admin", "anything:unregistered")).toBe(true);
  });

  it("数据分析师仅可达授予路由且命令受限", () => {
    expect(canAccessRoute(policy, "data-analyst", "/chat")).toBe(true);
    expect(canAccessRoute(policy, "data-analyst", "/users")).toBe(false);
    expect(canRunCommand(policy, "data-analyst", "data:export")).toBe(true);
    expect(canRunCommand(policy, "data-analyst", "users:manage")).toBe(false);
  });

  it("allowedRoutes/allowedCommands 展开通配且不重不漏", () => {
    const devRoutes = allowedRoutes(policy, "developer");
    expect(devRoutes).toContain("/models");
    expect(devRoutes).not.toContain("/users");
    const superCmds = allowedCommands(policy, "super-admin");
    expect(superCmds).toHaveLength(policy.commands.length);
  });

  it("前缀通配授权展开为注册表中的同域命令", () => {
    const custom = createDefaultPolicy();
    custom.grants["qa-engineer"].commands = ["prompt:*"];
    expect(allowedCommands(custom, "qa-engineer")).toEqual(["prompt:read", "prompt:write"]);
  });

  it("未知角色无任何授权（deny-by-default）", () => {
    expect(canAccessRoute(policy, "no-such-role", "/chat")).toBe(false);
    expect(canRunCommand(policy, "no-such-role", "chat:send")).toBe(false);
    expect(allowedRoutes(policy, "no-such-role")).toHaveLength(0);
  });

  it("commandRisk：未注册命令视为 high", () => {
    expect(commandRisk(policy, "users:manage")).toBe("high");
    expect(commandRisk(policy, "chat:send")).toBe("low");
    expect(commandRisk(policy, "unregistered:cmd")).toBe("high");
  });
});

describe("RBAC engine · 会话角色映射", () => {
  it("admin/ghost → super-admin；developer → developer", () => {
    expect(mapAuthRoleToRbacRole("admin")).toBe("super-admin");
    expect(mapAuthRoleToRbacRole("ghost")).toBe("super-admin");
    expect(mapAuthRoleToRbacRole("developer")).toBe("developer");
  });
  it("空会话 fail-open 为超管；未知角色回落 developer（最小权限）", () => {
    expect(mapAuthRoleToRbacRole("")).toBe("super-admin");
    expect(mapAuthRoleToRbacRole("intruder")).toBe("developer");
  });
});

describe("RBAC engine · diffPolicy", () => {
  it("仅报告变化项，方向 before/after 正确", () => {
    const before = createDefaultPolicy();
    const after = createDefaultPolicy();
    after.grants["data-analyst"].routes = ["/"];
    const diff = diffPolicy(before, after);
    expect(diff.length).toBeGreaterThan(0);
    const lostChat = diff.find((d) => d.kind === "route" && d.key === "/chat" && d.roleId === "data-analyst");
    expect(lostChat).toBeDefined();
    expect(lostChat!.before).toBe(true);
    expect(lostChat!.after).toBe(false);
  });

  it("相同策略 diff 为空", () => {
    expect(diffPolicy(createDefaultPolicy(), createDefaultPolicy())).toHaveLength(0);
  });

  it("命令授予变化可见", () => {
    const before = createDefaultPolicy();
    const after = createDefaultPolicy();
    after.grants["qa-engineer"].commands = [...after.grants["qa-engineer"].commands, "data:export"];
    const diff = diffPolicy(before, after);
    const gained = diff.find((d) => d.kind === "command" && d.key === "data:export" && d.roleId === "qa-engineer");
    expect(gained).toBeDefined();
    expect(gained!.before).toBe(false);
    expect(gained!.after).toBe(true);
  });
});
