/**
 * @file: family-automation-engine.test.ts
 * @description: E3 家族自动化引擎单元测试 —— 时间去重/关键词/记忆触发/模板变量/持久化
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e3], [automation], [test]
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  FamilyAutomationEngine,
  FamilyAutomationBus,
  type FamilyAutomationEvent,
} from "../lib/family-automation-engine";

function freshEngine(now = () => Date.now(), memoryCount = () => 3) {
  const bus = new FamilyAutomationBus();
  const fired: FamilyAutomationEvent[] = [];
  bus.on("action", (e: FamilyAutomationEvent) => fired.push(e));
  const eng = new FamilyAutomationEngine({
    storageKey: "test:automation:unit",
    now,
    memoryCount,
    bus,
  });
  return { eng, bus, fired };
}

describe("FamilyAutomationEngine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("CRUD 与持久化", () => {
    it("add/list/remove 基本流", () => {
      const { eng } = freshEngine();
      const r = eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "navigator", template: "好", speak: false });
      expect(eng.list()).toHaveLength(1);
      expect(eng.remove(r.id)).toBe(true);
      expect(eng.list()).toHaveLength(0);
    });

    it("启停开关：disabled 规则不触发", () => {
      let t = new Date("2026-10-06T08:00:00").getTime();
      const { eng, fired } = freshEngine(() => t);
      const r = eng.add({ enabled: false, trigger: { type: "time", hhmm: "07:00" }, actorId: "navigator", template: "早", speak: false });
      eng.tick(() => "千行");
      expect(fired).toHaveLength(0);
      eng.update(r.id, { enabled: true });
      eng.tick(() => "千行");
      expect(fired).toHaveLength(1);
    });

    it("新实例（模拟重启）读取持久化规则", () => {
      const { eng } = freshEngine();
      eng.add({ enabled: true, trigger: { type: "keyword", keyword: "天气" }, actorId: "thinker", template: "查天气", speak: false });
      const eng2 = new FamilyAutomationEngine({ storageKey: "test:automation:unit", bus: new FamilyAutomationBus() });
      expect(eng2.list()).toHaveLength(1);
    });
  });

  describe("time 触发", () => {
    it("越过 HH:MM 当日触发一次，重复 tick 不重复", () => {
      let t = new Date("2026-10-06T06:00:00").getTime();
      const { eng, fired } = freshEngine(() => t);
      eng.add({ enabled: true, trigger: { type: "time", hhmm: "08:00" }, actorId: "meta-oracle", template: "{{时间}} 晨间简报，记忆 {{记忆数}} 条", speak: false });

      eng.tick(() => "天枢"); // 06:00 未到
      expect(fired).toHaveLength(0);

      t = new Date("2026-10-06T08:05:00").getTime();
      eng.tick(() => "天枢");
      expect(fired).toHaveLength(1);
      expect(fired[0].text).toBe("08:05 晨间简报，记忆 3 条");
      expect(fired[0].senderId).toBe("meta-oracle");

      eng.tick(() => "天枢"); // 同日重复
      eng.tick(() => "天枢");
      expect(fired).toHaveLength(1);

      // 次日再触发
      t = new Date("2026-10-07T09:00:00").getTime();
      eng.tick(() => "天枢");
      expect(fired).toHaveLength(2);
    });
  });

  describe("keyword 触发", () => {
    it("包含关键词触发指定家人，大小写不敏感", () => {
      const { eng, fired } = freshEngine();
      eng.add({ enabled: true, trigger: { type: "keyword", keyword: "weather" }, actorId: "prophet", template: "{{家人}}为您播报天气", speak: false });
      eng.onChatMessage("今天WEATHER怎么样？".toLowerCase(), () => "先知");
      expect(fired).toHaveLength(1);
      expect(fired[0].senderId).toBe("prophet");
      expect(fired[0].text).toContain("先知");
    });

    it("不含关键词不触发", () => {
      const { eng, fired } = freshEngine();
      eng.add({ enabled: true, trigger: { type: "keyword", keyword: "天气" }, actorId: "prophet", template: "x", speak: false });
      eng.onChatMessage("晚饭吃什么", () => "先知");
      expect(fired).toHaveLength(0);
    });
  });

  describe("memory 触发", () => {
    it("onMemoryCaptured 触发确认消息", () => {
      const { eng, fired } = freshEngine();
      eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "sentinel", template: "已守护这条记忆（当前 {{记忆数}} 条）", speak: false });
      eng.onMemoryCaptured(() => "守护");
      expect(fired).toHaveLength(1);
      expect(fired[0].text).toContain("3 条");
    });
  });

  describe("speak 动作标记", () => {
    it("rule.speak 透传到事件", () => {
      const { eng, fired } = freshEngine();
      eng.add({ enabled: true, trigger: { type: "memory" }, actorId: "creative", template: "播报", speak: true });
      eng.onMemoryCaptured(() => "灵韵");
      expect(fired[0].speak).toBe(true);
    });
  });
});
