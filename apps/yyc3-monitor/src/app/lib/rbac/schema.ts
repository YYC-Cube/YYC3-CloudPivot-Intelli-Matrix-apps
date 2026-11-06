/**
 * @file: schema.ts
 * @description: YYC³ Monitor · RBAC 共享 Schema —— 家族级角色→路由/命令白名单矩阵（七应用共享契约 v1）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [monitor], [rbac], [schema], [shared]
 * @trace_id: YYC3-monitor-rbac-20261007-001
 *
 * @brief: RBAC 策略共享 Schema（纯类型 + 默认注册表 + 校验器，零副作用同构分发）
 *
 * @details:
 * - 矩阵模型：roles × (routes | commands) → grants（通配符："*" 全允许，"alerts:*" 前缀匹配）
 * - 本文件与 yyc3-admin 的家族 schema 同构（七应用各自持有副本，禁止跨应用 import），
 *   八角色定义与 admin 保持完全一致；本应用注册监控中心域的 14 条路由与 14 条命令
 * - 序列化保证：policy 可 JSON.parse(JSON.stringify) 往返，无函数/Date/Symbol 字段
 */

// ============================================================
//  版本与常量
// ============================================================

export const RBAC_SCHEMA_VERSION = "1.0.0";

/** 家族级命名空间 —— 七应用共享同一前缀，策略导入导出以此标识 */
export const RBAC_FAMILY_NS = "yyc3";

// ============================================================
//  核心类型
// ============================================================

/** 授权键：路由为 path（"/patrol"），命令为 "domain:action"（"alerts:write"） */
export type RbacGrantKey = string;

export interface RbacRoleDef {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface RbacRouteDef {
  /** 路由 path（hash router 内路径，如 "/patrol"） */
  path: string;
  label: string;
  /** 所属应用命名空间（monitor 自有路由用 "monitor"） */
  app: string;
}

export interface RbacCommandDef {
  /** 命令键 "domain:action"，如 "alerts:write" */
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
//  默认注册表（monitor 14 路由 × 家族 8 角色）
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
  { path: "/", label: "数据监控", app: "monitor" },
  { path: "/patrol", label: "巡检看板", app: "monitor" },
  { path: "/alerts", label: "告警规则", app: "monitor" },
  { path: "/follow-up", label: "跟进面板", app: "monitor" },
  { path: "/follow-up-manager", label: "跟进管理", app: "monitor" },
  { path: "/ai", label: "AI 建议", app: "monitor" },
  { path: "/sdk-chat", label: "SDK 对话", app: "monitor" },
  { path: "/connection-monitor", label: "连接监控", app: "monitor" },
  { path: "/settings", label: "系统设置", app: "monitor" },
  { path: "/users", label: "用户管理", app: "monitor" },
  { path: "/theme", label: "主题定制", app: "monitor" },
  { path: "/performance", label: "性能监控", app: "monitor" },
  { path: "/prometheus", label: "Prometheus 抓取", app: "monitor" },
  { path: "/rbac", label: "RBAC 策略", app: "monitor" },
];

export const DEFAULT_COMMANDS: RbacCommandDef[] = [
  { key: "monitor:view", label: "查看监控数据", risk: "low" },
  { key: "patrol:run", label: "执行巡检", risk: "mid" },
  { key: "alerts:read", label: "读取告警", risk: "low" },
  { key: "alerts:write", label: "写入告警规则", risk: "mid" },
  { key: "followup:read", label: "读取跟进", risk: "low" },
  { key: "followup:write", label: "写入跟进", risk: "mid" },
  { key: "followup:delete", label: "删除跟进", risk: "high" },
  { key: "ai:invoke", label: "调用 AI 分析", risk: "mid" },
  { key: "connection:manage", label: "连接管理", risk: "high" },
  { key: "users:manage", label: "用户增删改/锁定", risk: "high" },
  { key: "settings:write", label: "修改设置", risk: "mid" },
  { key: "performance:view", label: "查看性能", risk: "low" },
  { key: "prometheus:export", label: "导出指标", risk: "low" },
  { key: "rbac:import", label: "导入 RBAC 策略", risk: "high" },
];

// ============================================================
//  默认授权矩阵（对齐家族八角色语义，人人可达首页）
// ============================================================

const GRANTS: Record<string, { routes: string[]; commands: string[] }> = {
  "super-admin": { routes: ["*"], commands: ["*"] },
  "ops-engineer": {
    routes: ["/", "/patrol", "/alerts", "/follow-up", "/follow-up-manager", "/connection-monitor", "/performance", "/prometheus"],
    commands: ["monitor:view", "patrol:*", "alerts:*", "connection:manage", "performance:view", "prometheus:export"],
  },
  "developer": {
    routes: ["/", "/patrol", "/alerts", "/follow-up", "/follow-up-manager", "/ai", "/sdk-chat", "/connection-monitor", "/settings", "/theme", "/performance", "/prometheus"],
    commands: ["monitor:view", "alerts:write", "followup:*", "ai:invoke", "settings:write", "performance:view", "prometheus:export"],
  },
  "data-analyst": {
    routes: ["/", "/patrol", "/performance"],
    commands: ["monitor:view", "followup:read", "alerts:read", "performance:view"],
  },
  "qa-engineer": {
    routes: ["/", "/alerts", "/performance"],
    commands: ["monitor:view", "alerts:read", "performance:view"],
  },
  "ai-researcher": {
    routes: ["/", "/ai", "/sdk-chat", "/performance"],
    commands: ["monitor:view", "ai:invoke", "performance:view"],
  },
  "system-service": {
    routes: ["/", "/performance"],
    commands: ["monitor:view", "alerts:read", "performance:view"],
  },
  "auto-ops": {
    routes: ["/", "/patrol", "/alerts", "/connection-monitor", "/performance"],
    commands: ["monitor:view", "patrol:run", "alerts:read", "alerts:write", "connection:manage", "performance:view"],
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
