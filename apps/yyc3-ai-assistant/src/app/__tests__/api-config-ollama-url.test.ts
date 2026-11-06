/**
 * @file: api-config-ollama-url.test.ts
 * @description: API 端点配置 + Ollama URL 解析全覆盖 — 加载合并/校验/广播/监听/环境端点
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[lib],[config]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

const STORAGE_KEY = "yyc3:ai-assistant:api_endpoints";

async function freshApiConfig() {
  vi.resetModules();
  return import("../lib/api-config");
}

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});

// ============================================================
// api-config
// ============================================================

describe("api-config", () => {
  it("默认配置：enableBackend 关 + 五个端点键齐备", async () => {
    const { getAPIConfig } = await freshApiConfig();
    const c = getAPIConfig();
    expect(c.enableBackend).toBe(false);
    expect(c.timeout).toBe(15000);
    expect(c.maxRetries).toBe(2);
    expect(c.wsEndpoint).toContain("ws://");
    expect(c.fsBase).toBe("/api/fs");
  });

  it("loadConfig：合法存储合并覆盖默认", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ timeout: 9999, enableBackend: true }));
    const { getAPIConfig } = await freshApiConfig();
    const c = getAPIConfig();
    expect(c.timeout).toBe(9999);
    expect(c.enableBackend).toBe(true);
    expect(c.fsBase).toBe("/api/fs"); // 未存的键回默认
  });

  it("loadConfig：空值/空串被清洗后回退默认", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      fsBase: "  ",
      dbBase: null,
      timeout: null,
      maxRetries: undefined,
      enableBackend: null,
    }));
    const { getAPIConfig } = await freshApiConfig();
    const c = getAPIConfig();
    expect(c.fsBase).toBe("/api/fs");
    expect(c.timeout).toBe(15000);
    expect(c.maxRetries).toBe(2);
  });

  it("loadConfig：损坏 JSON → 清除并回默认", async () => {
    localStorage.setItem(STORAGE_KEY, "{broken");
    const { getAPIConfig } = await freshApiConfig();
    expect(getAPIConfig().timeout).toBe(15000);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("loadConfig：验证失败的存储 → 回默认并清除", async () => {
    // timeout 超范围触发 config-validator 失败
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ timeout: 999999 }));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { getAPIConfig } = await freshApiConfig();
    expect(getAPIConfig().timeout).toBe(15000);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    warnSpy.mockRestore();
  });

  it("setAPIConfig：合法更新落盘并通知监听器", async () => {
    const mod = await freshApiConfig();
    const seen: number[] = [];
    const unsub = mod.onAPIConfigChange((c) => seen.push(c.timeout));
    const r = mod.setAPIConfig({ timeout: 8000 });
    expect(r.timeout).toBe(8000);
    expect(mod.getAPIConfig().timeout).toBe(8000);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).timeout).toBe(8000);
    expect(seen).toContain(8000);
    unsub();
  });

  it("setAPIConfig：验证失败返回旧配置不落盘", async () => {
    const mod = await freshApiConfig();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const r = mod.setAPIConfig({ timeout: 5 }); // 低于下限
    expect(r.timeout).toBe(15000);
    expect(mod.getAPIConfig().timeout).toBe(15000);
    warnSpy.mockRestore();
  });

  it("setAPIConfig：skipValidation 跳过校验直接生效", async () => {
    const mod = await freshApiConfig();
    const r = mod.setAPIConfig({ timeout: 5 } as never, { skipValidation: true });
    expect(r.timeout).toBe(5);
  });

  it("setAPIConfig：silent 模式不告警", async () => {
    const mod = await freshApiConfig();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mod.setAPIConfig({ timeout: 5 } as never, { silent: true });
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("setAPIConfigWithValidation：返回验证结果（成功/失败）", async () => {
    const mod = await freshApiConfig();
    const ok = mod.setAPIConfigWithValidation({ maxRetries: 3 });
    expect(ok.validation.success).toBe(true);
    expect(ok.config.maxRetries).toBe(3);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const bad = mod.setAPIConfigWithValidation({ maxRetries: 99 });
    expect(bad.validation.success).toBe(false);
    expect(bad.config.maxRetries).toBe(3); // 未应用
    warnSpy.mockRestore();
  });

  it("validateConfigUpdates：只验证不应用", async () => {
    const mod = await freshApiConfig();
    const v = mod.validateConfigUpdates({ timeout: 20000 });
    expect(v.success).toBe(true);
    expect(mod.getAPIConfig().timeout).toBe(15000);
  });

  it("resetAPIConfig：恢复默认并清存储", async () => {
    const mod = await freshApiConfig();
    mod.setAPIConfig({ timeout: 8000 });
    const r = mod.resetAPIConfig();
    expect(r.timeout).toBe(15000);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("监听器异常不影响其他监听器", async () => {
    const mod = await freshApiConfig();
    const good: number[] = [];
    mod.onAPIConfigChange(() => { throw new Error("listener boom"); });
    mod.onAPIConfigChange((c) => good.push(c.timeout));
    expect(() => mod.setAPIConfig({ timeout: 6000 })).not.toThrow();
    expect(good).toContain(6000);
  });

  it("ENDPOINT_META：八项端点元数据齐备", async () => {
    const { ENDPOINT_META } = await freshApiConfig();
    expect(ENDPOINT_META).toHaveLength(8);
    expect(ENDPOINT_META.map((m) => m.key)).toContain("enableBackend");
    expect(ENDPOINT_META.every((m) => m.labelCn.length > 0 && m.group.length > 0)).toBe(true);
  });

  it("DEFAULT_WS_ENDPOINT 常量导出", async () => {
    const { DEFAULT_WS_ENDPOINT } = await freshApiConfig();
    expect(DEFAULT_WS_ENDPOINT).toBe("ws://localhost:3113/ws");
  });
});

// ============================================================
// ollama-url
// ============================================================

describe("ollama-url", () => {
  // jsdom 默认 URL 为 http://localhost:3000/ → 本地部署分支（location 不可跨源改写，
  // 远程直连分支留待 E1 以 environmentOptions.url 覆盖）
  it("localhost（jsdom 默认）→ 同源代理模式全链路", async () => {
    vi.resetModules();
    const m = await import("../lib/ollama-url");
    expect(m.isLocalDeployment()).toBe(true);
    expect(m.shouldUseProxy()).toBe(true);
    expect(m.getOllamaChatUrl()).toContain("/chat");
    expect(m.getOllamaTagsUrl()).toContain("/tags");
    expect(m.getOllamaUrl("show")).toContain("/show");
    expect(m.getOllamaUrl("/embeddings")).toContain("/embeddings");
    const info = m.getOllamaEndpointInfo();
    expect(info.mode).toBe("proxy");
    expect(info.chatUrl).toBe(m.getOllamaChatUrl());
    expect(info.tagsUrl).toBe(m.getOllamaTagsUrl());
    expect(info.directBase).toBeTruthy();
  });
});
