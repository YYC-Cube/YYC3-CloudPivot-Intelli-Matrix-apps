/**
 * @file: config-git.test.ts
 * @description: E1 配置 Git 化测试 —— 快照历史/结构 diff/YAML 往返/revert/导入
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [config], [git], [admin]
 * @trace_id: YYC3-admin-config-git-test-001
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  commitSnapshot,
  loadHistory,
  clearHistory,
  diffData,
  toYaml,
  fromYaml,
  createConfigGit,
} from "../lib/config-git";

beforeEach(() => {
  localStorage.clear();
});

describe("快照历史", () => {
  it("commit 落库（新增在前）且上限 50", () => {
    for (let i = 0; i < 55; i++) {
      commitSnapshot("config", `提交${i}`, { v: i });
    }
    const h = loadHistory("config");
    expect(h).toHaveLength(50);
    expect(h[0].message).toBe("提交54");
  });

  it("clearHistory 清空", () => {
    commitSnapshot("config", "a", {});
    clearHistory("config");
    expect(loadHistory("config")).toHaveLength(0);
  });
});

describe("结构 diff", () => {
  it("added/removed/changed 三类", () => {
    const diff = diffData(
      { a: 1, b: { c: 2, d: 3 }, list: [1, 2] },
      { a: 2, b: { c: 2 }, list: [1, 2, 3], extra: true },
    );
    const byPath = Object.fromEntries(diff.map((d) => [d.path, d]));
    expect(byPath["a"].kind).toBe("changed");
    expect(byPath["b.d"].kind).toBe("removed");
    expect(byPath["list[2]"].kind).toBe("added");
    expect(byPath["extra"].kind).toBe("added");
  });

  it("相同数据零 diff", () => {
    expect(diffData({ x: { y: [1, 2] } }, { x: { y: [1, 2] } })).toHaveLength(0);
  });

  it("标量顶层变化 root 路径", () => {
    expect(diffData(1, 2)[0].path).toBe("(root)");
  });
});

describe("最小 YAML", () => {
  it("标量类型往返：字符串/数字/布尔/null", () => {
    const data = { s: "hello", q: "需要: 引号", n: 42, f: 1.5, b: true, none: null };
    expect(fromYaml(toYaml(data))).toEqual(data);
  });

  it("嵌套对象 + 数组（含对象数组）往返", () => {
    const data = {
      server: { host: "0.0.0.0", port: 8080, tls: { enabled: false } },
      providers: ["zhipu", "ollama"],
      items: [
        { id: 1, name: "a" },
        { id: 2, name: "b: c" },
      ],
      empty: [],
      emptyObj: {},
    };
    expect(fromYaml(toYaml(data))).toEqual(data);
  });

  it("注释与空行被忽略", () => {
    expect(fromYaml("# 头注释\n\nkey: value # 行尾注释\n")).toEqual({ key: "value" });
  });

  it("特殊键名加引号往返", () => {
    const data = { "特殊: 键": 1, "true": "not bool" };
    expect(fromYaml(toYaml(data))).toEqual(data);
  });
});

describe("ConfigGit 门面", () => {
  it("commit → diff → revert → importYaml 全链路", () => {
    const git = createConfigGit("variables");
    const s1 = git.commit("初始", { apiKey: "sk-1", region: "sh" });
    const s2 = git.commit("改密钥", { apiKey: "sk-2", region: "sh" });

    const diff = git.diff(s1.id, s2.id);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toMatchObject({ path: "apiKey", kind: "changed" });

    const reverted = git.revert(s1.id, "回滚密钥");
    expect(reverted).not.toBeNull();
    expect(git.history()[0].data).toEqual({ apiKey: "sk-1", region: "sh" });

    const imported = git.importYaml(toYaml({ apiKey: "sk-9", region: "bj" }), "YAML 导入");
    expect(imported).not.toBeNull();
    expect(imported!.diffCount).toBe(2);
    expect(git.history()[0].data).toEqual({ apiKey: "sk-9", region: "bj" });
  });

  it("exportYaml 默认导出最新快照", () => {
    const git = createConfigGit("env");
    git.commit("一", { a: 1 });
    git.commit("二", { a: 2 });
    expect(git.exportYaml()).toContain("a: 2");
    expect(git.exportYaml("nonexistent")).toBeNull();
  });

  it("非法 YAML 导入返回 null 且不落库", () => {
    const git = createConfigGit("config");
    git.commit("初始", { ok: true });
    const before = git.history().length;
    expect(git.importYaml("[[[完全非法", "x")).toBeNull();
    expect(git.history().length).toBe(before);
  });

  it("三中心（config/variables/env）历史互不干扰", () => {
    createConfigGit("config").commit("c", { center: "config" });
    createConfigGit("variables").commit("v", { center: "variables" });
    createConfigGit("env").commit("e", { center: "env" });
    expect(loadHistory("config")[0].data).toEqual({ center: "config" });
    expect(loadHistory("variables")).toHaveLength(1);
    expect(loadHistory("env")).toHaveLength(1);
  });
});
