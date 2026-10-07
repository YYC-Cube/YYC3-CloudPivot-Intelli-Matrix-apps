/**
 * @file: family-settings-slice.test.ts
 * @description: 家庭设置切片全覆盖 — 七数据域 CRUD/上限裁剪/导入导出/存储统计/遗留迁移
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[store],[slice]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  useFamilySettingsSlice,
  migrateLegacyUIConfig,
  type VoiceProfile,
  type FamilyMessage,
  type CreatedWork,
} from "../modules/ai-family/store/family-settings-slice";

const msg = (id: string, read = false): FamilyMessage => ({
  id, from: "navigator", to: "all", content: `c-${id}`, timestamp: "2026-10-07T00:00:00Z",
  type: "text", read,
});

const work = (id: string): CreatedWork => ({
  id, title: `w-${id}`, theme: "love", lyrics: ["la"], createdAt: 1, mode: "ai",
});

beforeEach(() => {
  localStorage.clear();
  useFamilySettingsSlice.getState().clearAllFamilyData();
  useFamilySettingsSlice.getState().setModelAssignments([]);
});

describe("family-settings-slice", () => {
  it("默认状态：UIConfig 默认值 + 八成员模型分配", () => {
    useFamilySettingsSlice.getState().resetUIConfig();
    const s = useFamilySettingsSlice.getState();
    expect(s.uiConfig.animationSpeed).toBe("normal");
    expect(s.uiConfig.messageRetentionDays).toBe(30);
    expect(s.uiConfig.memberOrder).toHaveLength(8);
  });

  it("VoiceProfiles：set/update 命中与未命中", () => {
    const p: VoiceProfile = { memberId: "navigator", pitch: 1, rate: 1, volume: 1, lang: "zh-CN" };
    useFamilySettingsSlice.getState().setVoiceProfiles([p]);
    useFamilySettingsSlice.getState().updateVoiceProfile("navigator", { pitch: 2 });
    useFamilySettingsSlice.getState().updateVoiceProfile("ghost", { pitch: 9 });
    expect(useFamilySettingsSlice.getState().voiceProfiles[0].pitch).toBe(2);
    expect(useFamilySettingsSlice.getState().voiceProfiles).toHaveLength(1);
  });

  it("VoiceConversations：追加裁剪至 100 + 清空", () => {
    for (let i = 0; i < 105; i++) {
      useFamilySettingsSlice.getState().addVoiceConversation({
        id: `c${i}`, memberId: "thinker", userText: "u", aiText: "a", timestamp: String(i),
      });
    }
    expect(useFamilySettingsSlice.getState().voiceConversations).toHaveLength(100);
    expect(useFamilySettingsSlice.getState().voiceConversations[0].id).toBe("c5");
    useFamilySettingsSlice.getState().clearVoiceConversations();
    expect(useFamilySettingsSlice.getState().voiceConversations).toHaveLength(0);
    useFamilySettingsSlice.getState().setVoiceConversations([{
      id: "x", memberId: "m", userText: "u", aiText: "a", timestamp: "1",
    }]);
    expect(useFamilySettingsSlice.getState().voiceConversations).toHaveLength(1);
  });

  it("CommMessages：增/读/删/全读/裁剪 500", () => {
    const st = useFamilySettingsSlice.getState();
    st.addCommMessage(msg("m1"));
    st.addCommMessage(msg("m2", true));
    st.markMessageRead("m1");
    expect(useFamilySettingsSlice.getState().commMessages.find((m) => m.id === "m1")!.read).toBe(true);
    st.deleteCommMessage("m2");
    expect(useFamilySettingsSlice.getState().commMessages).toHaveLength(1);
    st.markAllMessagesRead();
    expect(useFamilySettingsSlice.getState().commMessages.every((m) => m.read)).toBe(true);
    st.setCommMessages([msg("s1")]);
    expect(useFamilySettingsSlice.getState().commMessages).toHaveLength(1);
    st.clearCommMessages();
    expect(useFamilySettingsSlice.getState().commMessages).toHaveLength(0);
    for (let i = 0; i < 510; i++) {
      useFamilySettingsSlice.getState().addCommMessage(msg(`b${i}`));
    }
    expect(useFamilySettingsSlice.getState().commMessages).toHaveLength(500);
  });

  it("UIConfig：局部更新 + 重置", () => {
    useFamilySettingsSlice.getState().setUIConfig({ animationSpeed: "fast", locale: "en-US" });
    const s = useFamilySettingsSlice.getState();
    expect(s.uiConfig.animationSpeed).toBe("fast");
    expect(s.uiConfig.locale).toBe("en-US");
    expect(s.uiConfig.soundEnabled).toBe(true); // 其余保持
    useFamilySettingsSlice.getState().resetUIConfig();
    expect(useFamilySettingsSlice.getState().uiConfig.animationSpeed).toBe("normal");
  });

  it("ModelAssignments：set/update", () => {
    useFamilySettingsSlice.getState().setModelAssignments([
      { memberId: "master", providerId: "ollama", modelId: "qwen", purpose: "p" },
    ]);
    useFamilySettingsSlice.getState().updateModelAssignment("master", { modelId: "qwen2" });
    expect(useFamilySettingsSlice.getState().modelAssignments[0].modelId).toBe("qwen2");
  });

  it("ProviderKeys：update/remove/set", () => {
    useFamilySettingsSlice.getState().updateProviderKey("zhipu", "sk-1");
    useFamilySettingsSlice.getState().updateProviderKey("deepseek", "sk-2");
    useFamilySettingsSlice.getState().removeProviderKey("zhipu");
    expect(useFamilySettingsSlice.getState().providerKeys).toEqual({ deepseek: "sk-2" });
    useFamilySettingsSlice.getState().setProviderKeys({ ollama: "local" });
    expect(useFamilySettingsSlice.getState().providerKeys).toEqual({ ollama: "local" });
  });

  it("MusicWorks：最新在前 + 上限 50 + 删除", () => {
    for (let i = 0; i < 52; i++) {
      useFamilySettingsSlice.getState().addMusicWork(work(String(i)));
    }
    const ws = useFamilySettingsSlice.getState().musicWorks;
    expect(ws).toHaveLength(50);
    expect(ws[0].id).toBe("51");
    useFamilySettingsSlice.getState().removeMusicWork("51");
    expect(useFamilySettingsSlice.getState().musicWorks[0].id).toBe("50");
  });

  it("exportAllData → importAllData 全量往返（v1 格式）", () => {
    const st = useFamilySettingsSlice.getState();
    st.setVoiceProfiles([{ memberId: "prophet", pitch: 1.2, rate: 1, volume: 0.8, lang: "zh-CN" }]);
    st.addCommMessage(msg("e1"));
    st.addMusicWork(work("w1"));
    st.updateProviderKey("zhipu", "sk-x");
    const json = st.exportAllData();
    expect(json).toContain("_exportedAt");
    expect(json).toContain("_version");

    useFamilySettingsSlice.getState().clearAllFamilyData();
    expect(useFamilySettingsSlice.getState().importAllData(json)).toBe(true);
    const restored = useFamilySettingsSlice.getState();
    expect(restored.voiceProfiles[0].memberId).toBe("prophet");
    expect(restored.commMessages[0].id).toBe("e1");
    expect(restored.musicWorks[0].id).toBe("w1");
    expect(restored.providerKeys.zhipu).toBe("sk-x");
  });

  it("importAllData：v2.0 envelope 旧键名映射", () => {
    const v2 = JSON.stringify({
      version: "2.0",
      data: {
        "yyc3-family-voice-profiles": [{ memberId: "creative", pitch: 1, rate: 1, volume: 1, lang: "zh-CN" }],
        "yyc3-family-ui-config": { animationSpeed: "slow" },
        "yyc3-family-provider-keys": { zhipu: "sk-v2" },
      },
    });
    expect(useFamilySettingsSlice.getState().importAllData(v2)).toBe(true);
    const s = useFamilySettingsSlice.getState();
    expect(s.voiceProfiles[0].memberId).toBe("creative");
    expect(s.uiConfig.animationSpeed).toBe("slow");
    expect(s.providerKeys.zhipu).toBe("sk-v2");
  });

  it("importAllData：非法 JSON → false", () => {
    expect(useFamilySettingsSlice.getState().importAllData("not-json{")).toBe(false);
  });

  it("importAllData：字段类型异常回退默认", () => {
    expect(useFamilySettingsSlice.getState().importAllData(JSON.stringify({
      voiceProfiles: "not-array",
      uiConfig: "not-object",
      providerKeys: 42,
    }))).toBe(true);
    const s = useFamilySettingsSlice.getState();
    expect(s.voiceProfiles).toEqual([]);
    expect(s.uiConfig.animationSpeed).toBe("normal");
    expect(s.providerKeys).toEqual({});
  });

  it("getStorageStats：无存储 → 0；有数据 → 汇总尺寸", () => {
    localStorage.removeItem("yyc3-family-settings");
    expect(useFamilySettingsSlice.getState().getStorageStats()).toEqual({ totalSize: 0, items: [] });
    useFamilySettingsSlice.getState().addCommMessage(msg("s1"));
    useFamilySettingsSlice.getState().addMusicWork(work("s2"));
    // persist 中间件异步写 localStorage，等待落盘
    return new Promise((r) => setTimeout(r, 50)).then(() => {
      const stats = useFamilySettingsSlice.getState().getStorageStats();
      expect(stats.totalSize).toBeGreaterThan(0);
      // 家族级修复（2026-10-07 同源推广）：信封解包读 .state，items 正确命中业务字段
      expect(stats.items.length).toBeGreaterThan(0);
      expect(stats.items.some((i: { key: string }) => i.key === "yyc3-family-comm-messages")).toBe(true);
      expect(stats.items.some((i: { key: string }) => i.key === "d-music-works")).toBe(true);
    });
  });

  it("getStorageStats：损坏 JSON → 0 不崩溃", () => {
    localStorage.setItem("yyc3-family-settings", "{broken");
    expect(useFamilySettingsSlice.getState().getStorageStats()).toEqual({ totalSize: 0, items: [] });
  });

  it("migrateLegacyUIConfig：遗留键迁移后删除", () => {
    expect(migrateLegacyUIConfig()).toBe(false); // 无遗留键
    localStorage.setItem("yyc3-family-ui-config", JSON.stringify({ animationSpeed: "fast", soundEnabled: false }));
    expect(migrateLegacyUIConfig()).toBe(true);
    expect(useFamilySettingsSlice.getState().uiConfig.animationSpeed).toBe("fast");
    expect(useFamilySettingsSlice.getState().uiConfig.soundEnabled).toBe(false);
    expect(localStorage.getItem("yyc3-family-ui-config")).toBeNull();
    localStorage.setItem("yyc3-family-ui-config", "broken{");
    expect(migrateLegacyUIConfig()).toBe(false);
  });

  it("persist：状态写入 localStorage", async () => {
    useFamilySettingsSlice.getState().updateProviderKey("ollama", "local-key");
    await new Promise((r) => setTimeout(r, 50));
    const raw = localStorage.getItem("yyc3-family-settings");
    expect(raw).toBeTruthy();
    expect(raw!).toContain("local-key");
  });
});
