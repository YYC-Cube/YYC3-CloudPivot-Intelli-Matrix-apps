/**
 * @file: orchestration-marketing-scenarios.test.ts
 * @description: 内容营销域场景模板测试 · 五模板/域隔离/权限对表/端到端闭环
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[marketing],[scenario]
 */

import { describe, expect, it } from "vitest";
import {
  MARKETING_SCENARIO_TEMPLATES,
  matchMarketingScenario,
  matchScenario,
} from "../../lib/agent/orchestration/scenario-templates";
import { ClosedLoopOrchestrator } from "../../lib/agent/orchestration/closed-loop-orchestrator";
import { EventIntakeBus } from "../../lib/agent/orchestration/event-bus";
import { getRoleProfile } from "../../lib/agent/orchestration/role-registry";
import type { OpsEvent, TaskDispatcher } from "../../lib/agent/orchestration/orchestration-types";

function makeEvent(input: {
  type: string; summary: string; tier?: "P0" | "P1" | "P2" | "P3"; coreLink?: boolean;
}): OpsEvent {
  const bus = new EventIntakeBus();
  const intake = bus.intake({
    type: input.type,
    source: "human-command",
    summary: input.summary,
    tier: input.tier,
    coreLink: input.coreLink,
    links: [],
  });
  if (!intake.accepted || !intake.event) {throw new Error("fixture intake failed");}
  return intake.event;
}

function createOkDispatcher() {
  const calls: string[] = [];
  const stub: TaskDispatcher = {
    async dispatch(assignee) {
      calls.push(assignee);
      return { ok: true, result: { by: assignee } };
    },
  };
  return { stub, calls };
}

describe("营销域模板注册表（白皮书 §四 / 协同框架 §三）", () => {
  it("五个模板齐备且覆盖四种编排模式", () => {
    expect(MARKETING_SCENARIO_TEMPLATES).toHaveLength(5);
    const modes = new Set(MARKETING_SCENARIO_TEMPLATES.map((t) => t.mode));
    expect(modes).toEqual(new Set(["hierarchical", "parallel", "chain", "negotiation"]));
  });

  it("content-pipeline 九步链序完整且审核为强制门禁", () => {
    const pipeline = MARKETING_SCENARIO_TEMPLATES.find((t) => t.id === "content-pipeline");
    if (!pipeline) {throw new Error("content-pipeline missing");}
    expect(pipeline.steps.map((s) => s.stepId)).toEqual([
      "insight", "plan", "schedule", "create", "review", "publish", "measure", "archive", "retrospect",
    ]);
    const review = pipeline.steps.find((s) => s.stepId === "review");
    expect(review?.assignee).toBe("sentinel");
    expect(review?.optional).toBeFalsy();  // 强制门禁：驳回则流程失败收敛
    expect(pipeline.steps.find((s) => s.stepId === "publish")?.dependsOn).toEqual(["review"]);
  });

  it("权限对表：每步 assignee 均具备该分类授权，且无绕过 bolero 的执行步", () => {
    for (const template of MARKETING_SCENARIO_TEMPLATES) {
      for (const step of template.steps) {
        const profile = getRoleProfile(step.assignee);
        expect(profile, `${template.id}/${step.stepId} assignee 未知`).toBeDefined();
        expect(profile?.toolCategories.includes(step.category), `${template.id}/${step.stepId} 越权`).toBe(true);
        if (step.category === "execution") {
          expect(step.assignee).toBe("bolero");
        }
      }
    }
  });
});

