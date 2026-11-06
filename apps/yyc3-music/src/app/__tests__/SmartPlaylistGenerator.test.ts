/**
 * @file: SmartPlaylistGenerator.test.ts
 * @description: 智能播放列表生成器单元测试（自 ai-family 宿主移植，lib 字节一致）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-04-04
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module]
 */

import { describe, it, expect } from "vitest";
import smartPlaylistGenerator, {
  type TrackInfo,
} from "../lib/SmartPlaylistGenerator";
import { type EmotionState } from "../lib/EmotionMusicBridge";

describe("SmartPlaylistGenerator", () => {
  const sampleTracks: TrackInfo[] = [
    { id: 1, title: "Happy Song", artist: "Artist A", duration: "3:30", genre: "pop", tempo: 120, energy: 75, valence: 80 },
    { id: 2, title: "Sad Song", artist: "Artist B", duration: "4:00", genre: "ballad", tempo: 70, energy: 30, valence: 25 },
    { id: 3, title: "Energetic Track", artist: "Artist C", duration: "3:45", genre: "electronic", tempo: 140, energy: 90, valence: 70 },
    { id: 4, title: "Calm Music", artist: "Artist D", duration: "5:00", genre: "ambient", tempo: 60, energy: 20, valence: 50 },
    { id: 5, title: "Rock Anthem", artist: "Artist E", duration: "4:15", genre: "rock", tempo: 130, energy: 85, valence: 65 },
  ];

  const sampleEmotionHistory: EmotionState[] = [
    { type: "happy", confidence: 0.8, intensity: 0.75, timestamp: Date.now() - 1000 },
    { type: "happy", confidence: 0.7, intensity: 0.65, timestamp: Date.now() - 2000 },
    { type: "excited", confidence: 0.6, intensity: 0.8, timestamp: Date.now() - 3000 },
  ];

  describe("calculateEmotionWeights", () => {
    it("should calculate emotion weights from history", () => {
      const weights = smartPlaylistGenerator.calculateEmotionWeights(sampleEmotionHistory);
      expect(weights.size).toBeGreaterThan(0);
      expect(weights.get("happy")).toBeGreaterThan(0);
    });

    it("should return empty map for empty history", () => {
      const weights = smartPlaylistGenerator.calculateEmotionWeights([]);
      expect(weights.size).toBe(0);
    });

    it("should weight recent emotions more heavily", () => {
      const recentHistory: EmotionState[] = [
        { type: "sad", confidence: 0.9, intensity: 0.9, timestamp: Date.now() - 100 },
        { type: "happy", confidence: 0.5, intensity: 0.3, timestamp: Date.now() - 100000 },
      ];
      const weights = smartPlaylistGenerator.calculateEmotionWeights(recentHistory);
      expect(weights.get("sad")).toBeGreaterThan(weights.get("happy") || 0);
    });
  });

  describe("getDominantEmotion", () => {
    it("should return dominant emotion from history", () => {
      const dominant = smartPlaylistGenerator.getDominantEmotion(sampleEmotionHistory);
      expect(dominant).toBe("happy");
    });

    it("should return neutral for empty history", () => {
      const dominant = smartPlaylistGenerator.getDominantEmotion([]);
      expect(dominant).toBe("neutral");
    });
  });

  describe("generatePlaylist", () => {
    it("should generate a playlist with correct structure", () => {
      const playlist = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory);
      expect(playlist).toHaveProperty("name");
      expect(playlist).toHaveProperty("tracks");
      expect(playlist).toHaveProperty("createdAt");
      expect(playlist).toHaveProperty("duration");
    });

    it("should respect maxTracks option", () => {
      const playlist = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory, {
        maxTracks: 3,
      });
      expect(playlist.tracks.length).toBeLessThanOrEqual(3);
    });

    it("should return empty playlist for no tracks", () => {
      const playlist = smartPlaylistGenerator.generatePlaylist([], sampleEmotionHistory);
      expect(playlist.tracks.length).toBe(0);
      expect(playlist.name).toBe("空播放列表");
    });

    it("should set target emotion based on dominant emotion", () => {
      const playlist = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory);
      expect(playlist.targetEmotion).toBe("happy");
    });

    it("should shuffle tracks when shuffle option is true", () => {
      const playlist1 = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory, {
        shuffle: true,
      });
      const playlist2 = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory, {
        shuffle: true,
      });
      const sameOrder = playlist1.tracks.every(
        (track, index) => track.id === playlist2.tracks[index]?.id
      );
      expect(sameOrder).toBe(false);
    });
  });

  describe("scoreTrack", () => {
    it("should score tracks based on emotion match", () => {
      const happyTrack: TrackInfo = {
        id: 1,
        title: "Happy",
        artist: "Test",
        duration: "3:00",
        genre: "pop",
        tempo: 120,
        energy: 80,
        valence: 85,
      };
      const score = smartPlaylistGenerator.scoreTrack(happyTrack, "happy", new Map([["happy", 1]]));
      expect(score).toBeGreaterThan(0);
    });

    it("should give lower score to mismatched tracks", () => {
      const sadTrack: TrackInfo = {
        id: 1,
        title: "Sad",
        artist: "Test",
        duration: "3:00",
        genre: "ballad",
        tempo: 60,
        energy: 20,
        valence: 20,
      };
      const happyScore = smartPlaylistGenerator.scoreTrack(sadTrack, "happy", new Map([["happy", 1]]));
      const sadScore = smartPlaylistGenerator.scoreTrack(sadTrack, "sad", new Map([["sad", 1]]));
      expect(sadScore).toBeGreaterThan(happyScore);
    });
  });

  describe("addTransitionTracks", () => {
    it("should add transition tracks between different emotion sections", () => {
      const playlist = smartPlaylistGenerator.generatePlaylist(sampleTracks, sampleEmotionHistory, {
        includeTransition: true,
        maxTracks: 10,
      });
      expect(playlist.tracks.length).toBeGreaterThan(0);
    });
  });

  describe("扩展覆盖（music 专项新增）", () => {
    it("generateMoodBoostPlaylist：按目标情绪排序并截取 15 首", () => {
      const many: TrackInfo[] = Array.from({ length: 20 }, (_, i) => ({
        id: i, title: `t${i}`, artist: "A", duration: "3:00",
        genre: "pop", energy: 80 - i, valence: 90 - i, tempo: 120,
      }));
      const pl = smartPlaylistGenerator.generateMoodBoostPlaylist(many, "sad", "happy");
      expect(pl.tracks.length).toBeLessThanOrEqual(15);
      expect(pl.name).toContain("心情提升");
      expect(pl.targetEmotion).toBe("happy");
      expect(pl.description).toContain("音乐旅程");
      // 无元数据曲目不崩溃且得分为 0
      const bare = smartPlaylistGenerator.generateMoodBoostPlaylist(
        [{ id: 1, title: "x", artist: "y", duration: "3:00" }], "sad", "happy",
      );
      expect(bare.tracks).toHaveLength(1);
    });

    it("generateFocusPlaylist：能量 30-60 + 器乐度高优先", () => {
      const tracks: TrackInfo[] = [
        { id: 1, title: "focus-ok", artist: "A", duration: "3:00", energy: 45, tempo: 100, speechiness: 10, instrumentalness: 80 } as TrackInfo,
        { id: 2, title: "too-loud", artist: "A", duration: "3:00", energy: 90 } as TrackInfo,
        { id: 3, title: "too-vocal", artist: "A", duration: "3:00", energy: 40, speechiness: 60, instrumentalness: 80 } as TrackInfo,
        { id: 4, title: "not-instr", artist: "A", duration: "3:00", energy: 40, speechiness: 10, instrumentalness: 10 } as TrackInfo,
        { id: 5, title: "tempo-off", artist: "A", duration: "3:00", energy: 45, tempo: 160, speechiness: 10, instrumentalness: 80 } as TrackInfo,
      ];
      const pl = smartPlaylistGenerator.generateFocusPlaylist(tracks);
      expect(pl.name).toBe("专注时刻");
      expect(pl.targetEmotion).toBe("calm");
      expect(pl.tracks.map((t) => t.title)).toEqual(["focus-ok", "tempo-off"]);
    });

    it("时长解析：mm:ss 正常，非法格式回退 3 分钟", () => {
      const one = smartPlaylistGenerator.generatePlaylist(
        [{ id: 1, title: "a", artist: "b", duration: "2:30" }], [],
        { maxDuration: 60 * 60 * 1000 },
      );
      expect(one.duration).toBe(150000);
      const fallback = smartPlaylistGenerator.generatePlaylist(
        [{ id: 1, title: "a", artist: "b", duration: "无效" }], [],
        { maxDuration: 60 * 60 * 1000 },
      );
      expect(fallback.duration).toBe(180000);
    });

    it("超过 24h 的情绪不计入权重", () => {
      const weights = smartPlaylistGenerator.calculateEmotionWeights([
        { type: "happy", confidence: 1, intensity: 1, timestamp: Date.now() - 25 * 60 * 60 * 1000 },
      ]);
      expect(weights.size).toBe(0);
    });

    it("minDuration 提前截断选曲", () => {
      const tracks: TrackInfo[] = [
        { id: 1, title: "a", artist: "b", duration: "10:00" },
        { id: 2, title: "c", artist: "d", duration: "10:00" },
      ];
      const pl = smartPlaylistGenerator.generatePlaylist(tracks, [], { minDuration: 10 * 60 * 1000 });
      // 第一首即满足 minDuration → 提前停止
      expect(pl.tracks).toHaveLength(1);
    });
  });
});
