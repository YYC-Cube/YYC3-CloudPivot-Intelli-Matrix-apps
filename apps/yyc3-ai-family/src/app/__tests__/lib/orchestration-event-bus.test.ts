/**
 * @file: orchestration-event-bus.test.ts
 * @description: 事件接入层测试 · 标准化、P0-P3 分级、去重抑制（框架 §5.1）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[event]
 */

import { describe, expect, it } from "vitest";
import {
  EventIntakeBus,
  fingerprintOf,
  gradeEvent,
} from "../../lib/agent/orchestration/event-bus";

describe("gradeEvent 分级（sentinel SKILL 1.2 标准）", () => {
  it("核心链路中断或影响面 > 50% → P0", () => {
    expect(gradeEvent(true, 0.6, false)).toBe("P0");
    expect(gradeEvent(false, 0.1, true)).toBe("P0");
  });

  it("核心接口异常影响面 > 10% → P1", () => {
    expect(gradeEvent(true, 0.15, false)).toBe("P1");
  });

  it("边缘模块异常有影响 → P2；纯提示 → P3", () => {
    expect(gradeEvent(false, 0.05, false)).toBe("P2");
    expect(gradeEvent(false, 0, false)).toBe("P3");
  });
});

describe("EventIntakeBus", () => {
  it("标准化事件并补全字段", () => {
    const bus = new EventIntakeBus();
    const result = bus.intake({
      type: "payment_error_rate_surge",
      source: "monitor-alert",
      summary: "支付接口错误率 0.8%",
      coreLink: true,
      impactRatio: 0.15,
      links: ["payment"],
    });
    expect(result.accepted).toBe(true);
    expect(result.event?.tier).toBe("P1");
    expect(result.event?.id).toMatch(/^evt-1-/);
    expect(result.event?.fingerprint).toBe(fingerprintOf("payment_error_rate_surge", "monitor-alert", ["payment"]));
  });

  it("抑制窗口内同指纹事件去重合并", () => {
    let now = 1_000_000;
    const bus = new EventIntakeBus({ clock: () => now });
    const first = bus.intake({ type: "t", source: "monitor-alert", summary: "s", links: ["a"] });
    expect(first.accepted).toBe(true);

    now += 60_000; // 窗口内
    const dup = bus.intake({ type: "t", source: "monitor-alert", summary: "s", links: ["a"] });
    expect(dup.accepted).toBe(false);
    expect(dup.reason).toBe("duplicate-suppressed");
    expect(dup.suppressedCount).toBe(1);

    now += 5 * 60_000; // 超出窗口后重新受理
    const fresh = bus.intake({ type: "t", source: "monitor-alert", summary: "s", links: ["a"] });
    expect(fresh.accepted).toBe(true);
    expect(bus.listEvents()).toHaveLength(2);
    expect(bus.getSuppressedCount(fingerprintOf("t", "monitor-alert", ["a"]))).toBe(1);
  });

  it("不同链路/来源不算重复", () => {
    const bus = new EventIntakeBus();
    bus.intake({ type: "t", source: "monitor-alert", summary: "s", links: ["payment"] });
    const other = bus.intake({ type: "t", source: "schedule", summary: "s", links: ["payment"] });
    const otherLink = bus.intake({ type: "t", source: "monitor-alert", summary: "s", links: ["order"] });
    expect(other.accepted).toBe(true);
    expect(otherLink.accepted).toBe(true);
  });

  it("订阅者收到受理事件，退订后不再收到", () => {
    const bus = new EventIntakeBus();
    const received: string[] = [];
    const unsubscribe = bus.subscribe((e) => {received.push(e.id);});
    bus.intake({ type: "a", source: "human-command", summary: "s" });
    unsubscribe();
    bus.intake({ type: "b", source: "human-command", summary: "s" });
    expect(received).toHaveLength(1);
  });

  it("显式 tier 覆盖自动分级", () => {
    const bus = new EventIntakeBus();
    const result = bus.intake({ type: "t", source: "system-event", summary: "s", tier: "P0" });
    expect(result.event?.tier).toBe("P0");
  });
});
