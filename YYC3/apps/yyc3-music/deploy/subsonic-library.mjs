/**
 * @file: subsonic-library.mjs
 * @description: E2 Subsonic 兼容层曲库核心 —— 零依赖 ID3v2.3/2.4 解析 + 目录递归扫描 + 三级分组 + id 编解码（server.mjs 与 vitest 共用）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [music], [e2], [subsonic], [library]
 * @trace_id: YYC3-music-subsonic-library-20261006-001
 */

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

export const SUBSONIC_VERSION = "1.16.1";
const AUDIO_EXTS = new Set([".mp3", ".m4a", ".flac", ".ogg", ".wav"]);
const CONTENT_TYPES = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};

// ============================================================
// id 编解码：base64url(relativePath) 加前缀（无状态，可解码回路径）
// ============================================================

export function encodeId(prefix, relPath) {
  return `${prefix}-${Buffer.from(relPath, "utf-8").toString("base64url")}`;
}

export function decodeId(id) {
  const dash = id.indexOf("-");
  if (dash < 0) { return null; }
  try {
    return Buffer.from(id.slice(dash + 1), "base64url").toString("utf-8");
  } catch {
    return null;
  }
}

// ============================================================
// 极简 ID3v2.3/2.4 解析（TIT2/TPE1/TALB）
// ============================================================

function syncsafe(b, i) {
  return ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) | ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f);
}

function decodeText(buf, encoding) {
  try {
    if (encoding === 0) { return buf.toString("latin1"); }
    if (encoding === 1) {
      const s = buf.toString("utf16le");
      return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
    }
    if (encoding === 2) {
      const swapped = Buffer.from(buf);
      swapped.byteLength % 2 === 0 && swapped.swap16();
      return swapped.toString("utf16le").replace(/\u0000+$/, "");
    }
    return buf.toString("utf8");
  } catch {
    return "";
  }
}

/** 解析 ID3v2.3/2.4 标签；非 ID3 头返回 null */
export function parseId3Tags(buf) {
  if (buf.length < 10 || buf[0] !== 0x49 || buf[1] !== 0x44 || buf[2] !== 0x33) { return null; }
  const major = buf[3];
  if (major !== 3 && major !== 4) { return null; }
  const tagSize = syncsafe(buf, 6);
  const tags = { title: null, artist: null, album: null };
  let i = 10;
  const end = Math.min(10 + tagSize, buf.length);
  while (i + 10 <= end) {
    const id = buf.toString("latin1", i, i + 4);
    if (!/^[A-Z0-9]{4}$/.test(id)) { break; } // padding
    const size = major === 4 ? syncsafe(buf, i + 4) : buf.readUInt32BE(i + 4);
    const dataStart = i + 10;
    if (size <= 0 || dataStart + size > end) { break; }
    if (id === "TIT2") { tags.title = decodeText(buf.subarray(dataStart + 1, dataStart + size), buf[dataStart]); }
    else if (id === "TPE1") { tags.artist = decodeText(buf.subarray(dataStart + 1, dataStart + size), buf[dataStart]); }
    else if (id === "TALB") { tags.album = decodeText(buf.subarray(dataStart + 1, dataStart + size), buf[dataStart]); }
    i = dataStart + size;
  }
  return tags;
}

/** 文件名回退解析：`歌手 - 标题` 约定（与 E1 library-scanner 同语义） */
export function parseFileName(fileName) {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim();
  const m = base.match(/^(.{1,64}?)\s*[-–—]\s*(.{1,120})$/); // 兼容无空格连字符（沫言-往事如风）
  if (m) {
    return { artist: m[1].trim() || "未知艺术家", title: m[2].trim() };
  }
  return { artist: "未知艺术家", title: base };
}

// ============================================================
// 曲库构建
// ============================================================

