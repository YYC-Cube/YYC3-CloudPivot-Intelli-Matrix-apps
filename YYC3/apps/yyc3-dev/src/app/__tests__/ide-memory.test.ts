/**
 * @file: ide-memory.test.ts
 * @description: E1 记忆层测试 —— 三类 CRUD/去重命中/.yycrules 解析/≤2KB 注入摘要/会话摘要
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [memory], [dev]
 * @trace_id: YYC3-dev-memory-test-001
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  addMemory,
  listMemories,
  removeMemory,
  clearMemories,
  parseYycRules,
  importYycRules,
  buildMemoryContext,
  recordSessionSummary,
  MAX_MEMORY_CONTEXT_CHARS,
} from "../lib/ide-memory";

beforeEach(() => {
  localStorage.clear();
  clearMemories();
});

describe("三类记忆 CRUD", () => {
  it("添加/列出/删除按类型隔离", () => {
    addMemory("preference", "回复用中文");
    addMemory("convention", "组件放 src/components");
    expect(listMemories("preference")).toHaveLength(1);
    expect(listMemories("convention")).toHaveLength(1);
    expect(listMemories("session")).toHaveLength(0);

    const id = listMemories("preference")[0].id;
    removeMemory("preference", id);
    expect(listMemories("preference")).toHaveLength(0);
  });

  it("同内容幂等：命中计数 +1 而非重复", () => {
    addMemory("preference", "回复用中文");
    const again = addMemory("preference", "回复用中文");
    expect(again?.hits).toBe(2);
    expect(listMemories("preference")).toHaveLength(1);
  });

  it("空内容拒绝；容量上限截断（新增在前）", () => {
    expect(addMemory("preference", "   ")).toBeNull();
    for (let i = 0; i < 35; i++) {
      addMemory("preference", `偏好${i}`);
    }
    const list = listMemories("preference");
    expect(list).toHaveLength(30);
    expect(list[0].content).toBe("偏好34");
  });

  it("clearMemories 按类清空或不传全清", () => {
    addMemory("preference", "a");
    addMemory("convention", "b");
    clearMemories("preference");
    expect(listMemories("preference")).toHaveLength(0);
    expect(listMemories("convention")).toHaveLength(1);
    clearMemories();
    expect(listMemories("convention")).toHaveLength(0);
  });
});

describe(".yycrules 解析", () => {
  it("分节解析：用户偏好/项目约定", () => {
    const rules = [
      "## 用户偏好",
      "- 回复用中文",
      "",
      "## 项目约定",
      "- 组件放 src/components",
      "- * 提交前跑 pnpm build",
    ].join("\n");
    const { entries, errors } = parseYycRules(rules);
    expect(errors).toHaveLength(0);
    expect(entries).toEqual([
      { kind: "preference", content: "回复用中文" },
      { kind: "convention", content: "组件放 src/components" },
      { kind: "convention", content: "提交前跑 pnpm build" },
    ]);
  });

  it("无分节行按 convention 归档；有序列表识别", () => {
    const { entries } = parseYycRules("1. 第一条约定\n2. 第二条约定");
    expect(entries).toHaveLength(2);
    expect(entries[0].kind).toBe("convention");
  });

  it("超长行报错并截断", () => {
    const long = "x".repeat(400);
    const { entries, errors } = parseYycRules(`- ${long}`);
    expect(errors).toHaveLength(1);
    expect(entries[0].content).toHaveLength(300);
  });

  it("importYycRules 落库且幂等", () => {
    importYycRules("## 用户偏好\n- 深色主题");
    importYycRules("## 用户偏好\n- 深色主题");
    const list = listMemories("preference");
    expect(list).toHaveLength(1);
    expect(list[0].hits).toBe(2);
  });
});

describe("记忆注入摘要", () => {
  it("分节拼装且命中多者优先", () => {
    addMemory("preference", "低频偏好");
    addMemory("preference", "高频偏好");
    const pref = listMemories("preference");
    pref.find((m) => m.content === "高频偏好")!.hits = 99;
    localStorage.setItem("yyc3:dev:memory:preference", JSON.stringify(pref));

    addMemory("convention", "约定A");
    const ctx = buildMemoryContext();
    expect(ctx.digest).toContain("用户偏好");
    expect(ctx.digest).toContain("项目约定");
    expect(ctx.digest.indexOf("高频偏好")).toBeLessThan(ctx.digest.indexOf("低频偏好"));
    expect(ctx.usedCount).toBe(3);
  });

  it("超预算截断标记", () => {
    for (let i = 0; i < 10; i++) {
      addMemory("convention", "长约定".repeat(100) + i);
    }
    const ctx = buildMemoryContext();
    expect(ctx.digest.length).toBeLessThanOrEqual(MAX_MEMORY_CONTEXT_CHARS + 60);
    expect(ctx.truncated).toBe(true);
  });

  it("无记忆返回空摘要", () => {
    const ctx = buildMemoryContext();
    expect(ctx.digest).toBe("");
    expect(ctx.usedCount).toBe(0);
  });

  it("recordSessionSummary 落 session 类", () => {
    recordSessionSummary("上一轮完成了 RBAC 演进");
    expect(listMemories("session")[0].content).toContain("RBAC");
  });
});
