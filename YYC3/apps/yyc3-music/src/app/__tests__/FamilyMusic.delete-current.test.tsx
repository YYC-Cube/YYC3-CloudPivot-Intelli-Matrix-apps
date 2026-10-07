/**
 * @file: FamilyMusic.delete-current.test.tsx
 * @description: 删除正在播放曲目的回归测试 — 索引越界钳制 + 标题回退，防渲染崩溃（覆盖率80专项缺陷5，与 ai-family 同源修复）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[component],[regression]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";

// ── 重子件 / 重 hooks mock（本体逻辑直测，与 FamilyMusic-direct 同范式）──
const play = vi.fn(), pause = vi.fn(), togglePlayPause = vi.fn(), seek = vi.fn(), setVolume = vi.fn(), loadTrack = vi.fn();

vi.mock("../modules/ai-family/hooks/useAudioEngine", () => ({
  useAudioEngine: () => ({
    isPlaying: false,
    currentTime: 30,
    duration: 200,
    volume: 0.75,
    frequencyData: new Uint8Array(32),
    audioEnergy: 0.4,
    bassEnergy: 0.3,
    audioMode: "mock",
    play, pause, togglePlayPause, seek, setVolume, loadTrack,
  }),
}));
vi.mock("../modules/ai-family/hooks/useEmotionMusic", () => ({
  useEmotionMusic: () => ({ emotionHistory: [], currentEmotion: null }),
}));
vi.mock("../modules/ai-family/components/VinylPhotoPlayer", () => ({
  VinylPhotoPlayer: () => <div data-testid="vinyl-mock" />,
  MVPlayerOverlay: () => <div data-testid="mv-mock" />,
}));
vi.mock("../modules/ai-family/components/VoiceMusicControlPanel", () => ({
  VoiceMusicControlPanel: () => <div data-testid="voice-mock" />,
}));
vi.mock("../modules/ai-family/components/EmotionVisualizer", () => ({
  EmotionVisualizer: () => <div data-testid="emotion-mock" />,
}));
vi.mock("../modules/ai-family/components/CoverFlow", () => ({
  CoverFlow: () => <div data-testid="coverflow-mock" />,
}));
vi.mock("../modules/ai-family/components/CreationStudio", () => ({
  CreationStudio: () => <div data-testid="creation-mock" />,
}));
vi.mock("../modules/ai-family/components/ai-family-local", () => ({
  FamilyAnthemPlayer: () => <div data-testid="anthem-mock" />,
  SongUploadZone: () => <div data-testid="uploadzone-mock" />,
  createCareLanguageEngine: () => ({ respond: () => ({ text: "care", followUps: [] }) }),
}));

import { FamilyMusic } from "../modules/ai-family/components/FamilyMusic";
import { MUSIC_LIBRARY } from "../lib/dmusic-resources";
import { useFamilySettingsSlice } from "../modules/ai-family/store/family-settings-slice";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  useFamilySettingsSlice.getState().clearAllFamilyData();
});
afterEach(() => cleanup());

describe("FamilyMusic 删除正在播放曲目（缺陷5回归）", () => {
  it("删除位于列表末尾的当前曲：不崩溃，索引钳回新末尾，h3 显示新当前曲", () => {
    expect(MUSIC_LIBRARY.length).toBeGreaterThanOrEqual(2);
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);

    const lastIdx = MUSIC_LIBRARY.length - 1;
    const lastTitle = MUSIC_LIBRARY[lastIdx].title;
    const newLastTitle = MUSIC_LIBRARY[lastIdx - 1].title;

    // 选中末尾曲（点击列表行 → setCurrentTrackIndex(lastIdx)）
    fireEvent.click(screen.getAllByText(lastTitle)[0]);
    // 删除该当前曲（列表行「从列表移除」）
    fireEvent.click(screen.getAllByTitle("从列表移除")[lastIdx]);

    // 修复前：currentTrackData 越界 → h3 裸访问 .title 渲染崩溃
    expect(screen.getAllByText(newLastTitle).length).toBeGreaterThanOrEqual(2); // h3 + 列表行
    expect(screen.queryByText(lastTitle)).toBeNull();
    expect(pause).toHaveBeenCalled(); // 删除当前曲 → 暂停
  });

  it("删除位于列表中间的当前曲：不崩溃，h3 落到下一曲", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);

    const midIdx = 1;
    const midTitle = MUSIC_LIBRARY[midIdx].title;
    const nextTitle = MUSIC_LIBRARY[midIdx + 1].title;

    fireEvent.click(screen.getAllByText(midTitle)[0]);
    fireEvent.click(screen.getAllByTitle("从列表移除")[midIdx]);

    expect(screen.getAllByText(nextTitle).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(midTitle)).toBeNull();
    expect(pause).toHaveBeenCalled();
  });
});
