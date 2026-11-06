/**
 * @file: pwa-assets.test.ts
 * @description: E4 PWA 资产测试 —— manifest 品牌/图标磁盘存在/sw.js 策略与 bypass/capacitor 配置
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e4], [pwa], [test]
 */

import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const PUBLIC = resolve(__dirname, "../../../public");
const ROOT = resolve(__dirname, "../../..");

describe("E4 PWA 资产", () => {
  it("manifest 为 Comic Drama 品牌且字段完整", () => {
    const m = JSON.parse(readFileSync(resolve(PUBLIC, "manifest.json"), "utf-8"));
    expect(m.name).toContain("YYC³ Comic Drama");
    expect(m.short_name).toBe("Comic Drama");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe("#060e1f");
    expect(m.icons.filter((i: any) => i.purpose === "any").length).toBeGreaterThanOrEqual(2);
  });

  it("manifest 引用的图标文件磁盘存在", () => {
    const m = JSON.parse(readFileSync(resolve(PUBLIC, "manifest.json"), "utf-8"));
    for (const icon of m.icons) {
      const p = resolve(PUBLIC, decodeURIComponent(icon.src));
      expect(existsSync(p)).toBe(true);
    }
  });

  it("sw.js 版本化缓存 + 三策略路由 + API/跨域 bypass", () => {
    const sw = readFileSync(resolve(PUBLIC, "sw.js"), "utf-8");
    expect(sw).toContain("yyc3-ai-family-v1");
    expect(sw).toContain('req.mode === "navigate"');
    expect(sw).toContain('"/assets/"');
    expect(sw).toContain('"/api/"'); // API bypass
    expect(sw).toContain("url.origin !== self.location.origin"); // 跨域 bypass
    expect(sw).toContain("skipWaiting");
    expect(sw).toContain("clients.claim");
  });

  it("index.html 链接 manifest 与 apple-touch-icon", () => {
    const html = readFileSync(resolve(ROOT, "index.html"), "utf-8");
    expect(html).toContain('/manifest.json');
    expect(html).toContain("apple-touch-icon");
  });

  it("capacitor 配置位：appId/webDir 正确", () => {
    const cap = JSON.parse(readFileSync(resolve(ROOT, "capacitor.config.json"), "utf-8"));
    expect(cap.appId).toBe("com.yyc3.app.comic-drama");
    expect(cap.appName).toBe("YYC3 Comic Drama");
    expect(cap.webDir).toBe("dist");
  });
});
