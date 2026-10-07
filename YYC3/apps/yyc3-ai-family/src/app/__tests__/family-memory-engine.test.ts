/**
 * @file: family-memory-engine.test.ts
 * @description: E1 家人长期记忆引擎单元测试 —— 抽取/去重/持久化/上下文/晨间问候
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e1], [memory], [test]
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  FamilyMemoryEngine,
} from "../lib/family-memory-engine";

function freshEngine(opts: { now?: () => number; maxRecords?: number } = {}): FamilyMemoryEngine {
  return new FamilyMemoryEngine({ storageKey: "test:memory:unit", ...opts });
}

describe("FamilyMemoryEngine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("规则抽取 ruleExtract", () => {
    it("抽取「我喜欢」偏好", () => {
      const hints = FamilyMemoryEngine.ruleExtract("我最喜欢听爵士乐，放松的时候。");
      expect(hints.length).toBeGreaterThan(0);
      expect(hints[0].kind).toBe("preference");
      expect(hints[0].content).toContain("爵士乐");
    });

    it("抽取「讨厌」负面偏好", () => {
      const hints = FamilyMemoryEngine.ruleExtract("我讨厌嘈杂的环境。");
      expect(hints[0].kind).toBe("preference");
      expect(hints[0].content).toContain("嘈杂");
    });

    it("抽取「生日」事实", () => {
      const hints = FamilyMemoryEngine.ruleExtract("我生日是3月12日。");
      expect(hints[0].kind).toBe("fact");
      expect(hints[0].content).toContain("3月12日");
    });

    it("抽取「每周」习惯", () => {
      const hints = FamilyMemoryEngine.ruleExtract("我每周六早上都去跑步。");
      expect(hints[0].kind).toBe("routine");
    });

    it("无记忆点文本返回空", () => {
      expect(FamilyMemoryEngine.ruleExtract("今天天气不错")).toHaveLength(0);
    });
  });

  describe("增删查与去重", () => {
    it("capture 落库并可查询", () => {
      const eng = freshEngine();
      eng.capture("我喜欢绿色");
      expect(eng.count()).toBe(1);
      expect(eng.list()[0].content).toContain("绿色");
    });

    it("同内容去重并提升权重", () => {
      const eng = freshEngine();
      eng.capture("我喜欢爵士乐");
      eng.capture("我喜欢爵士乐");
      expect(eng.count()).toBe(1);
      expect(eng.list()[0].weight).toBe(2);
    });

    it("forget 删除指定记忆", () => {
      const eng = freshEngine();
      const [rec] = eng.capture("我生日是3月12日");
      expect(eng.forget(rec.id)).toBe(true);
      expect(eng.count()).toBe(0);
      expect(eng.forget("不存在")).toBe(false);
    });

    it("按 ownerId 过滤", () => {
      const eng = freshEngine();
      eng.capture("我喜欢爵士乐", "user");
      eng.capture("我喜欢天文", "navigator");
      expect(eng.list({ ownerId: "navigator" })).toHaveLength(1);
      expect(eng.list({ ownerId: "navigator" })[0].content).toContain("天文");
    });

    it("超过上限淘汰最旧", () => {
      let t = 1000;
      const eng = freshEngine({ now: () => t, maxRecords: 3 });
      for (let i = 0; i < 5; i++) {
        t += 10;
        eng.add({ kind: "fact", content: `事实${i}` });
      }
      expect(eng.count()).toBe(3);
      // 最旧的事实0/事实1 被淘汰
      const contents = eng.list().map((r) => r.content);
      expect(contents).not.toContain("事实0");
      expect(contents).toContain("事实4");
    });
  });

  describe("持久化", () => {
    it("新实例（模拟重启）读取同一存储", () => {
      const eng1 = freshEngine();
      eng1.capture("我喜欢爵士乐");

      const eng2 = freshEngine();
      expect(eng2.count()).toBe(1);
      expect(eng2.buildMemoryContext()).toContain("爵士乐");
    });
  });

  describe("晨间问候", () => {
    it("跨天首次返回问候且引用记忆，同日重复返回 null", () => {
      let t = new Date("2026-10-06T08:00:00").getTime();
      const eng = freshEngine({ now: () => t });
      eng.capture("我喜欢爵士乐");

      const g1 = eng.getGreetingIfNewDay("千行");
      expect(g1).toBeTruthy();
      expect(g1).toContain("爵士乐");
      expect(g1).toContain("千行");

      // 同日再次 → null
      expect(eng.getGreetingIfNewDay("千行")).toBeNull();

      // 次日 → 再次问候
      t = new Date("2026-10-07T08:00:00").getTime();
      const g2 = eng.getGreetingIfNewDay("千行");
      expect(g2).toBeTruthy();
    });

    it("无记忆时给通用问候", () => {
      const eng = freshEngine();
      const g = eng.getGreetingIfNewDay();
      expect(g).toContain("早安");
      expect(g).not.toContain("我记得你最近");
    });
  });
});
