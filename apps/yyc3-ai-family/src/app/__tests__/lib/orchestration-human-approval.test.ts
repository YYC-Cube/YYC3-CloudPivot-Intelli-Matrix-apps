/**
 * @file: orchestration-human-approval.test.ts
 * @description: 人机协同分级测试 · L1/L2/L3、强制接管、自动升级（框架 §九/§8.4）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[approval]
 */

import { describe, expect, it } from "vitest";
import {
  ApprovalTracker,
  decideApprovalLevel,
  escalateLevel,
  requireForcedTakeover,
  shouldEscalate,
} from "../../lib/agent/orchestration/human-approval";

describe("decideApprovalLevel（§9）", () => {
  it("高风险 → L2 且强制人工接管", () => {
    const d = decideApprovalLevel({ riskLevel: "high", coreLink: false, maturity: "mature" });
    expect(d.level).toBe("L2-review");
    expect(d.requireHumanTakeover).toBe(true);
  });

  it("核心交易链路默认 L2 起步（§9.4）", () => {
    const d = decideApprovalLevel({ riskLevel: "medium", coreLink: true, maturity: "mature" });
    expect(d.level).toBe("L2-review");
    expect(d.requireHumanTakeover).toBe(false);
  });

  it("新场景 L1 纯建议（§9.1）", () => {
    const d = decideApprovalLevel({ riskLevel: "low", coreLink: false, maturity: "new" });
    expect(d.level).toBe("L1-suggest");
  });

  it("成熟 + 低风险 → L3 自动执行（§9.3）", () => {
    const d = decideApprovalLevel({ riskLevel: "low", coreLink: false, maturity: "mature" });
    expect(d.level).toBe("L3-auto");
  });

  it("稳定期中风险 → L2 常规审核", () => {
    const d = decideApprovalLevel({ riskLevel: "medium", coreLink: false, maturity: "stable" });
    expect(d.level).toBe("L2-review");
  });
});

describe("requireForcedTakeover（§8.4 五类条件）", () => {
  const base = {
    involvesFundsOrCoreData: false,
    impactRatio: 0.1,
    consecutiveDecisionFailures: 0,
    outOfPolicyBoundary: false,
    securityRedlineTriggered: false,
  };

  it("无命中不接管", () => {
    expect(requireForcedTakeover(base).required).toBe(false);
  });

  it("涉及资金/影响>50%/连续两次失败/超边界/安全红线 分别触发", () => {
    expect(requireForcedTakeover({ ...base, involvesFundsOrCoreData: true }).required).toBe(true);
    expect(requireForcedTakeover({ ...base, impactRatio: 0.6 }).required).toBe(true);
    expect(requireForcedTakeover({ ...base, consecutiveDecisionFailures: 2 }).required).toBe(true);
    expect(requireForcedTakeover({ ...base, outOfPolicyBoundary: true }).required).toBe(true);
    expect(requireForcedTakeover({ ...base, securityRedlineTriggered: true }).reasons).toContain("触发安全红线");
  });

  it("多条件命中返回全部原因", () => {
    const r = requireForcedTakeover({ ...base, involvesFundsOrCoreData: true, impactRatio: 0.8 });
    expect(r.reasons).toHaveLength(2);
  });
});

describe("自动升级（§9.4）", () => {
  it("24 小时内同类故障重复 → 升级", () => {
    const now = 10_000_000_000;
    const history = [{ eventId: "evt-old", type: "payment_fault", closedAt: now - 3600_000, metExpectation: true }];
    const verdict = shouldEscalate("payment_fault", now, history);
    expect(verdict.escalate).toBe(true);
    expect(verdict.reason).toContain("24 小时");
  });

  it("超出 24 小时或不同类型 → 不升级", () => {
    const now = 10_000_000_000;
    expect(shouldEscalate("payment_fault", now, [
      { eventId: "e1", type: "payment_fault", closedAt: now - 25 * 3600_000, metExpectation: true },
    ]).escalate).toBe(false);
    expect(shouldEscalate("inventory_diff", now, [
      { eventId: "e2", type: "payment_fault", closedAt: now - 3600_000, metExpectation: true },
    ]).escalate).toBe(false);
  });

  it("分级逐级收紧：L3→L2→L1", () => {
    expect(escalateLevel("L3-auto")).toBe("L2-review");
    expect(escalateLevel("L2-review")).toBe("L1-suggest");
    expect(escalateLevel("L1-suggest")).toBe("L1-suggest");
  });
});

describe("ApprovalTracker", () => {
  it("登记闭环并支持效果未达预期查询", () => {
    let now = 1000;
    const tracker = new ApprovalTracker({ clock: () => now });
    tracker.recordClosure("e1", "payment_fault", true);
    now += 1000;
    tracker.recordClosure("e2", "inventory_diff", false);
    expect(tracker.listAll()).toHaveLength(2);
    expect(tracker.listUnmet().map((h) => h.eventId)).toEqual(["e2"]);
    expect(tracker.listAll()[0].closedAt).toBe(1000);
    expect(tracker.listAll()[1].closedAt).toBe(2000);
  });
});
