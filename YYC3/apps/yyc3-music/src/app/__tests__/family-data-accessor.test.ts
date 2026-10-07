/**
 * @file: family-data-accessor.test.ts
 * @description: 非 React 服务层访问器 — 统一/旧型成员转换/回退 shared/查询族/初始化重置
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[family]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { FamilyDataAccessor } from "../modules/ai-family/lib/family-data-accessor";
import { FAMILY_MEMBERS as SHARED_MEMBERS } from "../modules/ai-family/components/shared";
import type { UnifiedFamilyMember } from "../types";

const unified = (id: string, status = "online"): UnifiedFamilyMember => ({
  id,
  name: `成员${id}`,
  shortName: id,
  enTitle: "Title",
  quote: "q",
  role: "r",
  phone: "p",
  color: "#fff",
  icon: "🤖",
  personality: { description: "温暖" },
  responsibilities: ["a"],
  coreAbility: "c",
  expertise: ["e"],
  hobbies: ["h"],
  greeting: "g",
  careMessage: "cm",
  status,
  stats: { contribution: 10, growth: 5, streak: 2, mood: "happy" },
} as unknown as UnifiedFamilyMember);

beforeEach(() => {
  FamilyDataAccessor.reset();
});

describe("FamilyDataAccessor", () => {
  it("未初始化 → 回退 shared.ts 八成员", () => {
    expect(FamilyDataAccessor.isInitialized()).toBe(false);
    expect(FamilyDataAccessor.getMembers()).toBe(SHARED_MEMBERS);
    expect(FamilyDataAccessor.getMemberCount()).toBe(SHARED_MEMBERS.length);
    expect(FamilyDataAccessor.getMember("navigator")).toBeTruthy();
    expect(FamilyDataAccessor.getMemberByIndex(0)?.id).toBe(SHARED_MEMBERS[0].id);
    expect(FamilyDataAccessor.getMember("ghost")).toBeUndefined();
    expect(FamilyDataAccessor.getMemberByIndex(999)).toBeUndefined();
  });

  it("Unified 型注入 → 转换为旧型（含状态映射 busy→online/offline→idle）", () => {
    FamilyDataAccessor.initialize([unified("u1", "busy"), unified("u2", "offline"), unified("u3", "speaking")]);
    expect(FamilyDataAccessor.isInitialized()).toBe(true);
    const ms = FamilyDataAccessor.getMembers();
    expect(ms).toHaveLength(3);
    expect(ms[0].status).toBe("online");   // busy → online
    expect(ms[1].status).toBe("idle");     // offline → idle
    expect(ms[2].status).toBe("speaking"); // 透传
    expect(ms[0].personality).toBe("温暖"); // personality.description 展开
    expect(ms[0].contribution).toBe(10);   // stats 展开映射
    expect(ms[0].growth).toBe(5);
    expect(ms[0].streak).toBe(2);
    expect(ms[0].mood).toBe("happy");
  });

  it("旧型/空数组注入 → 原样保存", () => {
    const legacy = SHARED_MEMBERS.slice(0, 2);
    FamilyDataAccessor.initialize(legacy);
    expect(FamilyDataAccessor.getMembers()).toEqual(legacy);
    FamilyDataAccessor.initialize([]);
    expect(FamilyDataAccessor.getMembers()).toEqual([]);
    expect(FamilyDataAccessor.getMemberCount()).toBe(0);
  });
});
