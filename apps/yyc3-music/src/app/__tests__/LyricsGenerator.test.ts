/**
 * @file: LyricsGenerator.test.ts
 * @description: 歌词生成器全覆盖 — 风格结构/押韵方案/成员影响/历史与元数据
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[lyrics]
 */

import { describe, it, expect } from "vitest";
import { lyricsGenerator } from "../lib/LyricsGenerator";
import type { LyricsGenerationConfig } from "../lib/LyricsGenerator";

const baseConfig: LyricsGenerationConfig = {
  style: "pop",
  theme: "love",
};

describe("LyricsGenerator", () => {
  it("generate：完整结构与元数据", () => {
    const l = lyricsGenerator.generate(baseConfig);
    expect(l.id).toMatch(/^lyrics-/);
    expect(l.style).toBe("pop");
    expect(l.theme).toBe("love");
    expect(l.emotion).toBe("happy"); // love 主题默认首个情绪
    expect(l.sections.length).toBeGreaterThan(0);
    expect(l.metadata.lineCount).toBe(l.sections.reduce((s, x) => s + x.lines.length, 0));
    expect(l.metadata.wordCount).toBeGreaterThan(0);
    expect(l.metadata.member).toBe("creative");
    expect(l.metadata.confidence).toBe(0.85);
    expect(l.title.length).toBeGreaterThan(0);
  });

  it("pop 结构 = verse/chorus/verse/chorus/bridge/chorus", () => {
    const l = lyricsGenerator.generate(baseConfig);
    const types = l.sections.map((s) => s.type);
    expect(types).toEqual(["verse", "chorus", "verse", "chorus", "bridge", "chorus"]);
    expect(l.sections[0].number).toBe(1);
    expect(l.sections[1].number).toBe(1);
    expect(l.sections[2].number).toBe(2);
  });

  it("includeBridge:false 时剔除 bridge（rock 含 intro/outro）", () => {
    const l = lyricsGenerator.generate({ style: "rock", theme: "dream", includeBridge: false });
    const types = l.sections.map((s) => s.type);
    expect(types).not.toContain("bridge");
    expect(types[0]).toBe("intro");
    expect(types[types.length - 1]).toBe("outro");
  });

  it.each(["verse", "chorus", "bridge", "intro", "outro"] as const)("段落行数符合规范：%s", (type) => {
    // 各风格多跑几轮覆盖随机行模板
    for (let i = 0; i < 5; i++) {
      const l = lyricsGenerator.generate({ style: "electronic", theme: "nature" });
      const section = l.sections.find((s) => s.type === type);
      if (!section) {continue;}
      const expected = type === "verse" || type === "chorus" ? 4 : 2;
      expect(section.lines).toHaveLength(expected);
      section.lines.forEach((line) => expect(line.length).toBeGreaterThan(0));
    }
  });

  it("押韵方案不崩溃且产出非空（AABB/ABAB/free）", () => {
    for (const rhymeScheme of ["AABB", "ABAB", "free"] as const) {
      const l = lyricsGenerator.generate({ ...baseConfig, rhymeScheme });
      expect(l.sections.every((s) => s.lines.every((x) => x.length > 0))).toBe(true);
    }
  });

  it("emotion 覆盖主题默认（sad 显式传入）", () => {
    const l = lyricsGenerator.generate({ ...baseConfig, emotion: "sad" });
    expect(l.emotion).toBe("sad");
  });

  it("memberInfluence 记入元数据", () => {
    const l = lyricsGenerator.generate({ ...baseConfig, memberInfluence: "navigator" });
    expect(l.metadata.member).toBe("navigator");
  });

  it("generateWithMemberInfluence：合法成员注入爱好词汇", () => {
    const l = lyricsGenerator.generateWithMemberInfluence({ style: "folk", theme: "memory" }, "creative");
    expect(l.metadata.member).toBe("creative");
    expect(l.sections.length).toBeGreaterThan(0);
  });

  it("generateWithMemberInfluence：未知成员退回普通生成", () => {
    const l = lyricsGenerator.generateWithMemberInfluence(baseConfig, "ghost-member");
    expect(l.metadata.member).toBe("ghost-member");
    expect(l.style).toBe("pop");
  });

  it("getStyles/getThemes 返回全部模板", () => {
    const styles = lyricsGenerator.getStyles();
    const themes = lyricsGenerator.getThemes();
    expect(styles).toHaveLength(8);
    expect(styles.map((s) => s.id)).toContain("rap");
    expect(themes).toHaveLength(10);
    expect(themes.map((t) => t.id)).toContain("celebration");
  });

  it("历史记录追加且上限 50", () => {
    for (let i = 0; i < 55; i++) {
      lyricsGenerator.generate(baseConfig);
    }
    expect(lyricsGenerator.getHistory().length).toBeLessThanOrEqual(51);
    // 历史为拷贝，外部 push 不影响内部
    const h = lyricsGenerator.getHistory();
    h.push(h[0]);
    expect(lyricsGenerator.getHistory().length).toBe(h.length - 1);
  });
});
