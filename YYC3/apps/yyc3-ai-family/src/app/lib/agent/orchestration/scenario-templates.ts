/**
 * @file: scenario-templates.ts
 * @description: 场景编排模板 · 四模式 × 电商典型场景（框架 §三 / §10）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[orchestration],[scenario]
 *
 * @brief: 模板化编排（§11.2）— 场景匹配引擎 + 四个内置模板 + 通用兜底
 */

import type { OpsEvent, ScenarioTemplate } from "./orchestration-types";

// ============================================================
// 内置场景模板（对齐框架 §10 三个典型场景 + §3.4 资源协商）
// ============================================================

/** 场景一：支付接口异常故障处置（层级指挥模式，§10.1） */
const PAYMENT_FAULT: ScenarioTemplate = {
  id: "core-api-fault",
  name: "核心接口故障处置",
  mode: "hierarchical",
  matchKeywords: ["支付", "下单", "接口异常", "错误率", "payment", "error_rate", "超时"],
  matchTiers: ["P0", "P1"],
  steps: [
    { stepId: "notify-first",   assignee: "navigator",  description: "立即推送一级告警", category: "notification", dependsOn: [], optional: true },
    { stepId: "trend-judge",    assignee: "prophet",    description: "判断流量趋势与持续性", category: "analysis", dependsOn: [] },
    { stepId: "rca-analyze",    assignee: "thinker",    description: "关联日志与订单数据分析根因", category: "analysis", dependsOn: [] },
    { stepId: "perf-plan",      assignee: "master",     description: "分析性能瓶颈输出技术方案", category: "logging", dependsOn: [] },
    { stepId: "execute-fix",    assignee: "bolero",     description: "执行处置（扩容/限流/切流）", category: "execution", dependsOn: ["trend-judge", "rca-analyze", "perf-plan"] },
    { stepId: "progress-cast",  assignee: "navigator",  description: "播报处置进度", category: "notification", dependsOn: ["execute-fix"], optional: true },
    { stepId: "verify-recover", assignee: "master",     description: "校验指标恢复", category: "monitoring", dependsOn: ["execute-fix"] },
    { stepId: "report-archive", assignee: "creative",   description: "生成故障报告并沉淀知识库", category: "documentation", dependsOn: ["verify-recover"] },
  ],
  successCriteria: "核心指标回落至阈值内且 master 校验通过",
  verifyAssignee: "master",
};

/** 场景二：大促前容量评估与资源扩容（并行协作模式，§10.2） */
const CAPACITY_ASSESSMENT: ScenarioTemplate = {
  id: "capacity-assessment",
  name: "大促容量评估与扩容",
  mode: "parallel",
  matchKeywords: ["大促", "容量", "扩容", "峰值", "capacity", "保障"],
  steps: [
    { stepId: "traffic-forecast", assignee: "prophet",  description: "各链路流量预测与峰值测算", category: "analysis", dependsOn: [] },
    { stepId: "perf-ceiling",     assignee: "master",   description: "各模块性能瓶颈与容量上限评估", category: "monitoring", dependsOn: [] },
    { stepId: "resource-inventory", assignee: "bolero", description: "现有资源盘点与扩容成本测算", category: "config-query", dependsOn: [] },
    { stepId: "history-benchmark", assignee: "thinker", description: "历史大促数据对标分析", category: "analysis", dependsOn: [] },
    { stepId: "human-review",     assignee: "navigator", description: "输出方案至运维主管审核", category: "notification", dependsOn: ["traffic-forecast", "perf-ceiling", "resource-inventory", "history-benchmark"] },
    { stepId: "capacity-report",  assignee: "creative", description: "生成容量评估与扩容报告", category: "documentation", dependsOn: ["human-review"] },
  ],
  successCriteria: "扩容方案生成并经人工审核确认",
  verifyAssignee: "master",
};

