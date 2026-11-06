/**
 * @file: rbac-engine.test.ts
 * @description: RBAC 纯引擎单元测试 —— 通配匹配/路由命令判定/角色映射/策略 diff/导入校验（monitor 域）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [rbac], [monitor]
 * @trace_id: YYC3-monitor-rbac-test-001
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
  it("默认策略：八角色 × 十八路（AI 智能三页注册）× 命令注册表完整", () => {
    const policy = createDefaultPolicy();
    expect(policy.version).toBe(RBAC_SCHEMA_VERSION);
    expect(policy.roles).toHaveLength(8);
    // gateway 域化 13 → +/keys 回移（Token-Console 归档前置）14 条路由（范式 12 有意变更断言）
    expect(policy.routes).toHaveLength(18); // +/mcp（E4 市场）
    expect(policy.commands).toHaveLength(16); // +mcp:invoke（E4）
    expect(Object.keys(policy.grants)).toHaveLength(8);
  });

  it("RBAC 策略导入页已注册：/rbac 路由 + rbac:import 高危命令（仅超管默认授权）", () => {
    const policy = createDefaultPolicy();
    expect(policy.routes.find((r) => r.path === "/rbac")).toEqual({
      path: "/rbac", label: "RBAC 策略", app: "gateway",
    });
    expect(policy.commands.find((c) => c.key === "rbac:import")).toEqual({
      key: "rbac:import", label: "导入 RBAC 策略", risk: "high",
    });
    expect(canAccessRoute(policy, "super-admin", "/rbac")).toBe(true);
    // 最小权限角色默认不授予（deny-by-default，导入策略后方可放开）
    expect(canAccessRoute(policy, "data-analyst", "/rbac")).toBe(false);
    expect(canRunCommand(policy, "data-analyst", "rbac:import")).toBe(false);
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
    expect(matchGrant("*", "alerts:write")).toBe(true);
  });
  it("精确匹配", () => {
    expect(matchGrant("/users", "/users")).toBe(true);
    expect(matchGrant("/users", "/patrol")).toBe(false);
  });
  it("前缀通配 prefix:* 只命中同域", () => {
    expect(matchGrant("alerts:*", "alerts:read")).toBe(true);
    expect(matchGrant("alerts:*", "alerts:write")).toBe(true);
    expect(matchGrant("alerts:*", "patrol:run")).toBe(false);
  });
});

describe("RBAC engine · 判定", () => {
  const policy = createDefaultPolicy();

  it("超级管理员全路由全命令", () => {
    for (const r of policy.routes) {
      expect(canAccessRoute(policy, "super-admin", r.path)).toBe(true);
    }
    expect(canRunCommand(policy, "super-admin", "users:manage")).toBe(true);
    expect(canRunCommand(policy, "super-admin", "anything:unregistered")).toBe(true);
  });

  it("数据分析师仅可达授予路由且命令受限", () => {
    expect(canAccessRoute(policy, "data-analyst", "/")).toBe(true);
    expect(canAccessRoute(policy, "data-analyst", "/users")).toBe(false);
    expect(canRunCommand(policy, "data-analyst", "traffic:view")).toBe(true);
    expect(canRunCommand(policy, "data-analyst", "users:manage")).toBe(false);
  });

  it("运维工程师 canary:read/canary:switch 授予边界", () => {
    expect(canRunCommand(policy, "ops-engineer", "traffic:view")).toBe(true);
    expect(canRunCommand(policy, "ops-engineer", "canary:read")).toBe(true);
    expect(canRunCommand(policy, "ops-engineer", "canary:switch")).toBe(false);
  });

  it("allowedRoutes/allowedCommands 展开通配且不重不漏", () => {
    const devRoutes = allowedRoutes(policy, "developer");
    expect(devRoutes).toContain("/theme");
    expect(devRoutes).not.toContain("/users");
    const superCmds = allowedCommands(policy, "super-admin");
    expect(superCmds).toHaveLength(policy.commands.length);
  });

  it("未知角色无任何授权（deny-by-default）", () => {
    expect(canAccessRoute(policy, "no-such-role", "/")).toBe(false);
    expect(canRunCommand(policy, "no-such-role", "monitor:view")).toBe(false);
    expect(allowedRoutes(policy, "no-such-role")).toHaveLength(0);
  });

  it("commandRisk：未注册命令视为 high", () => {
    expect(commandRisk(policy, "users:manage")).toBe("high");
    expect(commandRisk(policy, "gateway:view")).toBe("low");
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
    after.grants["data-analyst"].routes = ["/performance"];
    const diff = diffPolicy(before, after);
    expect(diff.length).toBeGreaterThan(0);
    const lostHome = diff.find((d) => d.kind === "route" && d.key === "/" && d.roleId === "data-analyst");
    expect(lostHome).toBeDefined();
    expect(lostHome!.before).toBe(true);
    expect(lostHome!.after).toBe(false);
  });

  it("相同策略 diff 为空", () => {
    expect(diffPolicy(createDefaultPolicy(), createDefaultPolicy())).toHaveLength(0);
  });

  it("命令授予变化可见", () => {
    const before = createDefaultPolicy();
    const after = createDefaultPolicy();
    after.grants["qa-engineer"].commands = [...after.grants["qa-engineer"].commands, "traffic:view"];
    const diff = diffPolicy(before, after);
    const gained = diff.find((d) => d.kind === "command" && d.key === "traffic:view" && d.roleId === "qa-engineer");
    expect(gained).toBeDefined();
    expect(gained!.before).toBe(false);
    expect(gained!.after).toBe(true);
  });
});
