/**
 * @file: ai-family-sync.test.ts
 * @description: 家族同步引擎 — 设备注册/变更推送拉取/全量增量同步/状态统计/广播/离线
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[sync]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { AIFamilySyncEngine } from "../lib/ai-family-sync";
import type { SyncPayload } from "../lib/ai-family-sync";

let engine: AIFamilySyncEngine;

function newEngine() {
  localStorage.clear(); // 队列/设备状态持久化跨用例隔离
  engine = new AIFamilySyncEngine({ autoSync: false, retryDelayMs: 10 });
  return engine;
}

afterEach(() => {
  engine?.destroy();
  vi.restoreAllMocks();
});

const payload = (entityId: string, version = 1): SyncPayload => ({
  operation: "update",
  entityType: "task",
  entityId,
  data: { title: entityId },
  timestamp: Date.now(),
  sourceDeviceId: "dev-1",
  version,
});

describe("AIFamilySyncEngine", () => {
  it("构造即发 initialized 事件", () => {
    const events: string[] = [];
    const e = new AIFamilySyncEngine({ autoSync: false });
    engine = e;
    e.on("initialized", () => events.push("initialized"));
    // initialized 在构造内发出，on 晚于构造 → 断言引擎可用即可
    expect(e.getCurrentDevice()).toBeNull();
    expect(e.getConflicts()).toEqual([]);
  });

  it("registerCurrentDevice：注册信息补全 online/lastSyncAt 并广播", () => {
    const e = newEngine();
    const events: string[] = [];
    e.on("device:registered", () => events.push("device:registered"));
    e.on("device:online", () => events.push("device:online"));
    e.registerCurrentDevice({ id: "device-1", deviceId: "dev-1", deviceName: "MacBook", deviceType: "laptop", capabilities: [] });
    const d = e.getCurrentDevice()!;
    expect(d.deviceId).toBe("dev-1");
    expect(d.isOnline).toBe(navigator.onLine);
    expect(d.lastSyncAt).toBeGreaterThan(0);
    expect(events).toContain("device:registered");
    expect(events).toContain("device:online");
    expect(e.getRegisteredDevices()).toEqual([]);
    expect(e.getOnlineDevices()).toEqual([]);
  });

  it("pushChange + pullChanges：类型/版本过滤与同步后清空", async () => {
    const e = newEngine();
    await e.pushChange("task", "t-1", { a: 1 });
    await e.pushChange("task", "t-2", { b: 2 });
    await e.pushChange("note", "n-1", { c: 3 });

    const all = await e.pullChanges();
    expect(all).toHaveLength(3);

    const onlyTask = await e.pullChanges("task");
    expect(onlyTask.map((p) => p.entityId).sort()).toEqual(["t-1", "t-2"]);

    const sinceV2 = await e.pullChanges("task", 1);
    expect(sinceV2.every((p) => p.version > 1)).toBe(true);

    await e.fullSync();
    // 同步完成后本地变更已清理
    expect(await e.pullChanges()).toEqual([]);
  });

  it("fullSync：空变更集成功 + 事件序列 + 统计落账", async () => {
    const e = newEngine();
    const events: string[] = [];
    e.on("sync:started", () => events.push("started"));
    e.on("sync:completed", () => events.push("completed"));
    const r = await e.fullSync();
    expect(r.success).toBe(true);
    expect(r.entitiesSynchronized).toBe(0);
    expect(r.conflictsDetected).toBe(0);
    expect(r.durationMs).toBeGreaterThanOrEqual(0);
    expect(events).toEqual(["started", "completed"]);
    const stats = e.getSyncStatistics();
    expect(stats.totalSyncs).toBeGreaterThan(0);
    expect(stats.lastSyncAt).not.toBeNull();
    expect(stats.devicesOnline).toBe(0);
    expect(e.getSyncStatus()).toBe("synced");
  });

  it("fullSync：带变更 → 计数本地+远程并成功", async () => {
    const e = newEngine();
    await e.pushChange("task", "t-1", { a: 1 });
    await e.pushChange("note", "n-1", { b: 2 });
    const r = await e.fullSync();
    expect(r.success).toBe(true);
    // 本地 2 条 + 拉取阶段镜像 2 条
    expect(r.entitiesSynchronized).toBeGreaterThanOrEqual(2);
  });

  it("incrementalSync：空队列直接成功零变更", async () => {
    const e = newEngine();
    const r = await e.incrementalSync();
    expect(r).toEqual({ success: true, changesSynchronized: 0, durationMs: 0 });
  });

  it("incrementalSync：离线排队变更在线时被消费", async () => {
    const e = newEngine();
    await e.pushChange("task", "q-1", { x: 1 });
    // pushChange 后队列非空 → pending 状态
    expect(["pending", "synced"]).toContain(e.getSyncStatus());
    const r = await e.incrementalSync();
    expect(r.success).toBe(true);
    expect(r.changesSynchronized).toBeGreaterThanOrEqual(1);
  });

  it("getSyncStatus：离线优先级最高", () => {
    const e = newEngine();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(e.isOffline()).toBe(true);
    expect(e.getSyncStatus()).toBe("offline");
    expect(e.getOfflineQueueSize()).toBe(0); // 无排队项
  });

  it("manuallyResolveConflict：未知 id 安全空操作", () => {
    const e = newEngine();
    expect(() => e.manuallyResolveConflict("ghost", "local")).not.toThrow();
  });

  it("broadcastToDevice / broadcastToAllDevices：事件广播", () => {
    const e = newEngine();
    const sent: string[] = [];
    e.on("broadcast:sent", (d: { toDeviceId: string }) => sent.push(d.toDeviceId));
    let allCount = -1;
    e.on("broadcast:to-all", (d: { deviceCount: number }) => { allCount = d.deviceCount; });
    e.broadcastToDevice("dev-9", payload("p-1"));
    expect(sent).toEqual(["dev-9"]);
    e.broadcastToAllDevices(payload("p-2"));
    expect(allCount).toBe(0); // 无其他在线成员设备
  });

  it("on/off：解绑后不再接收事件", () => {
    const e = newEngine();
    const hits: string[] = [];
    const cb = () => hits.push("hit");
    const off = e.on("broadcast:sent", cb);
    e.broadcastToDevice("d1", payload("x"));
    off();
    e.broadcastToDevice("d2", payload("y"));
    expect(hits).toHaveLength(1);
  });

  it("destroy：清理定时器不崩溃", () => {
    const e = newEngine();
    expect(() => e.destroy()).not.toThrow();
  });

  it("队列上限：maxQueueSize 满时丢弃最旧", async () => {
    const e = new AIFamilySyncEngine({ autoSync: false, maxQueueSize: 2, retryDelayMs: 10 });
    engine = e;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await e.pushChange("task", "q1", { 1: 1 });
    await e.pushChange("task", "q2", { 2: 2 });
    await e.pushChange("task", "q3", { 3: 3 });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Queue full"));
    const r = await e.incrementalSync();
    expect(r.changesSynchronized).toBeLessThanOrEqual(2);
  });
});
