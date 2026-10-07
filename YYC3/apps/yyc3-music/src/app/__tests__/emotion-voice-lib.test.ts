/**
 * @file: emotion-voice-lib.test.ts
 * @description: 情感音乐桥 + 语音命令解析器全覆盖 — 情感检测/行为分析/推荐映射/中英文命令/参数提取
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[emotion],[voice]
 */

import { describe, it, expect, beforeEach } from "vitest";
import emotionMusicBridge, {
  EMOTION_MUSIC_MAPPINGS,
  type EmotionState,
  type UserBehavior,
} from "../lib/EmotionMusicBridge";
import musicEventBus from "../lib/MusicEventBus";
import {
  parseVoiceCommand,
  parseVoiceCommandWithFallback,
  getSupportedCommands,
  getCommandKeywords,
  isCommandSupported,
} from "../lib/VoiceCommandParser";

// ============================================================
// EmotionMusicBridge
// ============================================================

describe("EmotionMusicBridge", () => {
  beforeEach(() => {
    // 桥为单例，通过重新检测中性情绪重置基线
    emotionMusicBridge.detectEmotion("随便听听", { clickFrequency: 1, dwellTime: 1, scrollSpeed: 10 });
  });

  describe("analyzeSentiment", () => {
    it("空/非字符串输入 → 0", () => {
      expect(emotionMusicBridge.analyzeSentiment("")).toBe(0);
      expect(emotionMusicBridge.analyzeSentiment(null as unknown as string)).toBe(0);
    });

    it("正向关键词加分", () => {
      const s = emotionMusicBridge.analyzeSentiment("今天真开心，太棒了");
      expect(s).toBeGreaterThan(0.3);
    });

    it("负向/焦虑/困惑关键词减分且封底 -1", () => {
      const s = emotionMusicBridge.analyzeSentiment("难过 讨厌 恨 失望 沮丧 bad hate angry disappointed 焦虑 紧张 害怕 困惑 迷茫");
      expect(s).toBe(-1);
    });

    it("中性文本 → 0", () => {
      expect(emotionMusicBridge.analyzeSentiment("今天天气如何")).toBe(0);
    });

    it("大小写不敏感（英文）", () => {
      expect(emotionMusicBridge.analyzeSentiment("LOVE this")).toBeGreaterThan(0);
    });
  });

  describe("analyzeBehavior", () => {
    const base: UserBehavior = { clickFrequency: 5, dwellTime: 10, scrollSpeed: 50 };
    it("平静行为全 false", () => {
      expect(emotionMusicBridge.analyzeBehavior(base)).toEqual({
        isImpatient: false, isHesitant: false, isRushed: false, isTypingFast: false,
      });
    });
    it("急躁/犹豫/匆忙/打字快 全 true", () => {
      const r = emotionMusicBridge.analyzeBehavior({ clickFrequency: 20, dwellTime: 60, scrollSpeed: 200, typingSpeed: 150 });
      expect(r.isImpatient).toBe(true);
      expect(r.isHesitant).toBe(true);
      expect(r.isRushed).toBe(true);
      expect(r.isTypingFast).toBe(true);
    });
    it("无 typingSpeed 字段 → isTypingFast false", () => {
      expect(emotionMusicBridge.analyzeBehavior({ clickFrequency: 1, dwellTime: 1, scrollSpeed: 1 }).isTypingFast).toBe(false);
    });
  });

  describe("detectEmotion", () => {
    it("强正向 → happy；配匆忙行为 → excited", () => {
      const calm = emotionMusicBridge.detectEmotion("开心 喜欢 爱");
      expect(calm.type).toBe("happy");
      expect(calm.confidence).toBe(0.75);
      expect(calm.intensity).toBeGreaterThanOrEqual(0.7);

      const rushed = emotionMusicBridge.detectEmotion("开心 喜欢 爱", { clickFrequency: 1, dwellTime: 1, scrollSpeed: 500 });
      expect(rushed.type).toBe("excited");
    });

    it("强负向 → sad；配急躁行为 → angry", () => {
      const sad = emotionMusicBridge.detectEmotion("难过 失望");
      expect(sad.type).toBe("sad");
      expect(sad.confidence).toBe(0.7);

      const angry = emotionMusicBridge.detectEmotion("难过 失望", { clickFrequency: 50, dwellTime: 1, scrollSpeed: 10 });
      expect(angry.type).toBe("angry");
      expect(angry.intensity).toBeGreaterThanOrEqual(0.8);
    });

    it("轻度焦虑区间 → anxious", () => {
      const r = emotionMusicBridge.detectEmotion("有点紧张");
      expect(r.type).toBe("anxious");
      expect(r.confidence).toBe(0.65);
    });

    it("犹豫行为 → confused", () => {
      const r = emotionMusicBridge.detectEmotion("嗯", { clickFrequency: 1, dwellTime: 60, scrollSpeed: 10 });
      expect(r.type).toBe("confused");
    });

    it("弱正向区间 → calm；中性 → neutral", () => {
      const calm = emotionMusicBridge.detectEmotion("还好");
      expect(calm.type).toBe("calm");
      const neutral = emotionMusicBridge.detectEmotion("今天天气如何");
      expect(neutral.type).toBe("neutral");
      expect(neutral.confidence).toBe(0.6);
    });

    it("更新 currentEmotion 并发事件", () => {
      const events: string[] = [];
      const unsub = musicEventBus.subscribeAll((e) => events.push(e.type));
      const r = emotionMusicBridge.detectEmotion("开心 喜欢");
      expect(emotionMusicBridge.getCurrentEmotion()).toBe(r);
      expect(events).toContain("emotion:detected");
      // 类型变化 → 追加 emotion:changed
      emotionMusicBridge.detectEmotion("难过");
      expect(events).toContain("emotion:changed");
      unsub();
    });

    it("历史记录保留且上限 50", () => {
      for (let i = 0; i < 55; i++) {
        emotionMusicBridge.detectEmotion("开心 喜欢 爱 很棒 好喜欢 很爱 很兴奋 满足 wonderful great good");
      }
      expect(emotionMusicBridge.getEmotionHistory().length).toBeLessThanOrEqual(51);
    });
  });

  describe("getMusicRecommendation", () => {
    it("九类情绪映射完整", () => {
      expect(Object.keys(EMOTION_MUSIC_MAPPINGS)).toHaveLength(9);
      const rec = emotionMusicBridge.getMusicRecommendation("happy");
      expect(rec.preferredGenres).toContain("pop");
      expect(rec.color).toBe("#FFD700");
    });
  });

  describe("getRecommendedTracksForEmotion", () => {
    it("按四维匹配打分排序并给出理由", () => {
      const scored = emotionMusicBridge.getRecommendedTracksForEmotion("happy", [
        { id: 1, title: "perfect", genre: "pop", tempo: 120, energy: 75, valence: 85 },
        { id: 2, title: "mismatch", genre: "metal", tempo: 180, energy: 10, valence: 5 },
      ]);
      expect(scored[0].id).toBe(1);
      expect(scored[0].score).toBeCloseTo(1.0, 1);
      expect(scored[0].reason).toContain("音乐风格");
      expect(scored[1].reason).toBe("推荐曲目");
    });
  });

  describe("suggestMusicAction", () => {
    it.each([
      ["sad", "change_playlist", "healing"],
      ["anxious", "change_playlist", "healing"],
      ["angry", "change_playlist", "release"],
      ["confused", "change_playlist", "focus"],
    ] as const)("情绪 %s → %s (%s)", (emotion, action, playlistType) => {
      const r = emotionMusicBridge.suggestMusicAction(emotion);
      expect(r.action).toBe(action);
      expect(r.playlistType).toBe(playlistType);
    });

    it.each(["happy", "excited", "calm", "relaxed", "neutral"] as const)("情绪 %s → play", (emotion) => {
      expect(emotionMusicBridge.suggestMusicAction(emotion).action).toBe("play");
    });
  });
});

