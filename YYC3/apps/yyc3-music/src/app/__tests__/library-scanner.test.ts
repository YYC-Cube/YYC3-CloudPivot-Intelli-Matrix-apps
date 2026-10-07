/**
 * @file: library-scanner.test.ts
 * @description: E1 曲库扫描测试 —— 文件名解析/去重/分组统计/MusicTrack 兼容映射
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [music], [scanner]
 * @trace_id: YYC3-music-scanner-test-001
 */

import { describe, it, expect } from "vitest";
import {
  scanLibrary,
  parseFileName,
  toMusicTracks,
  type ScanEntry,
} from "../lib/library-scanner";

const ENTRIES: ScanEntry[] = [
  { path: "Music-Mp3/周杰伦 - 晴天.mp3", sizeBytes: 1024 * 1024, durationSec: 269 },
  { path: "Music-Mp3/周杰伦 - 晴天.mp3", sizeBytes: 1024 * 1024, durationSec: 269 }, // 路径重复
  { path: "D-Music/albums/夜曲/周杰伦 - 夜曲.mp3", sizeBytes: 900_000, durationSec: 226 },
  { path: "D-Music/Sad Piano - 晚安曲.mp3", sizeBytes: 500_000 },
  { path: "D-Music/EDM 燃曲 Rock Mix.flac", sizeBytes: 8_000_000 },
  { path: "D-Music/cover.jpg", sizeBytes: 100_000 }, // 不支持
  { path: "Music-Mp3/无名曲.mp3" }, // 无大小：不做内容指纹去重
];

describe("parseFileName", () => {
  it("艺术家 - 标题 解析", () => {
    expect(parseFileName("周杰伦 - 晴天.mp3")).toEqual({ artist: "周杰伦", title: "晴天" });
    expect(parseFileName("A_B - C_D.mp3")).toEqual({ artist: "A B", title: "C D" });
  });
  it("无分隔符：未知艺术家", () => {
    expect(parseFileName("无名曲.mp3")).toEqual({ artist: "未知艺术家", title: "无名曲" });
  });
});

describe("scanLibrary", () => {
  const report = scanLibrary(ENTRIES);

  it("去重：同路径与同内容指纹剔除", () => {
    expect(report.tracks).toHaveLength(5);
    expect(report.duplicates).toHaveLength(1);
    expect(report.unsupported).toEqual(["D-Music/cover.jpg"]);
  });

  it("元数据归一：情绪/流派/专辑推断", () => {
    const night = report.tracks.find((t) => t.title === "夜曲")!;
    expect(night.album).toBe("夜曲"); // albums/ 目录
    const piano = report.tracks.find((t) => t.title === "晚安曲")!;
    expect(piano.artist).toBe("Sad Piano");
    expect(piano.emotion).toBe("calm");
    expect(piano.genre).toBe("钢琴曲");
    const edm = report.tracks.find((t) => t.title.includes("燃曲"))!;
    expect(edm.emotion).toBe("energetic");
    expect(edm.ext).toBe("flac");
  });

  it("分组统计与总大小", () => {
    expect(report.byArtist["周杰伦"]).toBe(2);
    expect(report.byArtist["未知艺术家"]).toBe(2); // 无名曲 + EDM 燃曲（无"艺术家 - 标题"分隔）
    expect(report.totalBytes).toBe(1024 * 1024 + 900_000 + 500_000 + 8_000_000);
  });

  it("ID 稳定且唯一", () => {
    const ids = report.tracks.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(scanLibrary(ENTRIES).tracks.map((t) => t.id)).toEqual(ids);
  });
});

describe("toMusicTracks 兼容映射", () => {
  it("字段映射完整（MusicTrack 契约）", () => {
    const report = scanLibrary([{ path: "Music-Mp3/x - y.mp3", durationSec: 30 }]);
    const [mt] = toMusicTracks(report);
    expect(mt).toMatchObject({
      title: "y",
      artist: "x",
      album: "单曲",
      duration: 30,
      emotion: "neutral",
      genre: "未分类",
    });
    expect(mt.id).toBeTruthy();
  });
});
