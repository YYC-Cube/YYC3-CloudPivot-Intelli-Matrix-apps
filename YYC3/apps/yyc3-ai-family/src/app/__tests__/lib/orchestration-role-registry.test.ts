/**
 * @file: orchestration-role-registry.test.ts
 * @description: 角色注册表测试 · 8 角色权限画像对齐框架 §7.1
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[rbac]
 */

import { describe, expect, it } from "vitest";
import {
  ROLE_PROFILES,
  getRoleProfile,
  listRoleProfiles,
  roleAllowsCategory,
  rolesForCategory,
} from "../../lib/agent/orchestration/role-registry";

describe("role-registry", () => {
  it("包含全部 8 个角色", () => {
    expect(listRoleProfiles()).toHaveLength(8);
    for (const id of ["meta-oracle", "sentinel", "prophet", "thinker", "master", "bolero", "navigator", "creative"]) {
      expect(getRoleProfile(id)?.agentId).toBe(id);
    }
  });

  it("权限等级对齐框架：meta-oracle L3 / bolero L2 / 检测分析 L0", () => {
    expect(getRoleProfile("meta-oracle")?.permissionTier).toBe("L3");
    expect(getRoleProfile("bolero")?.permissionTier).toBe("L2");
    expect(getRoleProfile("sentinel")?.permissionTier).toBe("L0");
    expect(getRoleProfile("prophet")?.permissionTier).toBe("L0");
    expect(getRoleProfile("thinker")?.permissionTier).toBe("L0");
    expect(getRoleProfile("master")?.permissionTier).toBe("L1");
    expect(getRoleProfile("navigator")?.permissionTier).toBe("L1");
    expect(getRoleProfile("creative")?.permissionTier).toBe("L1");
  });

  it("执行类工具仅 bolero 可用（§7.1 白名单）", () => {
    expect(rolesForCategory("execution")).toEqual(["bolero"]);
    expect(roleAllowsCategory("bolero", "execution")).toBe(true);
    expect(roleAllowsCategory("meta-oracle", "execution")).toBe(false);
    expect(roleAllowsCategory("master", "execution")).toBe(false);
  });

  it("监控观测类全员可用，日志类限 sentinel/thinker/master", () => {
    expect(rolesForCategory("monitoring")).toHaveLength(8);
    expect(rolesForCategory("logging").sort()).toEqual(["master", "sentinel", "thinker"]);
  });

  it("分析类限 prophet/thinker；文档类限 creative；通知类限 navigator", () => {
    expect(rolesForCategory("analysis").sort()).toEqual(["prophet", "thinker"]);
    expect(rolesForCategory("documentation")).toEqual(["creative"]);
    expect(rolesForCategory("notification")).toEqual(["navigator"]);
  });

  it("未知角色无任何授权", () => {
    expect(getRoleProfile("unknown-agent")).toBeUndefined();
    expect(roleAllowsCategory("unknown-agent", "monitoring")).toBe(false);
  });

  it("角色画像包含能力边界声明", () => {
    for (const profile of ROLE_PROFILES.values()) {
      expect(profile.boundary.length).toBeGreaterThan(5);
      expect(profile.duty.length).toBeGreaterThan(0);
    }
  });
});
