/**
 * @file: family-settings-storage-stats.test.ts
 * @description: getStorageStats persist 信封解析回归 — 业务字段在 {state,version}.state 下（覆盖率80专项缺陷3）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[store],[regression]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { useFamilySettingsSlice } from "../modules/ai-family/store/family-settings-slice";

beforeEach(() => {
  localStorage.clear();
});

describe("getStorageStats — persist 信封解析", () => {
  it("zustand persist 信封：业务字段在 state 下 → items 非空且键名正确", () => {
    localStorage.setItem(
      "yyc3-family-settings",
      JSON.stringify({ state: { commMessages: [{ id: "m1" }], uiConfig: { theme: "dark" } }, version: 0 }),
    );
    const stats = useFamilySettingsSlice.getState().getStorageStats();
    expect(stats.items.map((i) => i.key)).toEqual(
      expect.arrayContaining(["yyc3-family-comm-messages", "yyc3-family-ui-config"]),
    );
    expect(stats.items.every((i) => i.size > 0)).toBe(true);
    expect(stats.totalSize).toBeGreaterThan(0);
  });

  it("裸对象（无信封）兜底仍可解析", () => {
    localStorage.setItem("yyc3-family-settings", JSON.stringify({ musicWorks: [{ id: "w1" }] }));
    const stats = useFamilySettingsSlice.getState().getStorageStats();
    expect(stats.items.map((i) => i.key)).toContain("d-music-works");
  });

  it("无存储 → 空统计", () => {
    const stats = useFamilySettingsSlice.getState().getStorageStats();
    expect(stats).toEqual({ totalSize: 0, items: [] });
  });
});
