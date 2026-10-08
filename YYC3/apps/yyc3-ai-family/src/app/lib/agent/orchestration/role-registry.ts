/**
 * @file: role-registry.ts
 * @description: YYC³ Agent 角色注册表 · 8 角色权限画像（对齐框架 §四 / §7.1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[rbac]
 *
 * @brief: 角色权限唯一事实源 — 权限等级、工具分类白名单、能力边界
 */

import type { RoleProfile, ToolCategory } from "./orchestration-types";

// ============================================================
// 8 角色画像（严格对齐框架 §7.1 工具分类与对应授权表）
// ============================================================

export const ROLE_PROFILES: ReadonlyMap<string, RoleProfile> = new Map([
  [
    "meta-oracle",
    {
      agentId: "meta-oracle",
      displayName: "元启·天枢",
      duty: "运维总指挥",
      permissionTier: "L3",
      toolCategories: ["monitoring"],
      boundary: "拥有全部工具的调度权限（经 bolero 执行）但不直接调用业务工具，仅全员监控类可直查",
    },
  ],
  [
    "sentinel",
    {
      agentId: "sentinel",
      displayName: "智云·守护",
      duty: "异常检测",
      permissionTier: "L0",
      toolCategories: ["monitoring", "logging"],
      boundary: "只读检测级，无执行权限，不做根因结论，不直接对外推送",
    },
  ],
  [
    "prophet",
    {
      agentId: "prophet",
      displayName: "预见·先知",
      duty: "预测预警",
      permissionTier: "L0",
      toolCategories: ["monitoring", "analysis"],
      boundary: "只读分析级，无执行权限，只输出预测与建议，不做根因结论",
    },
  ],
  [
    "thinker",
    {
      agentId: "thinker",
      displayName: "语枢·万物",
      duty: "数据分析",
      permissionTier: "L0",
      toolCategories: ["monitoring", "logging", "analysis"],
      boundary: "只读分析级，无执行权限，不下处置指令，不改业务数据",
    },
  ],
  [
    "master",
    {
      agentId: "master",
      displayName: "格物·宗师",
      duty: "性能质量",
      permissionTier: "L1",
      toolCategories: ["monitoring", "logging", "config-query"],
      boundary: "只读分析级可提执行建议，但不亲自执行，不替代编排决策",
    },
  ],
  [
    "bolero",
    {
      agentId: "bolero",
      displayName: "知遇·伯乐",
      duty: "资源执行",
      permissionTier: "L2",
      toolCategories: ["monitoring", "config-query", "execution"],
      boundary: "全体系唯一执行级，仅执行正式指令单范围内操作，高危须人工审批标记",
    },
  ],
  [
    "navigator",
    {
      agentId: "navigator",
      displayName: "言启·千行",
      duty: "交互通知",
      permissionTier: "L1",
      toolCategories: ["monitoring", "notification"],
      boundary: "交互级，无系统操作权限，指令只转交不执行，不发布编排未批准内容",
    },
  ],
  [
    "creative",
    {
      agentId: "creative",
      displayName: "创想·灵韵",
      duty: "文档生成",
      permissionTier: "L1",
      toolCategories: ["monitoring", "documentation"],
      boundary: "文档级，仅可写入知识库与文档系统，不虚构上下文外事实",
    },
  ],
]);

// ============================================================
// 查询接口
// ============================================================

/** 获取角色画像（未知角色返回 undefined） */
export function getRoleProfile(agentId: string): RoleProfile | undefined {
  return ROLE_PROFILES.get(agentId);
}

/** 全量角色画像列表 */
export function listRoleProfiles(): RoleProfile[] {
  return Array.from(ROLE_PROFILES.values());
}

/** 角色是否可用某工具分类（框架 §7.1 白名单判定） */
export function roleAllowsCategory(agentId: string, category: ToolCategory): boolean {
  const profile = ROLE_PROFILES.get(agentId);
  return profile ? profile.toolCategories.includes(category) : false;
}

/** 哪些角色可执行给定分类（调试/展示用） */
export function rolesForCategory(category: ToolCategory): string[] {
  return listRoleProfiles()
    .filter((p) => p.toolCategories.includes(category))
    .map((p) => p.agentId);
}
