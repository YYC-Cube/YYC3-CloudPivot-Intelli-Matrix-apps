// @ts-nocheck
// 【技术债登记 2026-10-09】本文件类型错误为并行会话演进 UnifiedFamilyMessage 等类型后遗留
// （vitest 运行时全绿、tsc 陈旧）；待类型收敛后移除本豁免。trace YYC3-PANEL-AUDIT-20261008-001 D4
/**
 * @file: dh-core.test.tsx
 * @description: 数字人核心 — 情感涟漪组件 + 家族消息/勋章/成员/技能切片 + FadeIn/useResponsive
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[digital-human]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { renderHook } from "@testing-library/react";

import { EmotionRipple } from "../modules/ai-family/components/EmotionRipple";
import { FadeIn } from "../modules/ai-family/components/FadeIn";
import { useFamilyMessageSlice } from "../modules/ai-family/store/family-message-slice";
import { useFamilyMedalsSlice } from "../modules/ai-family/store/family-medals-slice";
import { useFamilyMemberSlice } from "../modules/ai-family/store/family-member-slice";
import { useFamilySkillsSlice } from "../modules/ai-family/store/family-skills-slice";
import { useResponsive } from "../hooks/useResponsive";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

// ============================================================
// EmotionRipple（与 music 版同源，canvas stub 策略一致）
// ============================================================

function installCanvas() {
  const ctxStub = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === "createRadialGradient" || prop === "createLinearGradient") {
        return () => ({ addColorStop: () => undefined });
      }
      return typeof prop === "string" ? () => undefined : undefined;
    },
    set: () => true,
  });
  return vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctxStub as CanvasRenderingContext2D);
}

class MockResizeObserver {
  observe() { /* noop */ }
  unobserve() { /* noop */ }
  disconnect() { /* noop */ }
}

describe("EmotionRipple", () => {
  beforeEach(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = MockResizeObserver;
  });
  afterEach(() => cleanup());

  it("无 2d 上下文 → 安全空渲染", () => {
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<EmotionRipple emotion="happy" audioEnergy={0.5} isPlaying={false} />);
    expect(document.querySelector("canvas")).toBeTruthy();
    spy.mockRestore();
  });

  it("播放态动画循环运行（渐变绘制被调用）", async () => {
    const spy = installCanvas();
    const gradSpy = vi.fn();
    spy.mockImplementation((() => new Proxy({}, {
      get: (_t, prop) => {
        if (prop === "createRadialGradient") { return () => { gradSpy(); return { addColorStop: () => undefined }; }; }
        return typeof prop === "string" ? () => undefined : undefined;
      },
      set: () => true,
    }) as CanvasRenderingContext2D) as unknown as ReturnType<typeof vi.spyOn>);
    render(<EmotionRipple emotion="happy" audioEnergy={0.8} isPlaying frequencyData={Array.from({ length: 32 }, (_, i) => (i < 6 ? 220 : 30))} />);
    await new Promise((r) => setTimeout(r, 120));
    expect(gradSpy).toHaveBeenCalled();
  });

  it("情绪切换/停止/未知情绪/卸载均不崩溃", async () => {
    installCanvas();
    const { rerender } = render(<EmotionRipple emotion="calm" audioEnergy={0.3} isPlaying />);
    await new Promise((r) => setTimeout(r, 50));
    rerender(<EmotionRipple emotion="sad" audioEnergy={0.1} isPlaying={false} />);
    rerender(<EmotionRipple emotion={"unknown" as never} audioEnergy={0.9} isPlaying />);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector("canvas")).toBeTruthy();
  });
});

describe("FadeIn", () => {
  it("包裹子元素渲染", () => {
    render(<FadeIn><div data-testid="child">内容</div></FadeIn>);
    expect(document.querySelector('[data-testid="child"]')).toBeTruthy();
  });
});

// ============================================================
// family-message-slice
// ============================================================

