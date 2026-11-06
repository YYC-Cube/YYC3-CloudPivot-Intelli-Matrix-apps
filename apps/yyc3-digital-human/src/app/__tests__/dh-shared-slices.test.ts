/**
 * @file: dh-shared-slices.test.ts
 * @description: 数字人共享层 — shared 成员工具/问候语 + 聊天/动态切片
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[digital-human]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  FAMILY_MEMBERS,
  MEMBERS_MAP,
  getMember,
  refreshFromStore,
  getMembersMap,
  hexToRgb,
  getGreeting,
  getHourlyCare,
  NEON_CYAN,
  NEON_PINK,
  DEEP_BG,
} from "../modules/ai-family/components/shared";
import { useFamilyChatSlice } from "../modules/ai-family/store/family-chat-slice";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("shared 成员工具", () => {
  it("八成员常量与映射", () => {
    expect(FAMILY_MEMBERS.length).toBeGreaterThanOrEqual(8);
    const ids = FAMILY_MEMBERS.map((m) => m.id);
    expect(ids).toContain("navigator");
    expect(ids).toContain("creative");
    expect(MEMBERS_MAP.navigator).toBe(getMember("navigator"));
    expect(getMember("ghost")).toBeUndefined();
    expect(getMembersMap().navigator).toBeTruthy();
    expect(NEON_CYAN).toContain("#");
    expect(NEON_PINK).toContain("#");
    expect(DEEP_BG).toContain("linear-gradient");
  });

  it("hexToRgb 转换", () => {
    // 实际返回裸三元组（供 rgba() 拼接）
    expect(hexToRgb("#00d4ff")).toBe("0,212,255");
    expect(hexToRgb("#FF006E")).toBe("255,0,110");
  });

  it("问候语随时段变化（mock 时间）", () => {
    const hours = [7, 12, 19, 23];
    const texts = new Set<string>();
    for (const h of hours) {
      vi.setSystemTime(new Date(2026, 9, 7, h, 0, 0));
      const g = getGreeting();
      expect(g.text.length).toBeGreaterThan(0);
      expect(typeof g.emoji).toBe("string");
      texts.add(g.text);
    }
    expect(texts.size).toBeGreaterThan(1); // 至少两种时段问候
    vi.useRealTimers();
  });

  it("整点关怀返回成员与消息", () => {
    vi.setSystemTime(new Date(2026, 9, 7, 10, 0, 0));
    const care = getHourlyCare();
    expect(care.member).toBeTruthy();
    expect(care.message.length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("refreshFromStore 可安全调用（无注入时保持内置）", () => {
    expect(() => refreshFromStore()).not.toThrow();
    expect(getMember("navigator")).toBeTruthy();
  });
});

describe("useFamilyChatSlice", () => {
  it("频道消息增/查/清", () => {
    const st = useFamilyChatSlice.getState();
    st.addMessage("dm:thinker:user", { sender: "user", text: "在吗", time: "10:00", type: "text" });
    useFamilyChatSlice.getState().addMessage("dm:thinker:user", { sender: "thinker", text: "在", time: "10:01", type: "text", source: "llm" });
    expect(useFamilyChatSlice.getState().getChannelMessages("dm:thinker:user")).toHaveLength(2);
    useFamilyChatSlice.getState().clearChannel("dm:thinker:user");
    expect(useFamilyChatSlice.getState().getChannelMessages("dm:thinker:user")).toHaveLength(0);
  });
});