describe("matchMarketingScenario 匹配", () => {
  it("文案创作请求 → content-pipeline（链式）", () => {
    const event = makeEvent({ type: "content_request", summary: "为新品写 10 篇文案并发布" });
    expect(matchMarketingScenario(event).id).toBe("content-pipeline");
  });

  it("P1 热点借势 → hotspot-response（层级指挥快线）", () => {
    const event = makeEvent({ type: "hotspot_alert", summary: "热点借势机会，窗口 18 小时", tier: "P1" });
    const template = matchMarketingScenario(event);
    expect(template.id).toBe("hotspot-response");
    expect(template.mode).toBe("hierarchical");
  });

  it("P2 普通热点不匹配 P0/P1 快线 → 回退流水线", () => {
    const event = makeEvent({ type: "hotspot_alert", summary: "一般热点话题记录", tier: "P2" });
    expect(matchMarketingScenario(event).id).toBe("content-pipeline");
  });

  it("多平台铺量 → multi-channel-publish（并行协作）", () => {
    const event = makeEvent({ type: "publish_request", summary: "一份内容多平台分发铺量投放" });
    expect(matchMarketingScenario(event).id).toBe("multi-channel-publish");
    expect(matchMarketingScenario(event).mode).toBe("parallel");
  });

  it("Campaign 预算 → campaign-planning（自主协商）", () => {
    const event = makeEvent({ type: "campaign_brief", summary: "新品 campaign 预算与排期协商" });
    expect(matchMarketingScenario(event).id).toBe("campaign-planning");
    expect(matchMarketingScenario(event).mode).toBe("negotiation");
  });

  it("无命中 → 回退 content-pipeline 通用流水线", () => {
    const event = makeEvent({ type: "misc", summary: "帮我处理一下" });
    expect(matchMarketingScenario(event).id).toBe("content-pipeline");
  });
});

describe("域隔离（同内核双域，注册表互不误匹配）", () => {
  it("营销事件不会被电商运维默认注册表误匹配", () => {
    const event = makeEvent({ type: "content_request", summary: "写一组种草文案" });
    expect(matchScenario(event).id).toBe("general-fault");
  });

  it("电商事件不会被营销域注册表误匹配（回退流水线兜底）", () => {
    const event = makeEvent({ type: "payment_error_rate_surge", summary: "支付接口错误率突增", coreLink: true });
    expect(matchMarketingScenario(event).id).toBe("content-pipeline");
  });
});

describe("营销域端到端闭环（ClosedLoopOrchestrator + 营销注册表）", () => {
  it("content-pipeline 走完六阶段并闭环归档，链序与权限正确", async () => {
    const { stub, calls } = createOkDispatcher();
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "mature",
      stepTimeoutMs: 500,
      templates: MARKETING_SCENARIO_TEMPLATES,
    });

    const report = await orchestrator.run({
      type: "content_request",
      source: "human-command",
      summary: "为新品写 10 篇文案并发布",
      links: ["content"],
    });

    expect(report.phases.map((p) => p.phase)).toEqual([
      "intake", "decompose", "dispatch", "decide", "execute-feedback", "verify-archive",
    ]);
    expect(report.scenarioId).toBe("content-pipeline");
    expect(report.mode).toBe("chain");
    expect(report.outcome).toBe("closed");
    expect(report.archived).toBe(true);
    expect(report.dispatches).toHaveLength(9);

    // 链式串行：创作在审核前，审核在发布前，发布在归因前
    const order = calls;
    expect(order).toEqual([
      "prophet", "prophet", "navigator", "creative", "sentinel", "navigator", "thinker", "bolero", "master",
    ]);
  });

  it("审核驳回（sentinel 失败）→ 流程失败收敛，不进入发布与归档", async () => {
    const calls: string[] = [];
    const stub: TaskDispatcher = {
      async dispatch(assignee) {
        calls.push(assignee);
        return assignee === "sentinel"
          ? { ok: false, error: "review rejected" }
          : { ok: true, result: { by: assignee } };
      },
    };
    const orchestrator = new ClosedLoopOrchestrator({
      dispatcher: stub,
      maturity: "mature",
      stepTimeoutMs: 500,
      templates: MARKETING_SCENARIO_TEMPLATES,
    });

    const report = await orchestrator.run({
      type: "content_request",
      source: "human-command",
      summary: "写一组种草文案",
      links: ["content"],
    });

    expect(report.outcome).toBe("failed");
    expect(calls).not.toContain("bolero");     // 未进入归档
    expect(calls.filter((c) => c === "navigator").length).toBeLessThan(2);  // publish 未执行
    expect(report.phases.find((p) => p.phase === "decide")?.ok).toBe(false);
  });
});
