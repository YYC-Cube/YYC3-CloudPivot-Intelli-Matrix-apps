/**
 * @file: orchestration-scenario-templates.test.ts
 * @description: 场景模板测试 · 四模式匹配与兜底（框架 §三/§10）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[scenario]
 */

import { describe, expect, it } from "vitest";
import {
  SCENARIO_TEMPLATES,
  getScenarioById,
  matchScenario,
} from "../../lib/agent/orchestration/scenario-templates";
import { EventIntakeBus } from "../../lib/agent/orchestration/event-bus";
import type { OpsEvent } from "../../lib/agent/orchestration/orchestration-types";

function makeEvent(input: {
  type: string; summary: string; coreLink?: boolean; impactRatio?: number; tier?: "P0" | "P1" | "P2" | "P3";
}): OpsEvent {
  const bus = new EventIntakeBus();
  const intake = bus.intake({
    type: input.type,
    source: "monitor-alert",
    summary: input.summary,
    coreLink: input.coreLink,
    impactRatio: input.impactRatio,
    tier: input.tier,
    links: [],
  });
  if (!intake.accepted || !intake.event) {throw new Error("fixture intake failed");}
  return intake.event;
}

describe("内置模板（框架 §10 三个典型场景 + §3.4 协商）", () => {
  it("五个模板齐备且模式覆盖四种", () => {
    expect(SCENARIO_TEMPLATES).toHaveLength(5);
    const modes = new Set(SCENARIO_TEMPLATES.map((t) => t.mode));
    expect(modes).toEqual(new Set(["hierarchical", "parallel", "chain", "negotiation"]));
  });

  it("支付故障 → 层级指挥模板（P1）", () => {
    const event = makeEvent({
      type: "payment_error_rate_surge",
      summary: "支付接口错误率 0.8%",
      coreLink: true, impactRatio: 0.15, tier: "P1",
    });
    const template = matchScenario(event);
    expect(template.id).toBe("core-api-fault");
    expect(template.mode).toBe("hierarchical");
    expect(template.steps.filter((s) => s.category === "execution")).toHaveLength(1);
    expect(template.steps.find((s) => s.category === "execution")?.assignee).toBe("bolero");
  });

  it("P2 支付告警不匹配 P0/P1 模板 → 兜底", () => {
    const event = makeEvent({
      type: "payment_minor", summary: "支付慢查询", tier: "P2",
    });
    expect(matchScenario(event).id).toBe("general-fault");
  });

  it("大促容量 → 并行协作模板", () => {
    const event = makeEvent({ type: "schedule", summary: "大促前容量评估与扩容" });
    expect(matchScenario(event).id).toBe("capacity-assessment");
    expect(matchScenario(event).mode).toBe("parallel");
  });

  it("库存对账 → 链式流转模板", () => {
    const event = makeEvent({ type: "daily_schedule", summary: "每日库存对账巡检" });
    expect(matchScenario(event).id).toBe("inventory-reconciliation");
    expect(matchScenario(event).mode).toBe("chain");
  });

  it("资源调度 → 自主协商模板", () => {
    const event = makeEvent({ type: "manual", summary: "大促带宽与算力分配资源调度" });
    expect(matchScenario(event).id).toBe("resource-negotiation");
  });

  it("无关键词命中 → 通用兜底（SKILL 2.1）", () => {
    const event = makeEvent({ type: "unknown", summary: "神秘事件" });
    const template = matchScenario(event);
    expect(template.id).toBe("general-fault");
    expect(template.steps[0].assignee).toBe("sentinel");
  });

  it("模板步骤依赖成环检测素材：每个依赖均有定义或允许外部满足", () => {
    for (const template of SCENARIO_TEMPLATES) {
      const ids = new Set(template.steps.map((s) => s.stepId));
      for (const step of template.steps) {
        for (const dep of step.dependsOn) {
          expect(ids.has(dep)).toBe(true);
        }
      }
    }
  });

  it("按 ID 查询模板", () => {
    expect(getScenarioById("core-api-fault")?.name).toBe("核心接口故障处置");
    expect(getScenarioById("nope")).toBeUndefined();
  });
});
