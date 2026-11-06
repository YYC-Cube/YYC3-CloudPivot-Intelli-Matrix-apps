/**
 * @file: FamilyMusic-direct.test.tsx
 * @description: 音乐空间主页直测 — Tab/搜索/视图切换/播放控制/事件总线命令/智能歌单/更多菜单
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[component],[music]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";

// ── 重子件 / 重 hooks mock（本体逻辑直测）──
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
  VoiceMusicControlPanel: (props: { onCommand: (c: { command: string }) => void }) => (
    <button data-testid="voice-mock" onClick={() => props.onCommand({ command: "pause" } as never)}>voice</button>
  ),
}));
vi.mock("../modules/ai-family/components/EmotionVisualizer", () => ({
  EmotionVisualizer: () => <div data-testid="emotion-mock" />,
}));
vi.mock("../modules/ai-family/components/CoverFlow", () => ({
  CoverFlow: (props: { tracks: Array<{ title: string }> }) => (
    <div data-testid="coverflow-mock">{props.tracks.map((t) => t.title).join(",")}</div>
  ),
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
import musicEventBus from "../lib/MusicEventBus";
import { MUSIC_LIBRARY } from "../lib/dmusic-resources";
import { useFamilySettingsSlice } from "../modules/ai-family/store/family-settings-slice";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  useFamilySettingsSlice.getState().clearAllFamilyData();
});
afterEach(() => cleanup());

const openMoreMenu = () => fireEvent.click(screen.getByTitle("更多功能"));

describe("FamilyMusic 直测", () => {
  it("默认渲染：标题 + 当前曲 + 唱机 mock + 列表曲名", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    expect(screen.getByText("音乐空间")).toBeTruthy();
    // 当前曲 h3 与列表行均含曲名 → 多元素断言
    expect(screen.getAllByText(MUSIC_LIBRARY[0].title).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("vinyl-mock")).toBeTruthy();
    expect(screen.getByPlaceholderText("搜索歌曲、歌手...")).toBeTruthy();
    expect(screen.getByTitle("切换到3D封面流")).toBeTruthy();
  });

  it("Tab 切换资讯与回切", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    fireEvent.click(screen.getByText("资讯"));
    expect(screen.getByText("行业资讯")).toBeTruthy();
    expect(screen.getByText(/OpenAI 发布 GPT-5/)).toBeTruthy();
    fireEvent.click(screen.getByText("音乐"));
    expect(screen.getByText("音乐空间")).toBeTruthy();
  });

  it("搜索过滤列表并清除", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    const input = screen.getByPlaceholderText("搜索歌曲、歌手...");
    const t1 = MUSIC_LIBRARY[1].title;
    const before = screen.getAllByText(t1).length;
    fireEvent.change(input, { target: { value: t1.slice(0, 2) } });
    expect(screen.getAllByText(t1).length).toBeGreaterThanOrEqual(1);
    // 过滤只作用于列表行，不作用于「当前曲」h3 → 用非当前曲验证过滤
    fireEvent.change(input, { target: { value: "绝无此曲XYZ" } });
    expect(screen.queryByText(t1)).toBeNull();
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.getAllByText(t1).length).toBeGreaterThanOrEqual(before);
  });

  it("视图切换：列表 ↔ 3D 封面流", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    fireEvent.click(screen.getByTitle("切换到3D封面流"));
    expect(screen.getByTestId("coverflow-mock")).toBeTruthy();
    expect(screen.getByTitle("切换到列表视图")).toBeTruthy();
    fireEvent.click(screen.getByTitle("切换到列表视图"));
    expect(screen.queryByTestId("coverflow-mock")).toBeNull();
  });

  it("播放控制：快进/快退换曲装载并播放，中键 toggle", async () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    expect(screen.getAllByText(MUSIC_LIBRARY[0].title).length).toBeGreaterThanOrEqual(1);
    // SkipForward/SkipBack 为图标 → 通过事件总线驱动 next/previous（换曲在 setState updater 内，需 act 等待 flush）
    await act(async () => { musicEventBus.emitCommand("next", "ui"); });
    expect(loadTrack).toHaveBeenCalledWith(expect.objectContaining({ id: MUSIC_LIBRARY[1].id }));
    expect(play).toHaveBeenCalled();
    await act(async () => { musicEventBus.emitCommand("previous", "ui"); });
    expect(loadTrack).toHaveBeenLastCalledWith(expect.objectContaining({ id: MUSIC_LIBRARY[0].id }));
    act(() => { musicEventBus.emitCommand("toggle", "ui"); });
    expect(togglePlayPause).toHaveBeenCalled();
  });

  it("事件总线命令：pause/volume_up/mute/unmute/like/shuffle 全分支", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    musicEventBus.emitCommand("pause", "ui");
    expect(pause).toHaveBeenCalled();
    musicEventBus.emitCommand("volume_up", "ui");
    expect(setVolume).toHaveBeenCalledWith(0.85);
    musicEventBus.emitCommand("volume_down", "ui");
    const volCalls = setVolume.mock.calls.map((c) => c[0] as number);
    expect(volCalls.some((v) => Math.abs(v - 0.65) < 0.001)).toBe(true); // 浮点近似
    musicEventBus.emitCommand("mute", "ui");
    expect(setVolume).toHaveBeenCalledWith(0);
    musicEventBus.emitCommand("unmute", "ui");
    expect(setVolume).toHaveBeenCalledWith(0.75);
    expect(() => {
      musicEventBus.emitCommand("like", "ui");
      musicEventBus.emitCommand("shuffle", "ui");
      musicEventBus.emitCommand("repeat" as never, "ui");
    }).not.toThrow();
  });

  it("更多菜单：智能生成歌单面板出现", async () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    openMoreMenu();
    fireEvent.click(screen.getByText("智能生成"));
    await waitFor(() => {
      expect(screen.getByText(/时刻$/)).toBeTruthy(); // 「xx时刻」歌单名
    });
    expect(screen.getByText(/首 · \d+分钟/)).toBeTruthy();
  });

  it("更多菜单：AI 创作打开 CreationStudio；恢复默认列表不崩溃", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    openMoreMenu();
    fireEvent.click(screen.getByText("AI 创作"));
    expect(screen.getByTestId("creation-mock")).toBeTruthy();
    openMoreMenu();
    expect(() => fireEvent.click(screen.getByText("恢复默认列表"))).not.toThrow();
  });

  it("添加歌曲面板：默认全库在列 → 空态文案", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    fireEvent.click(screen.getByTitle("添加歌曲"));
    expect(screen.getByText("音乐库")).toBeTruthy();
    expect(screen.getByText("所有歌曲已在播放列表中")).toBeTruthy();
  });

  it("情感/语音面板开合", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    fireEvent.click(screen.getByTitle("情感感知"));
    expect(screen.getByTestId("emotion-mock")).toBeTruthy();
    fireEvent.click(screen.getByTitle("语音控制"));
    expect(screen.getByTestId("voice-mock")).toBeTruthy();
    // 语音 mock 回调触发命令反馈
    fireEvent.click(screen.getByTestId("voice-mock"));
    expect(screen.getByText(/已执行: pause/)).toBeTruthy();
  });

  it("进度条与音量条渲染刻度", () => {
    render(<MemoryRouter><FamilyMusic /></MemoryRouter>);
    // 刻度文本可能同时出现在列表行时长 → 多元素断言
    expect(screen.getAllByText("0:30").length).toBeGreaterThanOrEqual(1);  // formatProgress(currentTime)
    expect(screen.getAllByText("3:20").length).toBeGreaterThanOrEqual(1);  // formatDuration(duration=200)
  });
});
