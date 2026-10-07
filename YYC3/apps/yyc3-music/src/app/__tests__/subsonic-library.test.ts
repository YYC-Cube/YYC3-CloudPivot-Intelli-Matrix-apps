/**
 * @file: subsonic-library.test.ts
 * @description: E2 Subsonic 曲库核心测试 —— ID3v2.3 字节解析/临时目录扫描三级分组/搜索/id 编解码/响应包
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [music], [e2], [subsonic], [test]
 */

import { describe, it, expect, beforeEach, afterAll } from "vitest";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  parseId3Tags,
  parseFileName,
  buildLibrary,
  searchLibrary,
  encodeId,
  decodeId,
  okResponse,
  errorResponse,
  SUBSONIC_VERSION,
} from "../../../deploy/subsonic-library.mjs";

// ─── ID3v2.3 字节 fixture 工厂 ───

function textFrame(id: string, text: string): Buffer {
  const payload = Buffer.concat([Buffer.from([3]), Buffer.from(text, "utf8")]); // encoding 3 = utf8
  const header = Buffer.alloc(10);
  header.write(id, 0, "latin1");
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function id3Buffer(frames: Buffer[]): Buffer {
  const body = Buffer.concat(frames);
  const header = Buffer.alloc(10);
  header.write("ID3", 0, "latin1");
  header[3] = 3; // v2.3
  const size = ((body.length & 0x7f) | ((body.length >> 7 & 0x7f) << 8) | ((body.length >> 14 & 0x7f) << 16) | ((body.length >> 21 & 0x7f) << 24));
  header.writeUInt32BE(size, 6); // v2.3 用常规大端（非 syncsafe 语义由解析侧按数值处理）
  return Buffer.concat([header, body]);
}

// ─── 临时曲库 fixture ───

const tmpDirs: string[] = [];
async function makeTrack(root: string, rel: string, withId3: boolean, tags = { title: "T", artist: "A", album: "L" }) {
  const abs = path.join(root, rel);
  await fsp.mkdir(path.dirname(abs), { recursive: true });
  let content: Buffer;
  if (withId3) {
    const audio = Buffer.from("fff3".repeat(64), "hex");
    content = Buffer.concat([id3Buffer([textFrame("TIT2", tags.title), textFrame("TPE1", tags.artist), textFrame("TALB", tags.album)]), audio]);
  } else {
    content = Buffer.from("fff3".repeat(32), "hex");
  }
  await fsp.writeFile(abs, content);
}

async function makeLibrary(): Promise<string> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "subsonic-test-"));
  tmpDirs.push(root);
  await makeTrack(root, "Music-A/沫言-往事如风.mp3", true, { title: "往事如风", artist: "沫言", album: "Music-A" });
  await makeTrack(root, "Music-A/沫言-昨日的酒.mp3", true, { title: "昨日的酒", artist: "沫言", album: "Music-A" });
  await makeTrack(root, "Music-B/千行 - 夜航星.mp3", false); // 无标签 → 文件名回退
  return root;
}

afterAll(() => {
  for (const d of tmpDirs) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ }
  }
});

describe("Subsonic 曲库核心", () => {
  beforeEach(() => { tmpDirs.length = 0; });

  describe("parseId3Tags", () => {
    it("解析 v2.3 TIT2/TPE1/TALB", () => {
      const tags = parseId3Tags(id3Buffer([textFrame("TIT2", "往事如风"), textFrame("TPE1", "沫言"), textFrame("TALB", "Music-A")]));
      expect(tags?.title).toBe("往事如风");
      expect(tags?.artist).toBe("沫言");
      expect(tags?.album).toBe("Music-A");
    });

    it("非 ID3 头返回 null", () => {
      expect(parseId3Tags(Buffer.from("fff3", "hex"))).toBeNull();
    });
  });

  describe("parseFileName", () => {
    it("歌手 - 标题 约定", () => {
      expect(parseFileName("千行 - 夜航星.mp3")).toEqual({ artist: "千行", title: "夜航星" });
    });
    it("无约定 → 未知艺术家", () => {
      const r = parseFileName("夜航星.mp3");
      expect(r.artist).toBe("未知艺术家");
      expect(r.title).toBe("夜航星");
    });
  });

  describe("buildLibrary", () => {
    it("三级分组：艺术家/专辑/曲目 + id 可解码", async () => {
      const root = await makeLibrary();
      const lib = await buildLibrary([root]);

      expect(lib.tracks).toHaveLength(3);
      // 无标签文件名回退：artist "千行"，album = 父目录 Music-B
      const qianxing = lib.tracks.find((t) => t.title === "夜航星")!;
      expect(qianxing.artist).toBe("千行");
      expect(qianxing.album).toBe("Music-B");
      // ID3 命中
      const old = lib.tracks.find((t) => t.title === "往事如风")!;
      expect(old.artist).toBe("沫言");

      // 艺术家分组
      const muying = lib.artists.find((a) => a.name === "沫言")!;
      expect(muying.songCount).toBe(2);
      expect(muying.albumCount).toBe(1);

      // id 解码回路径（临时根目录名前缀 + under；生产端前缀为 Music-Mp3）
      expect(decodeId(old.id)?.endsWith("Music-A/沫言-往事如风.mp3")).toBe(true);
      expect(decodeId(old.albumId)?.endsWith("沫言/Music-A")).toBe(true);
      expect(encodeId("tr", "x").startsWith("tr-")).toBe(true);
    });

    it("searchLibrary 按曲名/艺术家过滤", async () => {
      const root = await makeLibrary();
      const lib = await buildLibrary([root]);
      expect(searchLibrary(lib, "夜航").songs).toHaveLength(1);
      expect(searchLibrary(lib, "沫言").artists).toHaveLength(1);
      expect(searchLibrary(lib, "").songs).toHaveLength(0);
    });

    it("空目录 → 空曲库", async () => {
      const root = await fsp.mkdtemp(path.join(os.tmpdir(), "subsonic-empty-"));
      tmpDirs.push(root);
      const lib = await buildLibrary([root]);
      expect(lib.tracks).toHaveLength(0);
      expect(lib.artists).toHaveLength(0);
    });
  });

  describe("响应包", () => {
    it("ok/error 包装与版本号", () => {
      const ok = okResponse({ license: { valid: true } });
      expect(ok["subsonic-response"].status).toBe("ok");
      expect(ok["subsonic-response"].version).toBe(SUBSONIC_VERSION);
      const err = errorResponse(10, "missing");
      expect(err["subsonic-response"].status).toBe("failed");
      expect(err["subsonic-response"].error?.code).toBe(10);
    });
  });
});