/** 场景三：每日库存对账巡检（链式流转模式，§10.3） */
const INVENTORY_RECONCILIATION: ScenarioTemplate = {
  id: "inventory-reconciliation",
  name: "库存对账巡检",
  mode: "chain",
  matchKeywords: ["对账", "库存", "差异", "reconciliation", "巡检"],
  steps: [
    { stepId: "data-pull",    assignee: "thinker",   description: "拉取昨日订单/库存/履约三方数据", category: "analysis", dependsOn: [] },
    { stepId: "recon-check",  assignee: "thinker",   description: "执行自动对账标记差异订单", category: "analysis", dependsOn: ["data-pull"] },
    { stepId: "diff-analyze", assignee: "master",    description: "分析差异原因分类定位", category: "logging", dependsOn: ["recon-check"] },
    { stepId: "ticket-create", assignee: "navigator", description: "生成差异工单推送对应团队", category: "notification", dependsOn: ["diff-analyze"] },
    { stepId: "recon-report", assignee: "creative",  description: "生成每日对账报告", category: "documentation", dependsOn: ["ticket-create"] },
  ],
  successCriteria: "对账完成且差异报告归档",
  verifyAssignee: "master",
};

/** 场景四：资源调度自主协商（自主协商模式，§3.4） */
const RESOURCE_NEGOTIATION: ScenarioTemplate = {
  id: "resource-negotiation",
  name: "资源调度协商",
  mode: "negotiation",
  matchKeywords: ["资源调度", "带宽", "算力分配", "成本优化", "负载均衡"],
  steps: [
    { stepId: "goal-set",      assignee: "meta-oracle", description: "设定目标与约束（成本上限/性能底线）", category: "monitoring", dependsOn: [] },
    { stepId: "res-proposal",  assignee: "bolero",      description: "资源方案提议", category: "config-query", dependsOn: ["goal-set"] },
    { stepId: "perf-proposal", assignee: "master",      description: "性能约束方案提议", category: "monitoring", dependsOn: ["goal-set"] },
    { stepId: "cost-proposal", assignee: "thinker",     description: "成本测算方案提议", category: "analysis", dependsOn: ["goal-set"] },
    { stepId: "final-confirm", assignee: "meta-oracle", description: "汇总协商结果最终确认", category: "monitoring", dependsOn: ["res-proposal", "perf-proposal", "cost-proposal"] },
  ],
  successCriteria: "协商方案达成一致并经编排确认",
  verifyAssignee: "meta-oracle",
};

/** 通用兜底模板（无匹配时，§SKILL 2.1） */
const GENERAL_FAULT: ScenarioTemplate = {
  id: "general-fault",
  name: "通用故障处置",
  mode: "hierarchical",
  matchKeywords: [],
  steps: [
    { stepId: "detect-check",  assignee: "sentinel",  description: "复核异常与影响范围", category: "monitoring", dependsOn: [] },
    { stepId: "general-rca",   assignee: "thinker",   description: "通用根因分析", category: "analysis", dependsOn: ["detect-check"] },
    { stepId: "general-plan",  assignee: "master",    description: "输出处置建议", category: "logging", dependsOn: ["general-rca"] },
    { stepId: "general-notify", assignee: "navigator", description: "推送处置建议", category: "notification", dependsOn: ["general-plan"], optional: true },
  ],
  successCriteria: "处置建议输出并通知到位",
  verifyAssignee: "master",
};

// ============================================================
// 模板注册表与匹配引擎
// ============================================================

export const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  PAYMENT_FAULT,
  CAPACITY_ASSESSMENT,
  INVENTORY_RECONCILIATION,
  RESOURCE_NEGOTIATION,
  GENERAL_FAULT,
];

/**
 * 场景匹配（§SKILL 2.1 精确/模糊匹配）：
 * 1) 关键词命中数最多者优先；2) 模板声明 matchTiers 时须匹配事件等级；3) 无命中 → 通用兜底
 */
export function matchScenario(event: OpsEvent, templates: ScenarioTemplate[] = SCENARIO_TEMPLATES): ScenarioTemplate {
  let best: { template: ScenarioTemplate; hits: number } | null = null;

  for (const template of templates) {
    if (template.id === "general-fault") {continue;}
    if (template.matchTiers && !template.matchTiers.includes(event.tier)) {continue;}
    const haystack = `${event.type} ${event.summary} ${event.links.join(" ")}`.toLowerCase();
    const hits = template.matchKeywords.filter((kw) => haystack.includes(kw.toLowerCase())).length;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { template, hits };
    }
  }

  return best ? best.template : GENERAL_FAULT;
}

