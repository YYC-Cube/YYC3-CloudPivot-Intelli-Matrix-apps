/**
 * @file: schema.ts
 * @description: YYC³ Admin · RBAC 共享 Schema —— 家族级角色→路由/命令白名单矩阵（七应用共享契约 v1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [admin], [rbac], [schema], [shared]
 * @trace_id: YYC3-admin-rbac-20261007-001
 *
 * @brief: RBAC 策略共享 Schema（纯类型 + 默认注册表 + 校验器，零副作用可被六应用导入）
 *
 * @details:
 * - 矩阵模型：roles × (routes | commands) → grants（通配符："*" 全允许，"config:*" 前缀匹配）
 * - 本文件为七应用共享 schema 的**唯一定义者**（admin = 全量管理定义者），
 *   其余六应用 import 本文件或同步导入导出的 policy JSON 即可接入
 * - 序列化保证：policy 可 JSON.parse(JSON.stringify) 往返，无函数/Date/Symbol 字段
 */

// ============================================================
//  版本与常量
// ============================================================

export const RBAC_SCHEMA_VERSION = "1.0.0";

/** 家族级命名空间 —— 其余六应用挂载自身路由时使用本前缀 */
export const RBAC_FAMILY_NS = "yyc3";

// ============================================================
//  核心类型
// ============================================================

/** 授权键：路由为 path（"/users"），命令为 "domain:action"（"config:write"） */
export type RbacGrantKey = string;