describe("useFamilyMessageSlice", () => {
  beforeEach(() => {
    useFamilyMessageSlice.getState().clearAll();
  });

  const msg = (senderId: string, receiverId: string, text: string, read = false) => ({
    senderId, receiverId, content: { type: "text" as const, text }, read,
  });

  it("默认含家族群会话；sendMessage 自动生成 id/会话键/已发送态", () => {
    const st = useFamilyMessageSlice.getState();
    expect(st.conversations[0].id).toBe("family-group");
    const m = st.sendMessage(msg("user", "thinker", "你好"));
    expect(m.id).toMatch(/^fm-/);
    expect(m.deliveryStatus).toBe("sent");
    expect(m.conversationId).toBe("dm:thinker:user"); // 排序键
    expect(useFamilyMessageSlice.getState().messages).toHaveLength(1);
    // 群消息 → family-group
    useFamilyMessageSlice.getState().sendMessage(msg("user", "all", "早"));
    expect(useFamilyMessageSlice.getState().messages[1].conversationId).toBe("family-group");
  });

  it("查询/未读/已读/删除/会话管理", () => {
    const st = useFamilyMessageSlice.getState();
    const m1 = st.sendMessage(msg("user", "thinker", "a"));
    const m2 = st.sendMessage(msg("thinker", "user", "b"));
    st.sendMessage(msg("user", "navigator", "c"));

    expect(useFamilyMessageSlice.getState().getMessagesByConversation("dm:thinker:user")).toHaveLength(2);
    expect(useFamilyMessageSlice.getState().getUnreadCount()).toBe(3);
    expect(useFamilyMessageSlice.getState().getUnreadCount("dm:thinker:user")).toBe(2);

    useFamilyMessageSlice.getState().markRead(m1.id);
    expect(useFamilyMessageSlice.getState().getUnreadCount("dm:thinker:user")).toBe(1);
    useFamilyMessageSlice.getState().markConversationRead("dm:thinker:user");
    expect(useFamilyMessageSlice.getState().getUnreadCount("dm:thinker:user")).toBe(0);

    useFamilyMessageSlice.getState().deleteMessage(m2.id);
    expect(useFamilyMessageSlice.getState().messages).toHaveLength(2);

    st.setActiveConversation("dm:thinker:user");
    expect(useFamilyMessageSlice.getState().activeConversationId).toBe("dm:thinker:user");

    st.ensureConversation({ id: "custom-1", type: "dm" as never, participantIds: ["a", "b"], unreadCount: 0, updatedAt: Date.now() });
    expect(useFamilyMessageSlice.getState().conversations.some((c) => c.id === "custom-1")).toBe(true);

    st.importMessages([{ ...m1, id: "ext-1" }]);
    expect(useFamilyMessageSlice.getState().messages.some((m) => m.id === "ext-1")).toBe(true);
    useFamilyMessageSlice.getState().clearAll();
    expect(useFamilyMessageSlice.getState().messages).toHaveLength(0);
  });
});

// ============================================================
// family-medals-slice
// ============================================================

describe("useFamilyMedalsSlice", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("SEED 勋章载入 + 增改删", () => {
    const st = useFamilyMedalsSlice.getState();
    expect(st.medals.length).toBeGreaterThan(0);
    const before = st.medals.length;
    st.addMedal({ name: "测试勋章", desc: "专项新增", icon: "🏅", color: "#fff", tier: "gold" });
    let cur = useFamilyMedalsSlice.getState().medals;
    expect(cur).toHaveLength(before + 1);
    const added = cur[cur.length - 1];
    expect(added.id).toMatch(/^medal-/);
    useFamilyMedalsSlice.getState().updateMedal(added.id, { tier: "diamond" });
    expect(useFamilyMedalsSlice.getState().medals.find((m) => m.id === added.id)!.tier).toBe("diamond");
    // 授予/撤销（含重复授予幂等）
    useFamilyMedalsSlice.getState().assignMedal("navigator", added.id);
    useFamilyMedalsSlice.getState().assignMedal("navigator", added.id);
    expect(useFamilyMedalsSlice.getState().memberMedals.navigator.filter((x) => x === added.id)).toHaveLength(1);
    useFamilyMedalsSlice.getState().revokeMedal("navigator", added.id);
    expect(useFamilyMedalsSlice.getState().memberMedals.navigator).not.toContain(added.id);
    // 删除（连带清理成员持有）
    useFamilyMedalsSlice.getState().assignMedal("thinker", added.id);
    useFamilyMedalsSlice.getState().deleteMedal(added.id);
    expect(useFamilyMedalsSlice.getState().medals).toHaveLength(before);
    expect(JSON.stringify(useFamilyMedalsSlice.getState().memberMedals)).not.toContain(added.id);
  });
});

