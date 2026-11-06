/**
 * @file: engine.ts
 * @description: YYC³ AI Assistant · RBAC 纯引擎 —— 路由/命令授权判定、通配匹配、策略 diff（零副作用）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rbac], [engine]
 * @trace_id: YYC3-ai-assistant-rbac-20261007-002
 *
 * @brief: RBAC 判定纯函数集 —— 家族内各应用接入时只需本文件 + schema（无 UI/store 依赖）
 */

import type { RbacGrantKey, RbacPolicy } from "./schema";

// ============================================================
//  通配匹配
// ============================================================

/**
 * 单键匹配：精确相等；"*" 全通；"prefix:*" 匹配 "prefix:anything"。
 * 命令键形如 "prompt:write"，前缀通配 "prompt:*" 只命中同域命令；
 * 路由键以 "/" 开头无冒号，前缀通配仅对含冒号的命令键有意义。
 */
export function matchGrant(grant: RbacGrantKey, key: string): boolean {
  if (grant === "*") { return true; }
  if (grant === key) { return true; }
  if (grant.endsWith(":*")) {
    const prefix = grant.slice(0, -1); // "prompt:"
    return key.startsWith(prefix);
  }
  return false;
}

function anyGrant(grants: RbacGrantKey[], key: string): boolean {
  return grants.some((g) => matchGrant(g, key));
}

// ============================================================
//  会话角色映射（Mock 认证 role → RBAC roleId）
// ============================================================

const AUTH_ROLE_MAP: Record<string, string> = {
  admin: "super-admin",
  developer: "developer",
  ghost: "super-admin",
  /** 空会话（未登录渲染/独立组件测试）fail-open 为超管，与 ghost 语义一致 */
  "": "super-admin",
};

/** Mock 登录态（admin/developer/ghost）→ RBAC 角色 id；未知角色回落 developer（最小权限） */
export function mapAuthRoleToRbacRole(authRole: string): string {
  return AUTH_ROLE_MAP[authRole] ?? "developer";
}

// ============================================================
//  判定
// ============================================================

export function canAccessRoute(policy: RbacPolicy, roleId: string, path: string): boolean {
  return anyGrant(policy.grants[roleId]?.routes ?? [], path);
}

export function canRunCommand(policy: RbacPolicy, roleId: string, command: string): boolean {
  return anyGrant(policy.grants[roleId]?.commands ?? [], command);
}

/** 角色的全部可达路由（展开通配为注册表中的具体 path，保持注册表顺序） */
export function allowedRoutes(policy: RbacPolicy, roleId: string): string[] {
  const grants = policy.grants[roleId]?.routes ?? [];
  return policy.routes.filter((r) => anyGrant(grants, r.path)).map((r) => r.path);
}

/** 角色的全部可执行命令（展开通配，保持注册表顺序） */
export function allowedCommands(policy: RbacPolicy, roleId: string): string[] {
  const grants = policy.grants[roleId]?.commands ?? [];
  return policy.commands.filter((c) => anyGrant(grants, c.key)).map((c) => c.key);
}

/** 命令风险等级（未注册命令视为 high —— 白名单外默认最高风险） */
export function commandRisk(policy: RbacPolicy, command: string): "low" | "mid" | "high" {
  return policy.commands.find((c) => c.key === command)?.risk ?? "high";
}

// ============================================================
//  策略 diff（导入预览 / 审计）
// ============================================================

export interface PolicyDiffEntry {
  kind: "route" | "command";
  key: string;
  roleId: string;
  before: boolean;
  after: boolean;
}

export function diffPolicy(before: RbacPolicy, after: RbacPolicy): PolicyDiffEntry[] {
  const entries: PolicyDiffEntry[] = [];
  const roleIds = new Set([...Object.keys(before.grants), ...Object.keys(after.grants)]);
  for (const roleId of roleIds) {
    for (const route of after.routes) {
      const b = canAccessRoute(before, roleId, route.path);
      const a = canAccessRoute(after, roleId, route.path);
      if (b !== a) { entries.push({ kind: "route", key: route.path, roleId, before: b, after: a }); }
    }
    for (const cmd of after.commands) {
      const b = canRunCommand(before, roleId, cmd.key);
      const a = canRunCommand(after, roleId, cmd.key);
      if (b !== a) { entries.push({ kind: "command", key: cmd.key, roleId, before: b, after: a }); }
    }
  }
  return entries;
}