export interface RbacRoleDef {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface RbacRouteDef {
  /** 路由 path（hash router 内路径，如 "/users"） */
  path: string;
  label: string;
  /** 所属应用命名空间（admin 自有路由用 "admin"，跨应用路由用应用 id） */
  app: string;
}

export interface RbacCommandDef {
  /** 命令键 "domain:action"，如 "config:write" */
  key: string;
  label: string;
  /** 风险等级：high 需二次确认（SelfHeal/终端桥共用该分级） */
  risk: "low" | "mid" | "high";
}

export interface RbacPolicy {
  version: string;
  /** 家族命名（导入导出标识） */
  family: string;
  updatedAt: string;
  roles: RbacRoleDef[];
  routes: RbacRouteDef[];
  commands: RbacCommandDef[];
  /** roleId → { routes: GrantKey[], commands: GrantKey[] }；元素支持 "*" 与 "prefix:*" 通配 */
  grants: Record<string, { routes: RbacGrantKey[]; commands: RbacGrantKey[] }>;
}

export interface PolicyValidationResult {
  ok: boolean;
  errors: string[];
}

// ============================================================
//  默认注册表（admin 13+1 路由 × 家族 8 角色）
// ============================================================

export const DEFAULT_ROLES: RbacRoleDef[] = [
  { id: "super-admin", name: "超级管理员", description: "全部权限（含 RBAC 治理）", color: "#ff3366" },
  { id: "ops-engineer", name: "运维工程师", description: "节点管理、部署、监控", color: "#ff6600" },
  { id: "developer", name: "开发者", description: "模型调用、配置与数据编辑", color: "#00d4ff" },
  { id: "data-analyst", name: "数据分析师", description: "数据查看、报表导出", color: "#00ff88" },
  { id: "qa-engineer", name: "测试工程师", description: "性能观测、PWA 验证", color: "#ffcc00" },
  { id: "ai-researcher", name: "AI 研究员", description: "模型配置、变量只读", color: "#aa55ff" },
  { id: "system-service", name: "系统服务", description: "API 调用、推理执行（机器账号）", color: "#4d94ff" },
  { id: "auto-ops", name: "自动化运维", description: "定时巡检、自动化任务执行", color: "#00b3a4" },
];

export const DEFAULT_ROUTES: RbacRouteDef[] = [
  { path: "/unified-settings", label: "统一设置", app: "admin" },
  { path: "/settings", label: "系统设置", app: "admin" },
  { path: "/users", label: "用户管理", app: "admin" },
  { path: "/audit", label: "操作审计", app: "admin" },
  { path: "/security", label: "安全监控", app: "admin" },
  { path: "/config-center", label: "配置中心", app: "admin" },
  { path: "/variables", label: "变量中心", app: "admin" },
  { path: "/env-config", label: "环境配置", app: "admin" },
  { path: "/data-editor", label: "数据编辑", app: "admin" },
  { path: "/performance", label: "性能监控", app: "admin" },
  { path: "/pwa", label: "PWA 状态", app: "admin" },
  { path: "/storage", label: "存储管理", app: "admin" },
  { path: "/theme", label: "主题定制", app: "admin" },
  { path: "/rbac", label: "RBAC 治理", app: "admin" },
];

export const DEFAULT_COMMANDS: RbacCommandDef[] = [
  { key: "settings:view", label: "查看设置", risk: "low" },
  { key: "settings:write", label: "修改设置", risk: "mid" },
  { key: "users:view", label: "查看用户", risk: "low" },
  { key: "users:manage", label: "用户增删改/锁定", risk: "high" },
  { key: "audit:view", label: "查看审计", risk: "low" },
  { key: "audit:export", label: "导出审计流水", risk: "mid" },
  { key: "security:scan", label: "安全扫描", risk: "mid" },
  { key: "config:read", label: "读取配置", risk: "low" },
  { key: "config:write", label: "写入配置", risk: "mid" },
  { key: "config:export", label: "导出配置", risk: "low" },
  { key: "config:import", label: "导入配置", risk: "high" },
  { key: "variables:read", label: "读取变量", risk: "low" },
  { key: "variables:write", label: "写入变量", risk: "mid" },
  { key: "env:read", label: "读取环境", risk: "low" },
  { key: "env:write", label: "写入环境", risk: "high" },
  { key: "data:read", label: "读取数据", risk: "low" },
  { key: "data:write", label: "写入数据", risk: "mid" },
  { key: "data:export", label: "导出数据", risk: "mid" },
  { key: "storage:manage", label: "存储管理", risk: "high" },
  { key: "pwa:manage", label: "PWA 管理", risk: "low" },
  { key: "performance:view", label: "查看性能", risk: "low" },
  { key: "theme:write", label: "主题定制", risk: "low" },
  { key: "rbac:manage", label: "RBAC 策略治理", risk: "high" },
];

// ============================================================
//  默认授权矩阵（对齐 UserManagement 六角色语义）
// ============================================================

const GRANTS: Record<string, { routes: string[]; commands: string[] }> = {
  "super-admin": { routes: ["*"], commands: ["*"] },
  "ops-engineer": {
    routes: ["/unified-settings", "/audit", "/security", "/config-center", "/env-config", "/performance", "/storage", "/pwa"],
    commands: ["config:*", "env:*", "storage:manage", "security:scan", "audit:view", "performance:view", "pwa:manage"],
  },
  "developer": {
    routes: ["/unified-settings", "/config-center", "/variables", "/env-config", "/data-editor", "/performance", "/theme"],
    commands: ["config:read", "config:export", "variables:*", "env:read", "data:write", "data:export", "performance:view", "theme:write"],
  },
  "data-analyst": {
    routes: ["/unified-settings", "/data-editor", "/performance"],
    commands: ["data:read", "data:export", "performance:view", "audit:view"],
  },
  "qa-engineer": {
    routes: ["/unified-settings", "/performance", "/pwa"],
    commands: ["performance:view", "pwa:manage", "data:read"],
  },
  "ai-researcher": {
    routes: ["/unified-settings", "/config-center", "/variables", "/performance"],
    commands: ["config:read", "variables:read", "performance:view"],
  },
  "system-service": {
    routes: ["/unified-settings", "/performance"],
    commands: ["config:read", "env:read", "data:read", "performance:view"],
  },
  "auto-ops": {
    routes: ["/unified-settings", "/audit", "/security", "/performance", "/storage", "/pwa"],
    commands: ["security:scan", "storage:manage", "pwa:manage", "audit:view", "performance:view"],
  },
};

/** 工厂：每次返回深拷贝，避免调用方共享可变引用 */
export function createDefaultPolicy(): RbacPolicy {
  return {
    version: RBAC_SCHEMA_VERSION,
    family: RBAC_FAMILY_NS,
    updatedAt: "2026-10-07T00:00:00.000Z",
    roles: DEFAULT_ROLES.map((r) => ({ ...r })),
    routes: DEFAULT_ROUTES.map((r) => ({ ...r })),
    commands: DEFAULT_COMMANDS.map((c) => ({ ...c })),
    grants: Object.fromEntries(
      Object.entries(GRANTS).map(([id, g]) => [id, { routes: [...g.routes], commands: [...g.commands] }]),
    ),
  };
}

// ============================================================
//  校验器（导入闸门：不过校验的 policy 拒绝落库）
// ============================================================

export function validatePolicy(input: unknown): PolicyValidationResult {
  const errors: string[] = [];
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["policy 必须为对象"] };
  }
  const p = input as Partial<RbacPolicy>;
  if (typeof p.version !== "string" || !/^\d+\.\d+\.\d+$/.test(p.version)) {
    errors.push("version 缺失或非 semver");
  }
  if (typeof p.family !== "string" || !p.family) {
    errors.push("family 缺失");
  }
  if (!Array.isArray(p.roles) || p.roles.length === 0) {
    errors.push("roles 必须为非空数组");
  } else {
    const ids = new Set<string>();
    for (const r of p.roles) {
      if (!r || typeof r.id !== "string" || !r.id) { errors.push("存在缺少 id 的角色"); break; }
      if (ids.has(r.id)) { errors.push(`角色 id 重复: ${r.id}`); }
      ids.add(r.id);
    }
  }
  if (!Array.isArray(p.routes) || !Array.isArray(p.commands)) {
    errors.push("routes / commands 必须为数组");
  }
  if (p.grants === null || typeof p.grants !== "object" || Array.isArray(p.grants)) {
    errors.push("grants 必须为对象");
  } else if (Array.isArray(p.roles)) {
    const roleIds = new Set(p.roles.map((r) => r?.id));
    for (const [rid, g] of Object.entries(p.grants)) {
      if (!roleIds.has(rid)) { errors.push(`grants 引用了未定义角色: ${rid}`); continue; }
      if (!g || !Array.isArray(g.routes) || !Array.isArray(g.commands)) {
        errors.push(`角色 ${rid} 的 grants.routes / grants.commands 必须为数组`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

/** 判定输入是否为可安全导入的 policy（校验通过 + 版本兼容主版本号） */
export function isImportable(input: unknown): input is RbacPolicy {
  const v = validatePolicy(input);
  if (!v.ok) { return false; }
  const major = (input as RbacPolicy).version.split(".")[0];
  return major === RBAC_SCHEMA_VERSION.split(".")[0];
}
