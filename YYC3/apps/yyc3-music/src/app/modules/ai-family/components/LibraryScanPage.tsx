/**
 * @file: LibraryScanPage.tsx
 * @description: YYC³ Music · 曲库扫描页 —— 内置曲库清单 → scanLibrary 报告卡（曲目/艺术家/专辑/重复/大小 + Top 艺术家 + 曲目表）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [music], [library], [scanner], [component]
 * @trace_id: YYC3-music-library-scan-page-20261007-001
 *
 * @brief: 数据源为内置曲库清单 MUSIC_LIBRARY（本地优先，不出本机）：映射为 ScanEntry[] 后交给
 *         scanLibrary 归一扫描，展示扫描报告卡、艺术家 Top 榜、曲目明细表，并给出
 *         toMusicTracks 兼容映射计数（为 Subsonic 兼容层提供曲目基数）。
 */

import { useCallback, useState } from "react";
import { Database, FileSearch, LibraryBig, ScanSearch } from "lucide-react";
import { GlassCard } from "../../shared/GlassCard";
import { MUSIC_LIBRARY } from "../../../lib/dmusic-resources";
import { scanLibrary, toMusicTracks, type ScanEntry, type ScanReport } from "../../../lib/library-scanner";

// ============================================================
//  展示辅助
// ============================================================

/** 情绪枚举 → 中文展示文案 */
const EMOTION_LABELS: Record<ScanReport["tracks"][number]["emotion"], string> = {
  happy: "快乐",
  sad: "悲伤",
  energetic: "燃",
  calm: "平静",
  love: "恋爱",
  neutral: "中性",
};

/** 字节数 → 人类可读大小（B/KB/MB/GB） */
function formatBytes(bytes: number): string {
  if (bytes <= 0) { return "0 B"; }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exp;
  return `${exp === 0 ? value : value.toFixed(1)} ${units[exp]}`;
}

/** 内置曲库清单 → 扫描入口清单（路径 + 时长，本地数据不出本机） */
function toScanEntries(): ScanEntry[] {
  return MUSIC_LIBRARY.map((t) => ({ path: t.audioUrl, durationSec: t.duration }));
}

// ============================================================
//  组件
// ============================================================

