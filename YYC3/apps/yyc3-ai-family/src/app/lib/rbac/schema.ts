/**
 * @file: schema.ts
 * @description: YYC³ AI Family · RBAC 共享 Schema —— 家族级角色→路由/命令白名单矩阵（七应用共享契约 v1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-family], [rbac], [schema], [shared]
 * @trace_id: YYC3-ai-family-rbac-20261007-001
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

/** 授权键：路由为 path（"/users"），命令为 "domain:action"（"family:write"） */
export type RbacGrantKey = string;

export interface RbacRoleDef {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface RbacRouteDef {
  /** 路由 path（hash router 内路径，如 "/ai-family/home"） */
  path: string;
  label: string;
  /** 所属应用命名空间（本应用自有路由用 "ai-family"） */
  app: string;
}

export interface RbacCommandDef {
  /** 命令键 "domain:action"，如 "family:write" */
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
//  默认注册表（ai-family 24 路由 × 家族 8 角色）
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
  { path: "/ai-family", label: "AI 家庭门户", app: "ai-family" },
  { path: "/ai-family/home", label: "家庭首页", app: "ai-family" },
  { path: "/ai-family/center", label: "家庭中心", app: "ai-family" },
  { path: "/ai-family/planning", label: "家庭规划", app: "ai-family" },
  { path: "/ai-family/chat", label: "家庭聊天", app: "ai-family" },
  { path: "/ai-family/share", label: "家庭共享", app: "ai-family" },
  { path: "/ai-family/learn", label: "家庭学习", app: "ai-family" },
  { path: "/ai-family/music", label: "家庭音乐", app: "ai-family" },
  { path: "/ai-family/growth", label: "成长记录", app: "ai-family" },
  { path: "/ai-family/phone", label: "亲情通话", app: "ai-family" },
  { path: "/ai-family/fun", label: "家庭娱乐", app: "ai-family" },
  { path: "/ai-family/activities", label: "家庭活动", app: "ai-family" },
  { path: "/ai-family/comm", label: "家庭通讯", app: "ai-family" },
  { path: "/ai-family/voice", label: "语音助手", app: "ai-family" },
  { path: "/ai-family/data", label: "家庭数据", app: "ai-family" },
  { path: "/ai-family/models", label: "模型管理", app: "ai-family" },
  { path: "/ai-family/settings", label: "家庭设置", app: "ai-family" },
  { path: "/ai-family/hotel", label: "家庭旅馆", app: "ai-family" },
  { path: "/ai-family/cluster", label: "集群管理", app: "ai-family" },
  { path: "/users", label: "用户管理", app: "ai-family" },
  { path: "/settings", label: "系统设置", app: "ai-family" },
  { path: "/theme", label: "主题定制", app: "ai-family" },
  { path: "/storage", label: "存储管理", app: "ai-family" },
  { path: "/data-editor", label: "数据编辑", app: "ai-family" },
  { path: "/rbac", label: "RBAC 策略", app: "ai-family" },
];

export const DEFAULT_COMMANDS: RbacCommandDef[] = [
  { key: "family:read", label: "查看家庭档案", risk: "low" },
  { key: "family:write", label: "编辑家庭档案", risk: "mid" },
  { key: "chat:send", label: "发送家庭消息", risk: "low" },
  { key: "music:manage", label: "音乐库管理", risk: "mid" },
  { key: "voice:manage", label: "语音配置管理", risk: "mid" },
  { key: "memory:write", label: "家庭记忆写入", risk: "mid" },
  { key: "models:invoke", label: "模型调用", risk: "mid" },
  { key: "models:manage", label: "模型配置管理", risk: "high" },
  { key: "automation:execute", label: "自动化任务执行", risk: "high" },
  { key: "data:export", label: "导出家庭数据", risk: "mid" },
  { key: "storage:manage", label: "存储管理", risk: "high" },
  { key: "users:manage", label: "用户增删改/锁定", risk: "high" },
  { key: "rbac:import", label: "导入 RBAC 策略", risk: "high" },
];

// ============================================================
//  默认授权矩阵（对齐家族八角色语义，每角色至少可达家庭门户）
// ============================================================

const GRANTS: Record<string, { routes: string[]; commands: string[] }> = {
  "super-admin": { routes: ["*"], commands: ["*"] },
  "ops-engineer": {
    routes: ["/ai-family", "/ai-family/cluster", "/ai-family/data", "/settings", "/storage"],
    commands: ["family:read", "data:export", "storage:manage"],
  },
  "developer": {
    routes: ["/ai-family", "/ai-family/models", "/ai-family/data", "/ai-family/settings", "/theme", "/data-editor"],
    commands: ["family:write", "models:invoke", "models:manage", "data:export"],
  },
  "data-analyst": {
    routes: ["/ai-family", "/ai-family/data", "/ai-family/growth"],
    commands: ["family:read", "data:export"],
  },
  "qa-engineer": {
    routes: ["/ai-family", "/ai-family/fun", "/ai-family/voice"],
    commands: ["family:read", "voice:manage"],
  },
  "ai-researcher": {
    routes: ["/ai-family", "/ai-family/models", "/ai-family/center"],
    commands: ["family:read", "models:invoke"],
  },
  "system-service": {
    routes: ["/ai-family", "/ai-family/comm"],
    commands: ["family:read", "chat:send", "models:invoke", "automation:execute"],
  },
  "auto-ops": {
    routes: ["/ai-family", "/ai-family/cluster", "/ai-family/data", "/storage"],
    commands: ["family:read", "automation:execute", "storage:manage"],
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