// ============================================================
// VoiceCommandParser
// ============================================================

describe("VoiceCommandParser", () => {
  describe("parseVoiceCommand — 中文命令", () => {
    it.each([
      ["播放音乐", "play"],
      ["请暂停", "pause"],
      ["下一首", "next"],
      ["上一首", "previous"],
      ["换一首歌", "next"],
      ["大声点", "volume_up"],
      ["小声点", "volume_down"],
      ["静音", "mute"],
      ["取消静音", "unmute"],
      ["我喜欢这首", "like"],
      ["取消收藏", "unlike"],
      ["随机播放", "shuffle"],
      ["单曲循环", "repeat"],
      ["切换播放", "toggle"],
    ])("「%s」→ %s", (text, cmd) => {
      const r = parseVoiceCommand(text);
      expect(r?.command).toBe(cmd);
      expect(r?.rawTranscript).toBe(text);
      expect(r?.matchedKeywords.length).toBeGreaterThan(0);
    });
  });

  describe("parseVoiceCommand — 英文命令", () => {
    it.each([
      ["play some music", "play"],
      ["STOP the music", "pause"],
      ["next song please", "next"],
      ["go back", "previous"],
      ["turn up", "volume_up"],
      ["volume down", "volume_down"],
      ["mute it", "mute"],
      ["restore sound", "unmute"],
      ["love this one", "like"],
      ["shuffle all", "shuffle"],
      ["loop this", "repeat"],
    ])("%s → %s", (text, cmd) => {
      expect(parseVoiceCommand(text)?.command).toBe(cmd);
    });
  });

  describe("parseVoiceCommand — 参数提取", () => {
    it("音量设为具体值（中/英）", () => {
      expect(parseVoiceCommand("播放音乐 音量调到50")?.params).toEqual({ volume: 50 });
      expect(parseVoiceCommand("play volume to 70")?.params).toEqual({ volume: 70 });
    });

    it("跳转到分:秒（中/英）", () => {
      expect(parseVoiceCommand("播放 跳到3分30秒")?.params?.seekTime).toBe(210);
      expect(parseVoiceCommand("play seek to 1:30")?.params?.seekTime).toBe(90);
    });

    it("快进/快退 秒与分钟", () => {
      expect(parseVoiceCommand("播放 快进30秒")?.params?.seekForward).toBe(30);
      expect(parseVoiceCommand("播放 快退2分钟")?.params?.seekBackward).toBe(120);
    });

    it("播放第 N 首（数字/中文数字）", () => {
      expect(parseVoiceCommand("播放 播放第三首")?.params?.trackIndex).toBe(2);
      expect(parseVoiceCommand("播放 播放第5首")?.params?.trackIndex).toBe(4);
      expect(parseVoiceCommand("play track 3")?.params?.trackIndex).toBe(2);
    });

    it("连续强调（再大声点）→ volumeDelta", () => {
      expect(parseVoiceCommand("播放 大声点，再大声点")?.params?.volumeDelta).toBe(20);
      expect(parseVoiceCommand("播放 小声点，再小声点")?.params?.volumeDelta).toBe(-20);
    });

    it("无参数命令 params 为 undefined", () => {
      expect(parseVoiceCommand("暂停")?.params).toBeUndefined();
    });
  });

  describe("边界与工具函数", () => {
    it("空/非法输入 → null；fallback → toggle", () => {
      expect(parseVoiceCommand("")).toBeNull();
      expect(parseVoiceCommand(null as unknown as string)).toBeNull();
      expect(parseVoiceCommand("完全无法识别的词")).toBeNull();

      const fb = parseVoiceCommandWithFallback("完全无法识别的词");
      expect(fb.command).toBe("toggle");
      expect(fb.confidence).toBe(0);
      // fallback 透传已解析命令
      expect(parseVoiceCommandWithFallback("暂停").command).toBe("pause");
    });

    it("置信度与关键词覆盖度相关", () => {
      const short = parseVoiceCommand("暂停");
      const long = parseVoiceCommand("麻烦你帮我把音乐暂停一下好吗");
      expect(short!.confidence).toBeGreaterThan(long!.confidence);
      expect(short!.confidence).toBeLessThanOrEqual(1);
    });

    it("标点归一化不影响命中", () => {
      expect(parseVoiceCommand("播放，音乐！")?.command).toBe("play");
    });

    it("getSupportedCommands / getCommandKeywords / isCommandSupported", () => {
      const cmds = getSupportedCommands();
      expect(cmds).toContain("play");
      expect(cmds).toContain("repeat");
      expect(getCommandKeywords("next")).toContain("切歌");
      expect(getCommandKeywords("nonexistent" as never)).toEqual([]);
      expect(isCommandSupported("mute")).toBe(true);
      expect(isCommandSupported("explode")).toBe(false);
    });
  });
});
