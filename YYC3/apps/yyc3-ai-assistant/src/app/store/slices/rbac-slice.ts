/**
 * @file: rbac-slice.ts
 * @description: YYC³ AI Assistant · RBAC 策略 Zustand Slice —— 策略持久化 + 变更历史（审计）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rbac], [store]
 * @trace_id: YYC3-ai-assistant-rbac-20261007-004
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createDefaultPolicy, validatePolicy, isImportable } from "../../lib/rbac/schema";
import { diffPolicy, type PolicyDiffEntry } from "../../lib/rbac/engine";
import type { RbacPolicy } from "../../lib/rbac/schema";

const HISTORY_CAP = 50;

export interface RbacChangeRecord {
  at: string;
  actor: string;
  summary: string;
  diffCount: number;
}

export interface RbacSlice {
  policy: RbacPolicy;
  history: RbacChangeRecord[];
  /** 角色-路由授权开关（全量替换该角色 routes 授予） */
  setRoleRoutes: (roleId: string, routes: string[]) => void;
  toggleRoleRoute: (roleId: string, path: string) => void;
  setRoleCommands: (roleId: string, commands: string[]) => void;
  toggleRoleCommand: (roleId: string, command: string) => void;
  /** 导入：返回 null=成功，否则为错误列表（校验拒绝落库） */
  importPolicy: (json: string, actor: string) => string[] | null;
  exportPolicy: () => string;
  /** 导入预览：不落库，仅计算 diff */
  previewImport: (json: string) => { ok: boolean; errors: string[]; diff: PolicyDiffEntry[] };
  resetPolicy: (actor: string) => void;
}

function withChange(state: RbacSlice, next: RbacPolicy, actor: string, summary: string): Partial<RbacSlice> {
  const diff = diffPolicy(state.policy, next);
  const record: RbacChangeRecord = {
    at: new Date().toISOString(),
    actor: actor || "system",
    summary,
    diffCount: diff.length,
  };
  return {
    policy: { ...next, updatedAt: new Date().toISOString() },
    history: [record, ...state.history].slice(0, HISTORY_CAP),
  };
}

function clonePolicy(p: RbacPolicy): RbacPolicy {
  return {
    ...p,
    roles: p.roles.map((r) => ({ ...r })),
    routes: p.routes.map((r) => ({ ...r })),
    commands: p.commands.map((c) => ({ ...c })),
    grants: Object.fromEntries(
      Object.entries(p.grants).map(([id, g]) => [id, { routes: [...g.routes], commands: [...g.commands] }]),
    ),
  };
}

export const useRbacSlice = create<RbacSlice>()(
  persist(
    (set, get) => ({
      policy: createDefaultPolicy(),
      history: [],

      setRoleRoutes: (roleId, routes) => set((s) => {
        const next = clonePolicy(s.policy);
        if (!next.grants[roleId]) { next.grants[roleId] = { routes: [], commands: [] }; }
        next.grants[roleId].routes = [...routes];
        return withChange(s, next, "current-user", `更新角色路由授权: ${roleId}`);
      }),

      toggleRoleRoute: (roleId, path) => set((s) => {
        const next = clonePolicy(s.policy);
        if (!next.grants[roleId]) { next.grants[roleId] = { routes: [], commands: [] }; }
        const routes = next.grants[roleId].routes;
        const idx = routes.findIndex((g) => g === path || g === "*");
        if (idx >= 0 && routes[idx] === "*") {
          // 从全通收窄：展开为除该 path 外的全部注册路由
          next.grants[roleId].routes = next.routes.map((r) => r.path).filter((p) => p !== path);
        } else if (routes.includes(path)) {
          next.grants[roleId].routes = routes.filter((p) => p !== path);
        } else {
          next.grants[roleId].routes = [...routes, path];
        }
        return withChange(s, next, "current-user", `切换角色路由授权: ${roleId} @ ${path}`);
      }),

      setRoleCommands: (roleId, commands) => set((s) => {
        const next = clonePolicy(s.policy);
        if (!next.grants[roleId]) { next.grants[roleId] = { routes: [], commands: [] }; }
        next.grants[roleId].commands = [...commands];
        return withChange(s, next, "current-user", `更新角色命令白名单: ${roleId}`);
      }),

      toggleRoleCommand: (roleId, command) => set((s) => {
        const next = clonePolicy(s.policy);
        if (!next.grants[roleId]) { next.grants[roleId] = { routes: [], commands: [] }; }
        const cmds = next.grants[roleId].commands;
        const hasStar = cmds.includes("*");
        if (hasStar) {
          // 从全通收窄：展开为除该命令外的全部注册命令
          next.grants[roleId].commands = next.commands.map((c) => c.key).filter((k) => k !== command);
        } else if (cmds.includes(command)) {
          next.grants[roleId].commands = cmds.filter((k) => k !== command);
        } else {
          next.grants[roleId].commands = [...cmds, command];
        }
        return withChange(s, next, "current-user", `切换角色命令授权: ${roleId} @ ${command}`);
      }),

      previewImport: (json) => {
        try {
          const parsed: unknown = JSON.parse(json);
          const v = validatePolicy(parsed);
          if (!v.ok) { return { ok: false, errors: v.errors, diff: [] }; }
          const diff = diffPolicy(get().policy, parsed as RbacPolicy);
          return { ok: true, errors: [], diff };
        } catch (e) {
          return { ok: false, errors: [`JSON 解析失败: ${(e as Error).message}`], diff: [] };
        }
      },

      importPolicy: (json, actor) => {
        try {
          const parsed: unknown = JSON.parse(json);
          if (!isImportable(parsed)) {
            const v = validatePolicy(parsed);
            return v.ok ? ["主版本号不兼容，拒绝导入"] : v.errors;
          }
          set((s) => withChange(s, parsed as RbacPolicy, actor, "导入 RBAC 策略"));
          return null;
        } catch (e) {
          return [`JSON 解析失败: ${(e as Error).message}`];
        }
      },

      exportPolicy: () => JSON.stringify(get().policy, null, 2),

      resetPolicy: (actor) => set((s) => withChange(s, createDefaultPolicy(), actor, "重置为默认策略")),
    }),
    {
      name: "yyc3:ai-assistant:rbac",
      partialize: (state) => ({ policy: state.policy, history: state.history }),
    },
  ),
);