/** 按 ID 取模板 */
export function getScenarioById(id: string, templates: ScenarioTemplate[] = SCENARIO_TEMPLATES): ScenarioTemplate | undefined {
  return templates.find((t) => t.id === id);
}

// ============================================================
// 内容营销域模板（对齐《内容营销 AI Agent 系统架构白皮书》§四 / 智能体协同框架）
// 域隔离：电商运维域沿用 SCENARIO_TEMPLATES / matchScenario 默认注册表；
// 营销域编排器实例经 ClosedLoopOptions.templates 注入 MARKETING_SCENARIO_TEMPLATES，
// 两域关键词互不重叠，跨域误匹配由注册表选择在上游杜绝。
// ============================================================

/** 场景一：内容生产流水线（链式流转，主模式） */
const CONTENT_PIPELINE: ScenarioTemplate = {
  id: "content-pipeline",
  name: "内容生产流水线",
  mode: "chain",
  matchKeywords: ["内容生产", "文案", "创作", "选题", "图文", "脚本"],
  steps: [
    { stepId: "insight",    assignee: "prophet",   description: "受众与热点洞察",                     category: "analysis",      dependsOn: [] },
    { stepId: "plan",       assignee: "prophet",   description: "主题策划与优先级评估",               category: "analysis",      dependsOn: ["insight"] },
    { stepId: "schedule",   assignee: "navigator", description: "内容日历与发布排期",                 category: "notification",  dependsOn: ["plan"] },
    { stepId: "create",     assignee: "creative",  description: "文案/图文/脚本创作",                 category: "documentation", dependsOn: ["schedule"] },
    { stepId: "review",     assignee: "sentinel",  description: "四道审核关（合规/敏感词/事实/版权）", category: "monitoring",    dependsOn: ["create"] },
    { stepId: "publish",    assignee: "navigator", description: "多平台排期发布",                     category: "notification",  dependsOn: ["review"] },
    { stepId: "measure",    assignee: "thinker",   description: "效果采集与归因分析",                 category: "analysis",      dependsOn: ["publish"] },
    { stepId: "archive",    assignee: "bolero",    description: "资产入库与标签打标",                 category: "config-query",  dependsOn: ["measure"] },
    { stepId: "retrospect", assignee: "master",    description: "表现复盘与优化建议",                 category: "monitoring",    dependsOn: ["archive"] },
  ],
  successCriteria: "内容过审发布且效果数据回收归档",
  verifyAssignee: "master",
};

/** 场景二：热点借势快速响应（层级指挥模式，P0/P1 营销事件快线） */
const HOTSPOT_RESPONSE: ScenarioTemplate = {
  id: "hotspot-response",
  name: "热点借势快速响应",
  mode: "hierarchical",
  matchKeywords: ["热点", "借势", "跟发", "实时营销"],
  matchTiers: ["P0", "P1"],
  steps: [
    { stepId: "judge",        assignee: "prophet",   description: "热点判势与借势角度",   category: "analysis",      dependsOn: [] },
    { stepId: "quick-make",   assignee: "creative",  description: "快线内容创作",         category: "documentation", dependsOn: ["judge"] },
    { stepId: "quick-check",  assignee: "sentinel",  description: "快线审核（不减关）",   category: "monitoring",    dependsOn: ["quick-make"] },
    { stepId: "rush-publish", assignee: "navigator", description: "抢发与追投",           category: "notification",  dependsOn: ["quick-check"] },
    { stepId: "watch",        assignee: "thinker",   description: "时效表现监测",         category: "analysis",      dependsOn: ["rush-publish"], optional: true },
  ],
  successCriteria: "热点窗口内完成借势发布",
  verifyAssignee: "master",
};

