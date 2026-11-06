/**
 * @file: schema.ts
 * @description: YYC³ Dev · RBAC 共享 Schema —— 家族级角色→路由/命令白名单矩阵（七应用共享契约 v1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [rbac], [schema], [shared]
 * @trace_id: YYC3-dev-rbac-20261007-001
 *
 * @brief: RBAC 策略共享 Schema（纯类型 + 默认注册表 + 校验器，零副作用可被其他应用导入）
 *
 * @details:
 * - 矩阵模型：roles × (routes | commands) → grants（通配符："*" 全允许，"config:*" 前缀匹配）
 * - 本文件为家族级 schema 在本应用的**同构分发副本**（与 admin 定义者保持契约一致），
 *   七应用相互独立、不跨应用 import，共享靠同构文件 + 统一命名空间
 * - 序列化保证：policy 可 JSON.parse(JSON.stringify) 往返，无函数/Date/Symbol 字段
 */

// ============================================================
//  版本与常量
// ============================================================

export const RBAC_SCHEMA_VERSION = "1.0.0";

/** 家族级命名空间 —— 七应用挂载自身路由时使用本前缀 */
export const RBAC_FAMILY_NS = "yyc3";

// ============================================================
//  核心类型
// ============================================================

/** 授权键：路由为 path（"/users"），命令为 "domain:action"（"terminal:execute"） */
export type RbacGrantKey = string;

export interface RbacRoleDef {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface RbacRouteDef {
  /** 路由 path（hash router 内路径，如 "/ide"） */
  path: string;
  label: string;
  /** 所属应用命名空间（本应用自有路由用 "dev"） */
  app: string;
}

export interface RbacCommandDef {
  /** 命令键 "domain:action"，如 "terminal:execute" */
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
//  默认注册表（dev 13 路由 × 家族 8 角色）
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
  { path: "/", label: "IDE 工作台", app: "dev" },
  { path: "/ide", label: "IDE 面板", app: "dev" },
  { path: "/terminal", label: "终端", app: "dev" },
  { path: "/theme", label: "主题定制", app: "dev" },
  { path: "/design-system", label: "设计系统", app: "dev" },
  { path: "/dev-guide", label: "开发指南", app: "dev" },
  { path: "/architecture", label: "架构审计", app: "dev" },
  { path: "/refactoring", label: "重构报告", app: "dev" },
  { path: "/agent", label: "Agent 面板", app: "dev" },
  { path: "/settings", label: "系统设置", app: "dev" },
  { path: "/users", label: "用户管理", app: "dev" },
  { path: "/config-center", label: "配置中心", app: "dev" },
  { path: "/variables", label: "变量中心", app: "dev" },
  { path: "/rbac", label: "RBAC 策略", app: "dev" },
];

export const DEFAULT_COMMANDS: RbacCommandDef[] = [
  { key: "ide:open", label: "打开 IDE 工作区", risk: "low" },
  { key: "file:write", label: "写入文件", risk: "mid" },
  { key: "terminal:execute", label: "终端命令执行", risk: "high" },
  { key: "agent:run", label: "运行 Agent 任务", risk: "high" },
  { key: "design:preview", label: "设计系统预览", risk: "low" },
  { key: "config:read", label: "读取配置", risk: "low" },
  { key: "config:write", label: "写入配置", risk: "mid" },
  { key: "variables:read", label: "读取变量", risk: "low" },
  { key: "variables:write", label: "写入变量", risk: "mid" },
  { key: "build:run", label: "触发构建", risk: "mid" },
  { key: "data:export", label: "导出报告数据", risk: "mid" },
  { key: "users:manage", label: "用户增删改/锁定", risk: "high" },
  { key: "rbac:import", label: "导入 RBAC 策略", risk: "high" },
];

// ============================================================
//  默认授权矩阵（对齐家族八角色语义，每角色至少可达 IDE 工作台；
//  /agent 为高危路由，仅 super-admin 与 developer 默认授予）
// ============================================================

const GRANTS: Record<string, { routes: string[]; commands: string[] }> = {
  "super-admin": { routes: ["*"], commands: ["*"] },
  "ops-engineer": {
    routes: ["/", "/ide", "/terminal", "/settings", "/config-center"],
    commands: ["config:read", "config:write", "terminal:execute", "build:run"],
  },
  "developer": {
    routes: ["/", "/ide", "/terminal", "/theme", "/design-system", "/dev-guide", "/architecture", "/refactoring", "/agent", "/variables", "/config-center"],
    commands: ["ide:open", "file:write", "terminal:execute", "agent:run", "design:preview", "config:read", "config:write", "variables:read", "variables:write", "build:run"],
  },
  "data-analyst": {
    routes: ["/", "/ide", "/architecture", "/refactoring"],
    commands: ["config:read", "data:export"],
  },
  "qa-engineer": {
    routes: ["/", "/ide", "/design-system", "/dev-guide"],
    commands: ["config:read", "design:preview"],
  },
  "ai-researcher": {
    routes: ["/", "/ide", "/variables"],
    commands: ["config:read", "variables:read"],
  },
  "system-service": {
    routes: ["/", "/ide"],
    commands: ["ide:open", "file:write", "build:run"],
  },
  "auto-ops": {
    routes: ["/", "/ide", "/terminal", "/architecture", "/settings", "/config-center"],
    commands: ["config:read", "config:write", "terminal:execute", "build:run", "data:export"],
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
