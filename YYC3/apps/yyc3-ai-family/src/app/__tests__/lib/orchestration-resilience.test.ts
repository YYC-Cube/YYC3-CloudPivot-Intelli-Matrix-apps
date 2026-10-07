/**
 * @file: orchestration-resilience.test.ts
 * @description: 韧性防护测试 · 超时、重试、循环检测、分级熔断（框架 §八）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[resilience]
 */

import { describe, expect, it, vi } from "vitest";
import {
  CircuitBreaker,
  LoopDetector,
  TimeoutError,
  withRetry,
  withTimeout,
} from "../../lib/agent/orchestration/resilience";

describe("withTimeout / withRetry（§8.1）", () => {
  it("超时抛 TimeoutError", async () => {
    await expect(
      withTimeout(new Promise(() => { /* never resolves */ }), 10),
    ).rejects.toBeInstanceOf(TimeoutError);
  });

  it("只读任务自动重试至成功", async () => {
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 3) {throw new Error("flaky");}
        return "ok";
      },
      { retries: 2, onlyReadonly: true },
    );
    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("执行类任务最多尝试 2 次（仅重试 1 次）", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new Error("exec fail");
        },
        { retries: 5, onlyReadonly: false },
      ),
    ).rejects.toThrow("exec fail");
    expect(calls).toBe(2);
  });
});

describe("LoopDetector（§8.2）", () => {
  it("同上下文相同工具超过 3 次触发中断", () => {
    const detector = new LoopDetector();
    expect(detector.record("ctx-1", "log_search")).toBe(false);
    expect(detector.record("ctx-1", "log_search")).toBe(false);
    expect(detector.record("ctx-1", "log_search")).toBe(false);
    expect(detector.record("ctx-1", "log_search")).toBe(true);  // 第 4 次 > 3
    expect(detector.count("ctx-1", "log_search")).toBe(4);
    expect(detector.record("ctx-1", "metrics_query")).toBe(false);  // 其他工具不受影响
    expect(detector.record("ctx-2", "log_search")).toBe(false);     // 其他上下文不受影响
    detector.reset();
    expect(detector.count("ctx-1", "log_search")).toBe(0);
  });
});

describe("CircuitBreaker 分级熔断（§8.3）", () => {
  it("轻度：单角色连续 2 次失败 → 暂停该角色", () => {
    const breaker = new CircuitBreaker();
    const state = breaker.evaluate({
      agentConsecutiveFailures: { prophet: 2 },
      timeoutRatio: 0, failureRatio: 0.1,
      highRiskOpFailed: false, dataInconsistencyRisk: false,
    });
    expect(state.level).toBe("light");
    expect(state.pausedAgents).toEqual(["prophet"]);
    expect(state.executionLocked).toBe(false);
  });

  it("中度：流程超时占比 ≥ 50% → 决策转人工", () => {
    const breaker = new CircuitBreaker();
    const state = breaker.evaluate({
      agentConsecutiveFailures: {},
      timeoutRatio: 0.6, failureRatio: 0.2,
      highRiskOpFailed: false, dataInconsistencyRisk: false,
    });
    expect(state.level).toBe("medium");
    expect(state.allDecisionsToHuman).toBe(true);
    expect(state.humanNotified).toBe(true);
  });

  it("重度：高危操作失败 → 全流程终止、锁定执行、通知人工", () => {
    const breaker = new CircuitBreaker();
    const notified: string[] = [];
    breaker.onHumanNotify((s) => {notified.push(s.reason);});
    const state = breaker.evaluate({
      agentConsecutiveFailures: { bolero: 1 },
      timeoutRatio: 0, failureRatio: 0.1,
      highRiskOpFailed: true, dataInconsistencyRisk: false,
    });
    expect(state.level).toBe("severe");
    expect(state.executionLocked).toBe(true);
    expect(notified).toHaveLength(1);
  });

  it("只升不降：中度后轻度信号不再降级；闭环后 reset", () => {
    const breaker = new CircuitBreaker();
    breaker.evaluate({
      agentConsecutiveFailures: {}, timeoutRatio: 0.6, failureRatio: 0,
      highRiskOpFailed: false, dataInconsistencyRisk: false,
    });
    const again = breaker.evaluate({
      agentConsecutiveFailures: { thinker: 2 }, timeoutRatio: 0, failureRatio: 0,
      highRiskOpFailed: false, dataInconsistencyRisk: false,
    });
    expect(again.level).toBe("medium");
    breaker.reset();
    expect(breaker.getState().level).toBe("none");
  });

  it("tripSevere：安全红线手动触发重度熔断", () => {
    const breaker = new CircuitBreaker();
    const state = breaker.tripSevere("安全红线");
    expect(state.level).toBe("severe");
    expect(state.reason).toBe("安全红线");
  });
});