export function LibraryScanPage() {
  const [report, setReport] = useState<ScanReport | null>(null);
  const [scanning, setScanning] = useState(false);

  /** 扫描曲库：内置清单 → ScanEntry[] → scanLibrary 归一报告 */
  const handleScan = useCallback(() => {
    setScanning(true);
    try {
      setReport(scanLibrary(toScanEntries()));
    } finally {
      setScanning(false);
    }
  }, []);

  // 艺术家 Top 榜（按曲目数量降序，取前 8）
  const topArtists = report
    ? Object.entries(report.byArtist)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
    : [];

  // 曲目明细（前 20 条）
  const tableTracks = report ? report.tracks.slice(0, 20) : [];

  return (
    <div className="space-y-4" data-testid="library-scan-page">
      {/* ── 标题行 ── */}
      <GlassCard className="p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[rgba(0,212,255,0.12)] flex items-center justify-center">
              <LibraryBig className="w-5 h-5 text-[#00d4ff]" />
            </div>
            <div>
              <h3 className="text-[#e0f0ff] font-semibold text-lg">曲库扫描</h3>
              <p className="text-[rgba(0,212,255,0.5)] text-sm">内置清单归一扫描 · 去重 / 分组 / 统计</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* 数据源徽标：本地优先，不出本机 */}
            <span
              data-testid="scan-source-badge"
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-[rgba(0,255,136,0.08)] text-[#00ff88] border border-[rgba(0,255,136,0.25)]"
            >
              数据源：内置曲库清单（本地优先，不出本机）
            </span>
            <button
              data-testid="scan-library-btn"
              onClick={handleScan}
              disabled={scanning}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.18)] transition-all disabled:opacity-50"
              style={{ fontSize: "0.8rem" }}
            >
              <ScanSearch className={`w-4 h-4 ${scanning ? "animate-pulse" : ""}`} />
              扫描曲库
            </button>
          </div>
        </div>
      </GlassCard>

      {!report ? (
        <GlassCard className="p-4">
          <div className="text-center py-12">
            <FileSearch className="w-12 h-12 text-[rgba(0,212,255,0.3)] mx-auto mb-3" />
            <p className="text-[rgba(0,212,255,0.5)]">尚未扫描 · 点击「扫描曲库」生成曲库报告</p>
          </div>
        </GlassCard>
      ) : (
        <>
          {/* ── 扫描报告卡 ── */}
          <GlassCard className="p-5" data-testid="scan-report">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-4 h-4 text-[rgba(0,212,255,0.6)]" />
              <h4 className="text-[#e0f0ff] font-semibold">扫描报告</h4>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">总曲目</div>
                <div className="text-[#e0f0ff] font-semibold text-xl" data-testid="scan-stat-tracks">{report.tracks.length}</div>
              </div>
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">艺术家数</div>
                <div className="text-[#e0f0ff] font-semibold text-xl" data-testid="scan-stat-artists">{Object.keys(report.byArtist).length}</div>
              </div>
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">专辑数</div>
                <div className="text-[#e0f0ff] font-semibold text-xl" data-testid="scan-stat-albums">{Object.keys(report.byAlbum).length}</div>
              </div>
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">重复数</div>
                <div className="text-[#ffcc00] font-semibold text-xl" data-testid="scan-stat-duplicates">{report.duplicates.length}</div>
              </div>
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">不支持数</div>
                <div className="text-[#ff3366] font-semibold text-xl" data-testid="scan-stat-unsupported">{report.unsupported.length}</div>
              </div>
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-3 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-xs mb-1">总大小</div>
                <div className="text-[#00ff88] font-semibold text-xl" data-testid="scan-stat-bytes">{formatBytes(report.totalBytes)}</div>
              </div>
            </div>
            {/* 兼容映射计数：scanLibrary 结果 → MusicTrack 的可映射基数 */}
            <div
              data-testid="scan-compatible-count"
              className="mt-4 px-3 py-2 rounded-lg bg-[rgba(0,212,255,0.06)] border border-[rgba(0,212,255,0.15)] text-[rgba(0,212,255,0.8)]"
              style={{ fontSize: "0.75rem" }}
            >
              Subsonic 兼容映射：{toMusicTracks(report).length} 条曲目可映射为 MusicTrack
            </div>
          </GlassCard>

          {/* ── 艺术家 Top 榜（按数量降序前 8）── */}
          <GlassCard className="p-5">
            <h4 className="text-[#e0f0ff] font-semibold mb-4">艺术家 Top {topArtists.length}</h4>
            <div className="space-y-2">
              {topArtists.map(([artist, count], idx) => (
                <div key={artist} className="flex items-center gap-3">
                  <span
                    className="w-6 text-center rounded-md bg-[rgba(0,212,255,0.1)] text-[#00d4ff] font-mono"
                    style={{ fontSize: "0.7rem", padding: "2px 0" }}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-[rgba(0,0,0,0.3)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[rgba(0,212,255,0.5)]"
                      style={{ width: `${(count / topArtists[0][1]) * 100}%` }}
                    />
                  </div>
                  <span className="text-[#e0f0ff] whitespace-nowrap" style={{ fontSize: "0.75rem" }}>{artist}</span>
                  <span className="text-[rgba(0,212,255,0.6)] font-mono whitespace-nowrap" style={{ fontSize: "0.7rem" }}>
                    {count} 首
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* ── 曲目明细表（前 20 条）── */}
          <GlassCard className="p-4">
            <h4 className="text-[#e0f0ff] font-semibold mb-3 px-2">曲目明细（前 {tableTracks.length} 条）</h4>
            <div className="overflow-x-auto">
              <table data-testid="scan-track-table" className="w-full text-left">
                <thead>
                  <tr className="text-[rgba(0,212,255,0.5)] border-b border-[rgba(0,180,255,0.1)]" style={{ fontSize: "0.7rem" }}>
                    <th className="py-2 px-3 font-medium">#</th>
                    <th className="py-2 px-3 font-medium">标题</th>
                    <th className="py-2 px-3 font-medium">艺术家</th>
                    <th className="py-2 px-3 font-medium">专辑</th>
                    <th className="py-2 px-3 font-medium">情绪</th>
                    <th className="py-2 px-3 font-medium">流派</th>
                  </tr>
                </thead>
                <tbody>
                  {tableTracks.map((t, idx) => (
                    <tr
                      key={t.id}
                      data-testid="scan-track-row"
                      className="border-b border-[rgba(0,180,255,0.05)] hover:bg-[rgba(0,212,255,0.04)] transition-colors"
                    >
                      <td className="py-2 px-3 text-[rgba(0,212,255,0.4)] font-mono" style={{ fontSize: "0.7rem" }}>{idx + 1}</td>
                      <td className="py-2 px-3 text-[#e0f0ff]" style={{ fontSize: "0.78rem" }}>{t.title}</td>
                      <td className="py-2 px-3 text-[rgba(0,212,255,0.7)]" style={{ fontSize: "0.75rem" }}>{t.artist}</td>
                      <td className="py-2 px-3 text-[rgba(0,212,255,0.5)]" style={{ fontSize: "0.72rem" }}>{t.album}</td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-[rgba(0,212,255,0.08)] text-[rgba(0,212,255,0.8)] border border-[rgba(0,212,255,0.2)]" style={{ fontSize: "0.68rem" }}>
                          {EMOTION_LABELS[t.emotion]}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-[rgba(224,240,255,0.6)]" style={{ fontSize: "0.72rem" }}>{t.genre}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