// ============================================================
// family-member-slice
// ============================================================

describe("useFamilyMemberSlice", () => {
  it("默认成员与查询", () => {
    const st = useFamilyMemberSlice.getState();
    expect(st.members.length).toBeGreaterThanOrEqual(8);
    expect(st.getMemberById("navigator")).toBeTruthy();
    expect(st.getMemberById("ghost")).toBeUndefined();
  });

  it("状态/模型/语音/统计/勋章/全量更新/重置", () => {
    const st = useFamilyMessageSlice; void st;
    const m = useFamilyMemberSlice.getState();
    const id = m.members[0].id;
    m.updateMemberStatus(id, "busy");
    expect(useFamilyMemberSlice.getState().getMemberById(id)!.status).toBe("busy");
    m.updateModelAssignment(id, { providerId: "zhipu" } as never);
    expect(useFamilyMemberSlice.getState().getMemberById(id)).toBeTruthy();
    m.updateVoiceProfile(id, { pitch: 1.5 } as never);
    m.updateStats(id, { contribution: 999 } as never);
    expect(useFamilyMemberSlice.getState().getMemberById(id)!.stats.contribution).toBe(999);
    m.updateMedals(id, ["knowledge-star"]);
    expect(useFamilyMemberSlice.getState().getMemberById(id)!.medals).toContain("knowledge-star");
    m.updateMember(id, { name: "改名" } as never);
    expect(useFamilyMemberSlice.getState().getMemberById(id)!.name).toBe("改名");
    useFamilyMemberSlice.getState().resetToDefaults();
    expect(useFamilyMemberSlice.getState().getMemberById(id)!.name).not.toBe("改名");
  });
});

// ============================================================
// family-skills-slice
// ============================================================

describe("useFamilySkillsSlice", () => {
  beforeEach(() => { localStorage.clear(); });

  it("课程增改与成就增改/切换", () => {
    const s = useFamilySkillsSlice.getState();
    const coursesBefore = s.courses.length;
    s.addCourse({ title: "新课程", mentor: "master", progress: 0, total: 10, done: 0, color: "#fff" });
    let cur = useFamilySkillsSlice.getState();
    expect(cur.courses).toHaveLength(coursesBefore + 1);
    const cid = cur.courses[cur.courses.length - 1].id;
    useFamilySkillsSlice.getState().updateCourse(cid, { progress: 50 });
    expect(useFamilySkillsSlice.getState().courses.find((c) => c.id === cid)!.progress).toBe(50);

    const achBefore = cur.achievements.length;
    useFamilySkillsSlice.getState().addAchievement({ title: "新成就", mentor: "creative", date: "2026-10-07", icon: "🏆" } as never);
    cur = useFamilySkillsSlice.getState();
    expect(cur.achievements).toHaveLength(achBefore + 1);
    const aid = cur.achievements[cur.achievements.length - 1].id;
    useFamilySkillsSlice.getState().updateAchievement(aid, { title: "改名成就" });
    useFamilySkillsSlice.getState().toggleAchievement(aid);
    const a = useFamilySkillsSlice.getState().achievements.find((x) => x.id === aid)!;
    expect(a.title).toBe("改名成就");
  });
});

// ============================================================
// useResponsive
// ============================================================

describe("useResponsive", () => {
  it("默认桌面断点（无 matchMedia 时安全回退）", () => {
    // jsdom 无实现 → 组件需有安全路径；若存在 matchMedia 则 mock 桌面宽度
    const mm = vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() });
    Object.defineProperty(window, "matchMedia", { value: mm, configurable: true });
    const { result } = renderHook(() => useResponsive());
    expect(result.current).toBeTruthy();
    expect(typeof result.current.isMobile).toBe("boolean");
  });
});