async function walkAudio(absDir, under, out, rootName) {
  let entries = [];
  try {
    entries = await fsp.readdir(absDir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const abs = path.join(absDir, e.name);
    const relUnder = under ? path.posix.join(under, e.name) : e.name;
    if (e.isDirectory()) {
      await walkAudio(abs, relUnder, out, rootName);
    } else if (AUDIO_EXTS.has(path.extname(e.name).toLowerCase())) {
      out.push({ under: relUnder.split(path.sep).join("/"), rootName, abs, ext: path.extname(e.name).toLowerCase() });
    }
  }
}

/** 单文件标签读取：ID3 优先，文件名回退 */
export async function readTrackMeta(abs, rel) {
  let tags = null;
  try {
    const fh = await fsp.open(abs, "r");
    const buf = Buffer.alloc(1024);
    const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
    await fh.close();
    tags = parseId3Tags(buf.subarray(0, bytesRead));
  } catch {
    tags = null;
  }
  const fallback = parseFileName(path.basename(rel));
  const album = tags?.album || path.basename(path.dirname(rel));
  return {
    title: tags?.title || fallback.title,
    artist: tags?.artist || fallback.artist,
    album,
    rel,
    ext: path.extname(rel).toLowerCase(),
    size: (await fsp.stat(abs)).size,
  };
}

/** 扫描多个根目录 → { artists, albums, tracks }（id 稳定可解码） */
export async function buildLibrary(roots) {
  const files = [];
  for (const rootAbs of roots) {
    await walkAudio(rootAbs, "", files, path.basename(rootAbs));
  }
  const tracks = [];
  const artistMap = new Map();
  const albumMap = new Map();

  for (const f of files) {
    // 展示/流媒体相对路径：<根目录名>/<under>（生产端根名即 public 下的 Music-Mp3 / D-Music）
    const rel = path.posix.join(f.rootName, f.under);
    const albumFallback = path.posix.dirname(f.under) === "." ? "单曲" : path.posix.basename(path.posix.dirname(f.under));
    const meta = await readTrackMeta(f.abs, f.under);
    const trackId = encodeId("tr", rel);
    const artistId = encodeId("ar", meta.artist);
    const albumKey = `${meta.artist}||${meta.album}`;
    let albumId = albumMap.get(albumKey)?.id;
    if (!albumId) {
      albumId = encodeId("al", `${meta.artist}/${meta.album}`);
      albumMap.set(albumKey, { id: albumId, title: meta.album, artist: meta.artist, artistId, songCount: 0 });
    }
    albumMap.get(albumKey).songCount += 1;
    const am = artistMap.get(meta.artist) ?? { id: artistId, name: meta.artist, albumCount: 0, songCount: 0 };
    am.songCount += 1;
    artistMap.set(meta.artist, am);

    tracks.push({
      id: trackId,
      title: meta.title,
      artist: meta.artist,
      artistId,
      album: meta.album,
      albumId,
      path: `/${rel}`,
      suffix: meta.ext.slice(1),
      contentType: CONTENT_TYPES[meta.ext] ?? "application/octet-stream",
      size: meta.size,
    });
  }

  const albums = [...albumMap.values()];
  const artists = [...artistMap.values()].map((a) => ({
    ...a,
    albumCount: albums.filter((al) => al.artistId === a.id).length,
  }));

  return { artists, albums, tracks };
}

/** search2/search3：按艺术家/专辑/曲名子串匹配 */
export function searchLibrary(library, query, limit = 20) {
  const q = (query ?? "").toLowerCase();
  if (!q) { return { artists: [], albums: [], songs: [] }; }
  return {
    artists: library.artists.filter((a) => a.name.toLowerCase().includes(q)).slice(0, limit),
    albums: library.albums.filter((a) => a.title.toLowerCase().includes(q)).slice(0, limit),
    songs: library.tracks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, limit),
  };
}

// ============================================================
// Subsonic 响应包
// ============================================================

export function okResponse(data = {}) {
  return { "subsonic-response": { status: "ok", version: SUBSONIC_VERSION, ...data } };
}

export function errorResponse(code, message = "") {
  return { "subsonic-response": { status: "failed", version: SUBSONIC_VERSION, error: { code, message } } };
}

export const SUBSONIC_ERRORS = {
  GENERIC: 0,
  MISSING_PARAM: 10,
  BAD_CREDENTIALS: 40,
  NOT_FOUND: 70,
};
