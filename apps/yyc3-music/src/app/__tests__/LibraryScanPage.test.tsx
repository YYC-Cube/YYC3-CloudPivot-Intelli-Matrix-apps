/**
 * @file: LibraryScanPage.test.tsx
 * @description: 曲库扫描页组件测试 —— 扫描报告数字与内置清单一致/Top 艺术家/曲目表/兼容映射计数
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [library], [music], [component]
 * @trace_id: YYC3-music-library-scan-page-20261007-002
 */

// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { LibraryScanPage } from "../modules/ai-family/components/LibraryScanPage";
import { MUSIC_LIBRARY } from "../lib/dmusic-resources";
import { scanLibrary, toMusicTracks, type ScanEntry } from "../lib/library-scanner";

// 与页面同源的期望基线：内置清单 → ScanEntry[] → scanLibrary
const EXPECTED = scanLibrary(
  MUSIC_LIBRARY.map((t) => ({ path: t.audioUrl, durationSec: t.duration }) as ScanEntry),
);

describe("LibraryScanPage · 曲库扫描页", () => {
  afterEach(() => {
    cleanup();
  });

  it("渲染页面与数据源徽标（本地优先，不出本机），初始无报告", () => {
    render(<LibraryScanPage />);
    expect(screen.getByTestId("library-scan-page")).toBeInTheDocument();
    expect(screen.getByTestId("scan-source-badge")).toHaveTextContent("数据源：内置曲库清单（本地优先，不出本机）");
    expect(screen.queryByTestId("scan-report")).not.toBeInTheDocument();
  });

  it("点击扫描曲库：报告卡出现且数字与清单基线一致", async () => {
    render(<LibraryScanPage />);
    fireEvent.click(screen.getByTestId("scan-library-btn"));

    const report = await screen.findByTestId("scan-report");
    expect(report).toBeInTheDocument();

    // 总曲目 / 艺术家数 / 专辑数
    expect(screen.getByTestId("scan-stat-tracks")).toHaveTextContent(String(EXPECTED.tracks.length));
    expect(screen.getByTestId("scan-stat-artists")).toHaveTextContent(String(Object.keys(EXPECTED.byArtist).length));
    expect(screen.getByTestId("scan-stat-albums")).toHaveTextContent(String(Object.keys(EXPECTED.byAlbum).length));

    // 重复数与清单扫描结果一致
    expect(screen.getByTestId("scan-stat-duplicates")).toHaveTextContent(String(EXPECTED.duplicates.length));
    // 不支持数与总大小（清单无体积字段 → totalBytes=0 → "0 B"）
    expect(screen.getByTestId("scan-stat-unsupported")).toHaveTextContent(String(EXPECTED.unsupported.length));
    expect(screen.getByTestId("scan-stat-bytes")).toHaveTextContent(EXPECTED.totalBytes <= 0 ? "0 B" : String(EXPECTED.totalBytes));
  });

  it("曲目表渲染前 20 条（标题/艺术家/专辑/情绪/流派），行数受限于 20", async () => {
    render(<LibraryScanPage />);
    fireEvent.click(screen.getByTestId("scan-library-btn"));

    await screen.findByTestId("scan-track-table");
    const rows = screen.getAllByTestId("scan-track-row");
    expect(rows).toHaveLength(Math.min(20, EXPECTED.tracks.length));

    // 首行内容与基线第一条扫描曲目一致
    const first = within(rows[0]);
    expect(first.getByText(EXPECTED.tracks[0].title)).toBeInTheDocument();
    expect(first.getByText(EXPECTED.tracks[0].artist)).toBeInTheDocument();
    expect(first.getByText(EXPECTED.tracks[0].album)).toBeInTheDocument();
  });

  it("兼容映射计数可见且等于 toMusicTracks(report).length", async () => {
    render(<LibraryScanPage />);
    fireEvent.click(screen.getByTestId("scan-library-btn"));

    const compat = await screen.findByTestId("scan-compatible-count");
    expect(compat).toHaveTextContent(String(toMusicTracks(EXPECTED).length));
  });
});
