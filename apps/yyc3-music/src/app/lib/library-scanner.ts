/**
 * @file: library-scanner.ts
 * @description: YYC³ Music · E1 曲库扫描 —— 文件清单 → 归一曲目元数据 → 去重/分组/统计（Subsonic 兼容前置件）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [music], [library], [scanner]
 * @trace_id: YYC3-music-scanner-20261007-001
 *
 * @brief: 扫描 public 曲库文件路径（Music-Mp3 / D-Music），从文件名抽取 艺术家-标题，
 *         生成与 MusicTrack 兼容的归一元数据；去重（路径/内容指纹）、按艺术家/专辑分组、
 *         情绪与流派推断（文件名关键词），为 E2 Subsonic 兼容层（getArtists/getAlbum/scan API）打底。
 */

export interface ScanEntry {
  /** 相对路径或 URL */
  path: string;
  sizeBytes?: number;
  /** 秒（可来自既有清单） */
  durationSec?: number;
}

export interface ScannedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  audioUrl: string;
  duration: number;
  ext: string;
  sizeBytes?: number;
  emotion: "happy" | "sad" | "energetic" | "calm" | "love" | "neutral";
  genre: string;
}

export interface ScanReport {
  tracks: ScannedTrack[];
  /** 被去重剔除的路径 */
  duplicates: string[];
  /** 不支持的扩展名 */
  unsupported: string[];
  byArtist: Record<string, number>;
  byAlbum: Record<string, number>;
  totalBytes: number;
}

const AUDIO_EXT_RE = /\.(mp3|flac|m4a|ogg|wav|aac)$/i;

const EMOTION_KEYWORDS: Array<[RegExp, ScannedTrack["emotion"]]> = [
  [/love|浪漫|甜|恋爱/i, "love"],
  [/sad|悲伤|伤感|泪/i, "sad"],
  [/energ|rock|燃|热血|电音/i, "energetic"],
  [/happy|快乐|欢|喜/i, "happy"],
  [/calm|轻|纯|放松|钢琴|晚安/i, "calm"],
];

const GENRE_KEYWORDS: Array<[RegExp, string]> = [
  [/piano|钢琴/i, "钢琴曲"],
  [/rock|摇滚/i, "摇滚"],
  [/electr|edm|电音/i, "电子"],
  [/lofi|lo-fi|轻音/i, "Lo-Fi"],
  [/pop|流行/i, "流行"],
  [/ classical|古典/i, "古典"],
];

function inferEmotion(name: string): ScannedTrack["emotion"] {
  for (const [re, e] of EMOTION_KEYWORDS) {
    if (re.test(name)) { return e; }
  }
  return "neutral";
}

function inferGenre(name: string): string {
  for (const [re, g] of GENRE_KEYWORDS) {
    if (re.test(name)) { return g; }
  }
  return "未分类";
}

/** 从文件名抽取「艺术家 - 标题」；无分隔符时艺术家=未知艺术家 */
export function parseFileName(fileName: string): { artist: string; title: string } {
  const base = fileName.replace(AUDIO_EXT_RE, "").replace(/_/g, " ").trim();
  const m = base.match(/^(.{1,64}?)\s+[-–—]\s+(.{1,120})$/);
  if (m) {
    return { artist: m[1].trim() || "未知艺术家", title: m[2].trim() };
  }
  return { artist: "未知艺术家", title: base };
}

function albumFromPath(path: string): string {
  // 路径中的专辑目录约定：**/albums/<专辑名>/** 或 **/<专辑名>/<文件>
  const parts = path.split("/");
  const albumsIdx = parts.lastIndexOf("albums");
  if (albumsIdx >= 0 && parts[albumsIdx + 1]) { return parts[albumsIdx + 1]; }
  return "单曲";
}

/** 扫描文件清单 → 曲库报告（路径去重 + 扩展名过滤 + 分组统计） */
export function scanLibrary(entries: ScanEntry[]): ScanReport {
  const tracks: ScannedTrack[] = [];
  const duplicates: string[] = [];
  const unsupported: string[] = [];
  const seen = new Set<string>();
  const contentSeen = new Set<string>();
  const byArtist: Record<string, number> = {};
  const byAlbum: Record<string, number> = {};
  let totalBytes = 0;

  for (const e of entries) {
    const fileName = e.path.split("/").pop() ?? e.path;
    const extMatch = fileName.match(AUDIO_EXT_RE);
    if (!extMatch) {
      unsupported.push(e.path);
      continue;
    }
    if (seen.has(e.path)) {
      duplicates.push(e.path);
      continue;
    }
    seen.add(e.path);

    const { artist, title } = parseFileName(fileName);
    // 内容指纹：同名同大小视为重复（跨目录副本）
    const fingerprint = `${artist}::${title}::${e.sizeBytes ?? "?"}`;
    if (e.sizeBytes !== undefined && contentSeen.has(fingerprint)) {
      duplicates.push(e.path);
      continue;
    }
    if (e.sizeBytes !== undefined) { contentSeen.add(fingerprint); }

    const track: ScannedTrack = {
      id: `trk-${tracks.length + 1}-${Math.abs(hash(e.path)).toString(36)}`,
      title,
      artist,
      album: albumFromPath(e.path),
      audioUrl: e.path,
      duration: e.durationSec ?? 0,
      ext: extMatch[1].toLowerCase(),
      sizeBytes: e.sizeBytes,
      // 情绪从标题推断（避免艺术家名如 "Sad Piano" 污染）；流派从全名推断
      emotion: inferEmotion(title),
      genre: inferGenre(fileName),
    };
    tracks.push(track);
    byArtist[artist] = (byArtist[artist] ?? 0) + 1;
    byAlbum[track.album] = (byAlbum[track.album] ?? 0) + 1;
    totalBytes += e.sizeBytes ?? 0;
  }

  return { tracks, duplicates, unsupported, byArtist, byAlbum, totalBytes };
}

/** 扫描结果 → MusicTrack（dmusic-resources 类型）兼容映射 */
export function toMusicTracks(report: ScanReport): import("../lib/dmusic-resources").MusicTrack[] {
  return report.tracks.map((t) => ({
    id: t.id,
    title: t.title,
    artist: t.artist,
    album: t.album,
    duration: t.duration,
    audioUrl: t.audioUrl,
    emotion: t.emotion,
    genre: t.genre,
  }));
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  }
  return h;
}
