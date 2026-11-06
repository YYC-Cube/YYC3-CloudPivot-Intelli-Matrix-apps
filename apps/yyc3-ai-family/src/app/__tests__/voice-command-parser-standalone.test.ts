/**
 * @file: voice-command-parser-standalone.test.ts
 * @description: 参数短语独立解析回归 — 未命中命令词时按参数推断命令（覆盖率80专项缺陷4）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[voice],[regression]
 */

import { describe, it, expect } from "vitest";
import { parseVoiceCommand } from "../lib/VoiceCommandParser";

describe("VoiceCommandParser 参数独立提取（缺陷4回归）", () => {
  it("「音量调到50」单独出现 → set_volume + volume=50（原先解析为 null）", () => {
    const r = parseVoiceCommand("音量调到50");
    expect(r).not.toBeNull();
    expect(r!.command).toBe("set_volume");
    expect(r!.params?.volume).toBe(50);
    expect(r!.confidence).toBeGreaterThan(0.5); // 须过 FamilyVoiceSystem 的 >0.5 门槛
  });

  it("「volume to 30」英文独立短语 → set_volume + volume=30", () => {
    const r = parseVoiceCommand("volume to 30");
    expect(r!.command).toBe("set_volume");
    expect(r!.params?.volume).toBe(30);
  });

  it("「跳到2分30秒」独立短语 → seek + seekTime=150", () => {
    const r = parseVoiceCommand("跳到2分30秒");
    expect(r!.command).toBe("seek");
    expect(r!.params?.seekTime).toBe(150);
  });

  it("「大声点，再大声点」独立短语 → volume_up + volumeDelta=20", () => {
    const r = parseVoiceCommand("大声点，再大声点");
    expect(r!.command).toBe("volume_up");
    expect(r!.params?.volumeDelta).toBe(20);
  });

  it("「播放第三首」含命令词 → 仍走关键词路径（play）且带 trackIndex 参数", () => {
    const r = parseVoiceCommand("播放第三首");
    expect(r!.command).toBe("play");
    expect(r!.params?.trackIndex).toBe(2);
    expect(r!.matchedKeywords.length).toBeGreaterThan(0);
  });

  it("无命令词且无参数 → 仍为 null", () => {
    expect(parseVoiceCommand("今天天气怎么样")).toBeNull();
  });
});