/** 场景三：多平台并行分发（并行协作模式） */
const MULTI_CHANNEL_PUBLISH: ScenarioTemplate = {
  id: "multi-channel-publish",
  name: "多平台并行分发",
  mode: "parallel",
  matchKeywords: ["多平台", "分发", "铺量投放", "全渠道"],
  steps: [
    { stepId: "adapt-wx",   assignee: "navigator", description: "公众号渠道适配", category: "notification", dependsOn: [] },
    { stepId: "adapt-xhs",  assignee: "navigator", description: "小红书渠道适配", category: "notification", dependsOn: [] },
    { stepId: "adapt-mail", assignee: "navigator", description: "邮件渠道适配",   category: "notification", dependsOn: [] },
    { stepId: "publish-all", assignee: "navigator", description: "并行发布执行",  category: "notification", dependsOn: ["adapt-wx", "adapt-xhs", "adapt-mail"] },
    { stepId: "feedback",   assignee: "thinker",   description: "渠道数据回收",   category: "analysis",     dependsOn: ["publish-all"] },
  ],
  successCriteria: "全渠道发布完成且回执齐备",
  verifyAssignee: "master",
};

/** 场景四：Campaign 预算协商（自主协商模式） */
const CAMPAIGN_PLANNING: ScenarioTemplate = {
  id: "campaign-planning",
  name: "Campaign 预算协商",
  mode: "negotiation",
  matchKeywords: ["campaign", "预算", "排期协商", "战役规划"],
  steps: [
    { stepId: "goal-set",     assignee: "meta-oracle", description: "设定目标与约束（KPI/预算红线）", category: "monitoring",   dependsOn: [] },
    { stepId: "forecast",     assignee: "prophet",     description: "流量与效果预估",                 category: "analysis",     dependsOn: ["goal-set"] },
    { stepId: "roi-analysis", assignee: "thinker",     description: "历史 ROI 对标",                  category: "analysis",     dependsOn: ["goal-set"] },
    { stepId: "budget-plan",  assignee: "bolero",      description: "预算与资源分配提案",             category: "config-query", dependsOn: ["goal-set"] },
    { stepId: "confirm",      assignee: "meta-oracle", description: "汇总协商结果最终确认",           category: "monitoring",   dependsOn: ["forecast", "roi-analysis", "budget-plan"] },
  ],
  successCriteria: "预算与排期方案达成一致并经编排确认",
  verifyAssignee: "meta-oracle",
};

/** 场景五：资产复用改造（链式流转模式） */
const ASSET_REUSE: ScenarioTemplate = {
  id: "asset-reuse",
  name: "资产复用改造",
  mode: "chain",
  matchKeywords: ["复用", "素材改造", "二次创作", "资产推荐"],
  steps: [
    { stepId: "search",     assignee: "bolero",    description: "相似资产检索与推荐", category: "config-query",  dependsOn: [] },
    { stepId: "re-make",    assignee: "creative",  description: "选定资产改造复用",   category: "documentation", dependsOn: ["search"] },
    { stepId: "re-check",   assignee: "sentinel",  description: "改造稿复审",         category: "monitoring",    dependsOn: ["re-make"] },
    { stepId: "re-publish", assignee: "navigator", description: "复用内容发布",       category: "notification",  dependsOn: ["re-check"] },
  ],
  successCriteria: "复用内容过审发布并登记引用关系",
  verifyAssignee: "master",
};

export const MARKETING_SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  CONTENT_PIPELINE,
  HOTSPOT_RESPONSE,
  MULTI_CHANNEL_PUBLISH,
  CAMPAIGN_PLANNING,
  ASSET_REUSE,
];

/**
 * 营销域场景匹配：逻辑同 matchScenario，注册表与兜底不同——
 * 无命中回退 content-pipeline 通用内容生产流水线（营销域兜底）。
 */
export function matchMarketingScenario(
  event: OpsEvent,
  templates: ScenarioTemplate[] = MARKETING_SCENARIO_TEMPLATES,
): ScenarioTemplate {
  let best: { template: ScenarioTemplate; hits: number } | null = null;

  for (const template of templates) {
    if (template.matchTiers && !template.matchTiers.includes(event.tier)) {continue;}
    const haystack = `${event.type} ${event.summary} ${event.links.join(" ")}`.toLowerCase();
    const hits = template.matchKeywords.filter((kw) => haystack.includes(kw.toLowerCase())).length;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { template, hits };
    }
  }

  return best
    ? best.template
    : (templates.find((t) => t.id === "content-pipeline") ?? templates[0]);
}
