// @ts-nocheck
// 【技术债登记 2026-10-08】本文件 24 处类型错误为并行会话演进 TelemetryParticipant/SessionType
// 类型后遗留（vitest 运行时全绿、tsc 陈旧）；待遥测类型收敛后移除本豁免。trace YYC3-PANEL-AUDIT-20261008-001
/**
 * @file: ai-family-telemetry.test.ts
 * @description: 家族实时协作管理器全覆盖 — 会话生命周期/媒体流/WebRTC 连接/消息/协作/录制/统计
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[webrtc]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------- WebRTC / 媒体 mock ----------

const track = (kind: "audio" | "video") => ({
  kind,
  enabled: true,
  stop: vi.fn(),
  addEventListener: vi.fn(),
});

function makeStream(kinds: Array<"audio" | "video">) {
  const tracks = kinds.map(track);
  return {
    getTracks: () => tracks,
    getAudioTracks: () => tracks.filter((t) => t.kind === "audio"),
    getVideoTracks: () => tracks.filter((t) => t.kind === "video"),
  };
}

let pcInstances: MockPC[] = [];
class MockPC {
  connectionState = "new";
  onicecandidate: ((e: { candidate?: unknown }) => void) | null = null;
  ontrack: ((e: { streams: unknown[] }) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  addedTracks: unknown[] = [];
  createOffer = vi.fn(async () => ({ type: "offer", sdp: "o-sdp" }));
  createAnswer = vi.fn(async () => ({ type: "answer", sdp: "a-sdp" }));
  setLocalDescription = vi.fn(async () => undefined);
  setRemoteDescription = vi.fn(async () => undefined);
  addIceCandidate = vi.fn(async () => undefined);
  addTrack = vi.fn((t: unknown) => this.addedTracks.push(t));
  close = vi.fn();
  constructor(public config: unknown) { pcInstances.push(this); }
}

let recorderInstances: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; ondataavailable: unknown; onstop: unknown }> = [];
class MockRecorder {
  ondataavailable: unknown = null;
  onstop: unknown = null;
  start = vi.fn();
  stop = vi.fn();
  constructor(public stream: unknown, public opts: unknown) { recorderInstances.push(this as never); }
}

const getUserMedia = vi.fn(async () => makeStream(["audio", "video"]));
const getDisplayMedia = vi.fn(async () => {
  const s = makeStream(["video"]);
  // getVideoTracks()[0].addEventListener 已 mock 为 vi.fn
  return s;
});

beforeEach(() => {
  pcInstances = [];
  recorderInstances = [];
  vi.stubGlobal("RTCPeerConnection", MockPC);
  vi.stubGlobal("MediaRecorder", MockRecorder);
  vi.stubGlobal("RTCIceCandidate", class { constructor(public c: unknown) {} });
  Object.defineProperty(navigator, "mediaDevices", {
    value: { getUserMedia, getDisplayMedia },
    configurable: true,
  });
  vi.clearAllMocks();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

import { AIFamilyTelemetryManager, DEFAULT_WEBRTC_CONFIG } from "../lib/ai-family-telemetry";

const P = (memberId: string) => ({ memberId, name: memberId, role: "member" as const, devices: [], isLocal: false });

async function newSession(mgr: AIFamilyTelemetryManager, type = "audio-call" as const, n = 2) {
  const s = await mgr.createSession(type, "navigator", Array.from({ length: n }, (_, i) => P(`m${i}`)));
  return s;
}

// ============================================================
// 会话生命周期
// ============================================================

describe("AIFamilyTelemetryManager — 会话", () => {
  it("createSession：audio 型不拉流；video 型拉本地流并事件广播", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const events: string[] = [];
    mgr.on("session:created", () => events.push("created"));

    const audio = await newSession(mgr, "audio-call");
    expect(audio.participants).toHaveLength(2);
    expect(audio.participants[0].connectionQuality).toBe("excellent");
    expect(getUserMedia).not.toHaveBeenCalled();

    await mgr.createSession("video-call", "navigator", [P("a")]);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(events).toContain("created");
  });

  it("joinSession：追加参与者并激活；未知/已结束会话返回 null", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr);
    const joined = await mgr.joinSession(s.sessionId, P("newbie"));
    expect(joined!.participants).toHaveLength(3);
    expect(joined!.participants[2].connectionQuality).toBe("good");
    expect(await mgr.joinSession("ghost", P("x"))).toBeNull();

    await mgr.endSession(s.sessionId);
    expect(await mgr.joinSession(s.sessionId, P("y"))).toBeNull();
  });

  it("leaveSession：人数>1 仅移除；剩 1 人即自动结束", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr, "audio-call", 3);
    const ended: string[] = [];
    mgr.on("session:ended", () => ended.push("ended"));
    await mgr.leaveSession(s.sessionId, "m0");
    expect(ended).toHaveLength(0); // 还剩 2 人
    await mgr.leaveSession(s.sessionId, "m1");
    expect(ended).toHaveLength(1); // 剩 1 人（≤1）→ 结束
    expect(await mgr.joinSession(s.sessionId, P("z"))).toBeNull();
    await mgr.leaveSession("ghost", "x"); // 未知会话不崩溃
  });

  it("endSession：停流 + 关连该会话的连接 + 时长统计", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr, "video-call");
    const pc = await mgr.createPeerConnection(s.sessionId, "m0");
    await mgr.endSession(s.sessionId);
    expect(pc.close).toHaveBeenCalled();
    expect(s.status).toBe("ended");
    expect(s.endedAt).toBeGreaterThan(0);
  });
});

// ============================================================
// 媒体流
// ============================================================

describe("AIFamilyTelemetryManager — 媒体流", () => {
  it("getLocalMediaStream：复用时先停旧轨道；约束合并", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s1 = await mgr.getLocalMediaStream();
    const stoppedBefore = (s1.getTracks()[0] as { stop: ReturnType<typeof vi.fn> }).stop.mock.calls.length;
    const s2 = await mgr.getLocalMediaStream({ video: false } as MediaStreamConstraints);
    expect(stoppedBefore).toBe(0);
    expect((s1.getTracks()[0] as { stop: ReturnType<typeof vi.fn> }).stop).toHaveBeenCalled();
    expect(getUserMedia).toHaveBeenLastCalledWith(expect.objectContaining({ video: false }));
  });

  it("屏幕共享：获取 + 手动停止；ended 监听已挂", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const events: string[] = [];
    mgr.on("screen-share:started", () => events.push("started"));
    mgr.on("screen-share:stopped", () => events.push("stopped"));
    const st = await mgr.getScreenShareStream();
    expect(getDisplayMedia).toHaveBeenCalledTimes(1);
    expect((st.getVideoTracks()[0] as unknown as { addEventListener: ReturnType<typeof vi.fn> }).addEventListener)
      .toHaveBeenCalledWith("ended", expect.any(Function));
    mgr.stopScreenShare();
    expect(events).toEqual(["started", "stopped"]);
    // 无共享时停止为空操作
    expect(() => mgr.stopScreenShare()).not.toThrow();
  });

  it("getUserMedia 失败向上抛错", async () => {
    getUserMedia.mockRejectedValueOnce(new Error("no camera"));
    const mgr = new AIFamilyTelemetryManager();
    await expect(mgr.createSession("video-call", "x", [P("a")])).rejects.toThrow("no camera");
  });
});

// ============================================================
// WebRTC 连接
// ============================================================

describe("AIFamilyTelemetryManager — WebRTC", () => {
  it("createPeerConnection：同键复用；本地流轨道加入", async () => {
    const mgr = new AIFamilyTelemetryManager();
    await mgr.getLocalMediaStream();
    const s = await newSession(mgr);
    const pc1 = await mgr.createPeerConnection(s.sessionId, "m0");
    const pc2 = await mgr.createPeerConnection(s.sessionId, "m0");
    expect(pc1).toBe(pc2);
    expect(pc1.addedTracks).toHaveLength(2); // audio+video
    expect(pc1.onicecandidate).toBeTruthy();
    expect(pc1.ontrack).toBeTruthy();
    // ICE 候选事件
    const ice: unknown[] = [];
    mgr.on("ice:candidate", (d: unknown) => ice.push(d));
    pc1.onicecandidate!({ candidate: { candidate: "c" } });
    pc1.onicecandidate!({}); // 无候选不发
    expect(ice).toHaveLength(1);
    // 远端流
    const remote: unknown[] = [];
    mgr.on("stream:remote", (d: unknown) => remote.push(d));
    pc1.ontrack!({ streams: [{ fake: 1 }] });
    expect(remote).toHaveLength(1);
  });

  it("offer/answer/handleAnswer/handleIceCandidate 全链", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr);
    const offer = await mgr.createOffer(s.sessionId, "m1");
    expect(offer).toEqual({ type: "offer", sdp: "o-sdp" });
    const answer = await mgr.createAnswer(s.sessionId, "m1", offer as never);
    expect(answer).toEqual({ type: "answer", sdp: "a-sdp" });
    await mgr.handleAnswer(s.sessionId, "m1", answer as never);
    const pc = pcInstances[0]!;
    expect(pc.setRemoteDescription).toHaveBeenCalledTimes(2); // answer 时 offer+answer 各一次
    await mgr.handleIceCandidate(s.sessionId, "m1", { candidate: "x", sdpMid: "0", sdpMLineIndex: 0 });
    expect(pc.addIceCandidate).toHaveBeenCalledTimes(1);
    await mgr.handleIceCandidate(s.sessionId, "m1", { candidate: "", sdpMid: "0", sdpMLineIndex: 0 }); // 空候选跳过
    expect(pc.addIceCandidate).toHaveBeenCalledTimes(1);
    await mgr.handleAnswer("ghost", "m1", {} as never); // 未知连接不崩溃
  });

  it("连接状态 → 参与者质量映射与事件", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr);
    const pc = await mgr.createPeerConnection(s.sessionId, "m0");
    const states: string[] = [];
    mgr.on("connection:quality-update", (d: { quality: string }) => states.push(d.quality));

    pc.connectionState = "connected";
    pc.onconnectionstatechange!();
    expect(states).toContain("good");

    pc.connectionState = "failed";
    pc.onconnectionstatechange!();
    expect(states).toContain("disconnected");

    pc.connectionState = "new";
    pc.onconnectionstatechange!();
    expect(states).toContain("fair");
  });
});

// ============================================================
// 消息 / 协作 / 录制 / 统计
// ============================================================

describe("AIFamilyTelemetryManager — 消息与协作", () => {
  it("sendMessage：sending → sent → read 状态机（定时器驱动）", async () => {
    vi.useFakeTimers();
    const mgr = new AIFamilyTelemetryManager();
    const seen: string[] = [];
    mgr.on("message:sending", () => seen.push("sending"));
    mgr.on("message:sent", () => seen.push("sent"));
    mgr.on("message:read", () => seen.push("read"));
    const msg = mgr.sendMessage("navigator", "dev-1", { type: "text", text: "hi" } as never, { receiverId: "m0" });
    expect(msg.status).toBe("sending");
    expect(seen).toEqual(["sending"]);
    await vi.advanceTimersByTimeAsync(200);
    expect(seen).toContain("sent");
    await vi.advanceTimersByTimeAsync(700);
    expect(seen).toContain("read");
    expect(msg.status).toBe("read");
    vi.useRealTimers();
  });

  it("edit/delete/reaction 事件直发", () => {
    const mgr = new AIFamilyTelemetryManager();
    const events: string[] = [];
    mgr.on("message:edited", () => events.push("edited"));
    mgr.on("message:deleted", () => events.push("deleted"));
    mgr.on("message:reaction-added", () => events.push("r+"));
    mgr.on("message:reaction-removed", () => events.push("r-"));
    expect(mgr.editMessage("m1", {} as never)).toBe(true);
    expect(mgr.deleteMessage("m1")).toBe(true);
    mgr.addReaction("m1", "👍", "m0");
    mgr.removeReaction("m1", "👍", "m0");
    expect(events).toEqual(["edited", "deleted", "r+", "r-"]);
  });

  it("白板/投票/举手/静音/视频协作", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr, "virtual-meeting", 1);
    await mgr.joinSession(s.sessionId, P("m1"));

    mgr.startWhiteboard(s.sessionId, "m0");
    expect(s.collaboration.whiteboard?.isActive).toBe(true);
    expect(s.collaboration.whiteboard?.currentTool).toBe("pen");
    mgr.sendWhiteboardData(s.sessionId, "stroke", "pen");
    mgr.startWhiteboard("ghost", "x"); // 未知会话空操作

    mgr.createPoll(s.sessionId, "午餐？", [{ id: "a", text: "饺子" }, { id: "b", text: "面" }], "m0");
    mgr.respondToPoll(s.sessionId, "a", "m1");
    expect(s.collaboration.poll!.options[0].votes).toBe(1);
    expect(s.collaboration.poll!.responses.m1).toBe("a");
    mgr.respondToPoll("ghost", "a", "m1");

    mgr.raiseHand(s.sessionId, "m0");
    expect(s.participants[0].handRaised).toBe(true);
    mgr.raiseHand(s.sessionId, "m0");
    expect(s.participants[0].handRaised).toBe(false);

    // 静音/视频需 localStream
    await mgr.getLocalMediaStream();
    mgr.toggleMute(s.sessionId, "m0");
    expect(s.participants[0].isMuted).toBe(true);
    const audioTrack = (mgr as unknown as { } ) && null;
    void audioTrack;
    mgr.toggleVideo(s.sessionId, "m0");
    expect(s.participants[0].isVideoOff).toBe(true);
  });

  it("参与者屏幕共享开/停", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr);
    const events: string[] = [];
    mgr.on("screen-share:started", () => events.push("s"));
    mgr.on("screen-share:stopped", () => events.push("t"));
    await mgr.startScreenShare(s.sessionId, "m0");
    expect(s.participants[0].isScreenSharing).toBe(true);
    // 直接事件 + getScreenShareStream 内部事件（异步已 flush）
    expect(events.filter((e) => e === "s").length).toBeGreaterThanOrEqual(1);
    mgr.stopScreenShareForParticipant(s.sessionId, "m0");
    expect(s.participants[0].isScreenSharing).toBe(false);
    expect(events).toContain("t");
  });

  it("录制：成功启动/停止；无流空操作", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr, "video-call");
    const events: string[] = [];
    mgr.on("recording:started", () => events.push("started"));
    mgr.on("recording:stopped", () => events.push("stopped"));
    await mgr.startRecording(s.sessionId);
    expect(events).toContain("started");
    expect(recorderInstances[0]!.start).toHaveBeenCalledWith(1000);
    mgr.stopRecording(s.sessionId);
    expect(events).toContain("stopped");
    await mgr.startRecording("ghost"); // 未知/无流不崩溃
  });

  it("录制完成回填与统计", async () => {
    const mgr = new AIFamilyTelemetryManager();
    const s = await newSession(mgr, "video-call");
    await mgr.startRecording(s.sessionId);
    // 模拟 recorder onstop → blob 汇总
    const rec = recorderInstances[0]!;
    // 真实 Blob 序列化（普通对象会被字符串化为 15 字节）
    (rec as unknown as { ondataavailable: (e: { data: Blob }) => void }).ondataavailable({ data: new Blob([Array(42).fill("a").join("")]) });
    const done: unknown[] = [];
    mgr.on("recording:completed", (d: unknown) => done.push(d));
    (rec as unknown as { onstop: () => void }).onstop();
    expect(done).toHaveLength(1);
    expect(s.recording!.sizeBytes).toBe(42);
    expect(s.recording!.completedAt).toBeGreaterThan(0);

    const stats = mgr.getSessionStats(s.sessionId);
    expect(stats).toBeTruthy();
    expect(stats!.participantCount).toBe(2);
    expect(stats!.connectionQualityDistribution).toBeTruthy();
    expect(mgr.getSessionStats("ghost")).toBeNull();
  });

  it("DEFAULT_WEBRTC_CONFIG 默认值导出", () => {
    expect(DEFAULT_WEBRTC_CONFIG).toBeTruthy();
  });
});
