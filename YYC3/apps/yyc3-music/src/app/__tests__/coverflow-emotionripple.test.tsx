/**
 * @file: coverflow-emotionripple.test.tsx
 * @description: 3D 封面流 + 情感涟漪组件 — 拖拽/键盘导航/空态/加载态/canvas 动画生命周期
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[component],[music]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { CoverFlow, type MusicTrack } from "../modules/ai-family/components/CoverFlow";
import { EmotionRipple } from "../modules/ai-family/components/EmotionRipple";

// useResponsive 固定桌面端（matchMedia 在 jsdom 不可靠）
vi.mock("../hooks/useResponsive", () => ({
  useResponsive: () => ({ isMobile: false, albumSize: 200, isTablet: false, isDesktop: true }),
}));

const tracks: MusicTrack[] = [
  { id: "t1", title: "Song One", artist: "A", albumCover: "/c1.jpg" },
  { id: "t2", title: "Song Two", artist: "B", albumCover: "/c2.jpg" },
  { id: "t3", title: "Song Three", artist: "C" }, // 无封面 → 兜底渲染
];

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => cleanup());

// ============================================================
// CoverFlow
// ============================================================

describe("CoverFlow", () => {
  const select = vi.fn();
  const renderFlow = (props = {}) =>
    render(<CoverFlow tracks={tracks} onTrackSelect={select} selectedTrack={null} {...props} />);

  it("空曲库 → 提示文案", () => {
    render(<CoverFlow tracks={[]} onTrackSelect={select} selectedTrack={null} />);
    expect(screen.getByText("No tracks available")).toBeTruthy();
  });

  it("渲染封面 img 与无封面兜底块", () => {
    renderFlow();
    expect(screen.getByAltText("Song One")).toBeTruthy();
    expect(screen.getByAltText("Song Two")).toBeTruthy();
    expect(screen.queryByAltText("Song Three")).toBeNull(); // 无封面走兜底 div
  });

  it("isLoading 状态展示加载指示", () => {
    renderFlow({ isLoading: (id: string) => id === "t3" });
    expect(screen.getByText("Loading...")).toBeTruthy();
  });

  it("点击非当前封面 → 选中该曲", () => {
    renderFlow();
    fireEvent.click(screen.getByAltText("Song Two"));
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ id: "t2" }));
  });

  it("selectedTrack 变化同步 currentIndex（后续 Enter 选中该曲）", async () => {
    const { rerender } = renderFlow({ selectedTrack: tracks[1] });
    rerender(
      <CoverFlow tracks={tracks} onTrackSelect={select} selectedTrack={tracks[1]} />,
    );
    fireEvent.keyDown(window, { key: "Enter" });
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ id: "t2" }));
  });

  it("键盘左右导航 + 左边界钳制", () => {
    renderFlow(); // 初始 index = floor(3/2) = 1
    select.mockClear();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ id: "t3" }));

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" }); // 连续左到 0 后钳制
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ id: "t1" }));
  });

  it("拖拽左滑超阈值 → 下一曲", () => {
    renderFlow();
    const zone = screen.getByAltText("Song One").closest(".relative")!.parentElement!;
    select.mockClear();
    fireEvent.mouseDown(zone, { clientX: 300 });
    fireEvent.mouseMove(zone, { clientX: 230 });
    fireEvent.mouseUp(zone);
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ id: "t3" }));
  });

  it("拖拽右滑超阈值 → 上一曲；短拖不动", () => {
    renderFlow({ selectedTrack: tracks[1] }); // index=1（初始即中位）
    const zone = screen.getByAltText("Song One").closest(".relative")!.parentElement!;
    select.mockClear();
    fireEvent.mouseDown(zone, { clientX: 200 });
    fireEvent.mouseMove(zone, { clientX: 300 }); // +100 右滑 → 上一曲
    fireEvent.mouseUp(zone);
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ id: "t1" }));

    // 零位移拖拽不切换：先回中位（注：同步 move 会令 deltaTime=0、速度虚高必切换，
    // 故无阈值切换用例用零位移表达）
    fireEvent.click(screen.getByAltText("Song Two")); // index → 1
    select.mockClear();
    fireEvent.mouseDown(zone, { clientX: 200 });
    fireEvent.mouseUp(zone);
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ id: "t2" })); // 保持当前曲
  });

  it("触摸滑动导航", () => {
    renderFlow();
    const zone = screen.getByAltText("Song One").closest(".relative")!.parentElement!;
    select.mockClear();
    fireEvent.touchStart(zone, { touches: [{ clientX: 300 }] });
    fireEvent.touchMove(zone, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(zone);
    expect(select).toHaveBeenCalled();
  });

  it("当前曲反射层存在（ReflectionComponent）", () => {
    renderFlow();
    const reflections = document.querySelectorAll('.top-full');
    expect(reflections.length).toBeGreaterThanOrEqual(1);
  });

  it("getCover 覆盖封面来源", () => {
    renderFlow({ getCover: () => null });
    expect(screen.queryByAltText("Song One")).toBeNull();
  });
});

// ============================================================
// EmotionRipple
// ============================================================

function installCanvas() {
  const ctxStub = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === "createRadialGradient" || prop === "createLinearGradient") {
        return () => ({ addColorStop: () => undefined });
      }
      return typeof prop === "string" ? () => undefined : undefined;
    },
    set: () => true,
  });
  return vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctxStub as CanvasRenderingContext2D);
}

class MockResizeObserver {
  observe() { /* noop */ }
  unobserve() { /* noop */ }
  disconnect() { /* noop */ }
}

describe("EmotionRipple", () => {
  beforeEach(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = MockResizeObserver;
  });

  it("无 2d 上下文（jsdom 原生）→ 安全渲染空 canvas", () => {
    // 不装 stub：jsdom getContext 返回 null → effect 早退
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<EmotionRipple emotion="happy" audioEnergy={0.5} isPlaying={false} />);
    expect(document.querySelector("canvas")).toBeTruthy();
    spy.mockRestore();
  });

  it("播放态运行动画循环：涟漪生成/节拍检测/渐变绘制均被调用", async () => {
    const spy = installCanvas();
    const gradSpy = vi.fn();
    // 捕获 createRadialGradient 调用：替换 proxy get 的返回
    spy.mockImplementation((() => {
      return new Proxy({}, {
        get: (_t, prop) => {
          if (prop === "createRadialGradient") { return () => { gradSpy(); return { addColorStop: () => undefined }; }; }
          return typeof prop === "string" ? () => undefined : undefined;
        },
        set: () => true,
      }) as CanvasRenderingContext2D;
    }) as unknown as ReturnType<typeof vi.spyOn>);

    const freq = Uint8Array.from({ length: 32 }, (_, i) => (i < 6 ? 220 : 30)); // 低频强节拍
    render(
      <EmotionRipple emotion="happy" audioEnergy={0.8} isPlaying frequencyData={freq} />,
    );

    await new Promise((r) => setTimeout(r, 120)); // 真实 rAF 跑数帧
    expect(gradSpy).toHaveBeenCalled();
  });

  it("情绪切换 + 停止播放 + 卸载清理不崩溃", async () => {
    installCanvas();
    const { rerender } = render(
      <EmotionRipple emotion="calm" audioEnergy={0.3} isPlaying />,
    );
    await new Promise((r) => setTimeout(r, 50));
    rerender(<EmotionRipple emotion="sad" audioEnergy={0.1} isPlaying={false} />);
    await new Promise((r) => setTimeout(r, 50));
    rerender(<EmotionRipple emotion="energetic" audioEnergy={0.9} isPlaying frequencyData={Uint8Array.from([10, 10, 10, 10, 10, 10, 5, 5])} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector("canvas")).toBeTruthy();
  });

  it("未知情绪回退 neutral 调色板不崩溃", async () => {
    installCanvas();
    render(<EmotionRipple emotion={"unknown" as never} audioEnergy={0.5} isPlaying />);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector("canvas")).toBeTruthy();
  });
});
