/**
 * @file: useHostFileSystem-full.test.ts
 * @description: 宿主文件系统 hook 全量覆盖 — 目录树导航/读写版本/增删改名/上传下载/搜索/降级 API
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[hook],[fs]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));
vi.mock("../lib/yyc3-storage", () => ({
  idbPut: vi.fn(),
  idbGetAll: vi.fn(async () => []),
  idbDelete: vi.fn(),
  idbPutMany: vi.fn(),
}));
vi.mock("../lib/api-config", () => ({
  getAPIConfig: vi.fn(() => ({ fsBase: "http://localhost:3118/api/fs", enableBackend: false })),
}));

import { toast } from "sonner";
import { getAPIConfig } from "../lib/api-config";
import { idbGetAll, idbPut, idbDelete } from "../lib/yyc3-storage";
import { useHostFileSystem } from "../hooks/useHostFileSystem";
import type { HostFileEntry, FileVersion } from "../types";

// ============================================================
// File System Access API mock 工厂
// ============================================================

interface MockWritable {
  written: Array<string | Blob | ArrayBuffer>;
  write: (data: string | Blob | ArrayBuffer) => Promise<void>;
  close: () => Promise<void>;
}

function makeFileHandle(name: string, opts: { content?: string; size?: number; type?: string; failGetFile?: boolean; failText?: boolean } = {}) {
  const content = opts.content ?? "";
  const size = opts.size ?? content.length;
  const lastModified = 1760000000000;
  return {
    kind: "file" as const,
    name,
    isSameEntry: async () => false,
    getFile: async () => {
      if (opts.failGetFile) {throw new Error("permission denied");}
      return {
        name, size, type: opts.type ?? "", lastModified,
        text: async () => {
          if (opts.failText) {throw new Error("read fail");}
          return content;
        },
        arrayBuffer: async () => new TextEncoder().encode(content).buffer,
      };
    },
    createWritable: async (): Promise<MockWritable> => {
      const w: MockWritable = {
        written: [],
        write: async (data) => { w.written.push(data); },
        close: async () => undefined,
      };
      (makeFileHandle as unknown as { lastWritable?: MockWritable }).lastWritable = w;
      return w;
    },
  };
}

interface MockDir {
  kind: "directory";
  name: string;
  children: Map<string, unknown>;
  entries: () => AsyncGenerator<[string, unknown], void, unknown>;
  getDirectoryHandle: (name: string, opts?: { create?: boolean }) => Promise<MockDir>;
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<ReturnType<typeof makeFileHandle>>;
  removeEntry: (name: string, opts?: { recursive?: boolean }) => Promise<void>;
}

function makeDir(name: string, children: Record<string, unknown> = {}): MockDir {
  const dir: MockDir = {
    kind: "directory",
    name,
    children: new Map(Object.entries(children)),
    async *entries() {
      for (const [n, h] of dir.children) {yield [n, h] as [string, unknown];}
    },
    async getDirectoryHandle(n, opts) {
      const c = dir.children.get(n);
      if (c && (c as MockDir).kind === "directory") {return c as MockDir;}
      if (opts?.create) {
        const nd = makeDir(n);
        dir.children.set(n, nd);
        return nd;
      }
      throw new Error(`dir not found: ${n}`);
    },
    async getFileHandle(n, opts) {
      const c = dir.children.get(n);
      if (c && (c as { kind: string }).kind === "file") {return c as ReturnType<typeof makeFileHandle>;}
      if (opts?.create) {
        const nf = makeFileHandle(n);
        dir.children.set(n, nf);
        return nf;
      }
      throw new Error(`file not found: ${n}`);
    },
    async removeEntry(n) {
      if (!dir.children.has(n)) {throw new Error(`no entry: ${n}`);}
      dir.children.delete(n);
    },
  };
  return dir;
}

function fileEntry(name: string, handle: unknown, path: string, over: Partial<HostFileEntry> = {}): HostFileEntry {
  return { id: `e-${name}`, name, kind: "file", path, handle, ...over } as HostFileEntry;
}
function dirEntry(name: string, handle: unknown, path: string): HostFileEntry {
  return { id: `e-${name}`, name, kind: "directory", path, handle } as HostFileEntry;
}

function installPicker(root: MockDir | Error) {
  (window as unknown as Record<string, unknown>).showDirectoryPicker = vi.fn(async () => {
    if (root instanceof Error) {throw root;}
    return root;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  (idbGetAll as ReturnType<typeof vi.fn>).mockResolvedValue([]);
  delete (window as unknown as Record<string, unknown>).showDirectoryPicker;
  (getAPIConfig as ReturnType<typeof vi.fn>).mockReturnValue({ fsBase: "http://localhost:3118/api/fs", enableBackend: false });
  global.fetch = vi.fn() as unknown as typeof fetch;
});

// 构建常用目录树: root/{src/{a.ts, b.md}, z.txt, img.png, bin.dat}
function buildTree() {
  const aTs = makeFileHandle("a.ts", { content: "export default 1;" });
  const bMd = makeFileHandle("b.md", { content: "# hello" });
  const src = makeDir("src", { "a.ts": aTs, "b.md": bMd });
  const zTxt = makeFileHandle("z.txt", { content: "zzz" });
  const imgPng = makeFileHandle("img.png", { type: "image/png", content: "pngdata" });
  const binDat = makeFileHandle("bin.dat", { content: "\u0000\u0001" });
  const root = makeDir("root", { src, "z.txt": zTxt, "img.png": imgPng, "bin.dat": binDat });
  return { root, src, aTs, bMd, zTxt, imgPng, binDat };
}

// 挂载 hook 并打开根目录（通用前置）
async function mountOpened() {
  const tree = buildTree();
  installPicker(tree.root);
  const utils = renderHook(() => useHostFileSystem());
  await act(async () => { await utils.result.current.openDirectory(); });
  return { ...utils, tree };
}

// ============================================================
// 打开目录与降级链
// ============================================================

describe("useHostFileSystem — 打开目录", () => {
  it("不支持 FSA + 后端关闭 → 降级 API 返回未启用", async () => {
    const utils = renderHook(() => useHostFileSystem());
    expect(utils.result.current.supported).toBe(false);
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(utils.result.current.entries).toEqual([]);
    expect(toast.error).toHaveBeenCalledWith("浏览器不支持 File System Access API，需后端 /api/fs 代理");
  });

  it("不支持 FSA + 后端开启 + 成功 → 远程文件系统", async () => {
    (getAPIConfig as ReturnType<typeof vi.fn>).mockReturnValue({ fsBase: "http://x/api/fs", enableBackend: true });
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => [{ id: "1", name: "r.txt", kind: "file", path: "/r.txt" }],
    })) as unknown as typeof fetch;
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(utils.result.current.rootName).toBe("远程文件系统");
    expect(utils.result.current.entries).toHaveLength(1);
  });

  it("不支持 FSA + 后端 HTTP 500 → 忽略", async () => {
    (getAPIConfig as ReturnType<typeof vi.fn>).mockReturnValue({ fsBase: "http://x/api/fs", enableBackend: true });
    global.fetch = vi.fn(async () => ({ ok: false, status: 500 })) as unknown as typeof fetch;
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(utils.result.current.entries).toEqual([]);
  });

  it("不支持 FSA + 网络异常 → 忽略不崩溃", async () => {
    (getAPIConfig as ReturnType<typeof vi.fn>).mockReturnValue({ fsBase: "http://x/api/fs", enableBackend: true });
    global.fetch = vi.fn(async () => { throw new Error("net down"); }) as unknown as typeof fetch;
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(utils.result.current.entries).toEqual([]);
  });

  it("支持 FSA：目录树读取 + 目录在前排序 + 版本加载", async () => {
    (idbGetAll as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: "v1", filePath: "/x", savedAt: 1 },
      { id: "v2", filePath: "/y", savedAt: 2 },
    ]);
    const utils = await mountOpened();
    expect(utils.result.current.rootName).toBe("root");
    expect(toast.success).toHaveBeenCalledWith("已打开目录: root");
    const names = utils.result.current.entries.map((e) => e.name);
    expect(names).toEqual(["src", "bin.dat", "img.png", "z.txt"]); // 目录在前 + 字母序
    expect(utils.result.current.versions.map((v) => v.id)).toEqual(["v2", "v1"]); // savedAt 降序
  });

  it("用户取消选择 (AbortError) → 不报错", async () => {
    installPicker(Object.assign(new Error("cancel"), { name: "AbortError" }));
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("其他打开异常 → toast 报错", async () => {
    installPicker(new Error("boom"));
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    expect(toast.error).toHaveBeenCalledWith("打开目录失败: boom");
  });

  it("目录条目 getFile 失败 → 条目仍保留（无 size）", async () => {
    const bad = makeFileHandle("bad.txt", { failGetFile: true });
    const root = makeDir("root", { "bad.txt": bad });
    installPicker(root);
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    const e = utils.result.current.entries.find((x) => x.name === "bad.txt")!;
    expect(e.kind).toBe("file");
    expect(e.size).toBeUndefined();
  });

  it("深层目录超过 maxDepth=2 不再下钻", async () => {
    const leaf = makeDir("leaf");
    const mid = makeDir("mid", { leaf });
    const top = makeDir("top", { mid });
    const root = makeDir("root", { top });
    installPicker(root);
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.openDirectory(); });
    const topEntry = utils.result.current.entries[0];
    expect(topEntry.children).toHaveLength(1); // mid
    expect(topEntry.children![0].children).toHaveLength(1); // leaf 条目存在
    expect(topEntry.children![0].children![0].children).toBeUndefined(); // depth=2 剪枝
  });
});

// ============================================================
// 导航
// ============================================================

describe("useHostFileSystem — 导航", () => {
  it("进入子目录与返回上级", async () => {
    const utils = await mountOpened();
    const srcEntry = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.navigateToDir(srcEntry); });
    expect(utils.result.current.currentPath).toEqual(["src"]);
    expect(utils.result.current.entries.map((e) => e.name).sort()).toEqual(["a.ts", "b.md"]);

    await act(async () => { await utils.result.current.navigateUp(); });
    expect(utils.result.current.currentPath).toEqual([]);
    expect(utils.result.current.entries.some((e) => e.name === "src")).toBe(true);
  });

  it("非目录/无 handle 条目导航为空操作", async () => {
    const utils = await mountOpened();
    await act(async () => {
      await utils.result.current.navigateToDir(fileEntry("z.txt", null, "/root/z.txt"));
      await utils.result.current.navigateToDir(dirEntry("src", null, "/root/src"));
    });
    expect(utils.result.current.currentPath).toEqual([]);
  });

  it("导航抛错 → toast 报错", async () => {
    const utils = await mountOpened();
    const broken = dirEntry("src", {
      kind: "directory", name: "src",
      entries: async function* () { throw new Error("fs locked"); },
    }, "/root/src");
    await act(async () => { await utils.result.current.navigateToDir(broken as never); });
    expect(toast.error).toHaveBeenCalledWith("无法打开: fs locked");
  });

  it("面包屑跳转：回根 / 中间层级 / 失败分支", async () => {
    const utils = await mountOpened();
    const srcEntry = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.navigateToDir(srcEntry); });
    expect(utils.result.current.breadcrumbs).toEqual(["root", "src"]);

    await act(async () => { await utils.result.current.navigateToBreadcrumb(0); });
    expect(utils.result.current.currentPath).toEqual([]);

    await act(async () => { await utils.result.current.navigateToDir(utils.result.current.entries.find((e) => e.name === "src")!); });
    await act(async () => { await utils.result.current.navigateToBreadcrumb(1); });
    expect(utils.result.current.currentPath).toEqual(["src"]);
  });

  it("未打开根目录时导航均为空操作", async () => {
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => {
      await utils.result.current.navigateUp();
      await utils.result.current.navigateToBreadcrumb(0);
    });
    expect(utils.result.current.entries).toEqual([]);
  });
});

// ============================================================
// 读取文件
// ============================================================

describe("useHostFileSystem — 读取文件", () => {
  it("文本文件 → 内容进编辑器 + 记录最近文件", async () => {
    const utils = await mountOpened();
    const srcEntry = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.navigateToDir(srcEntry); });
    const a = utils.result.current.entries.find((e) => e.name === "a.ts")!;
    await act(async () => { await utils.result.current.readFile(a); });
    expect(utils.result.current.editingContent).toBe("export default 1;");
    expect(utils.result.current.selectedEntry?.name).toBe("a.ts");
    expect(utils.result.current.recentFiles.some((r) => r.name === "a.ts")).toBe(true);
  });

  it("图片文件 → blob 预览 URL", async () => {
    const urlSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    const utils = await mountOpened();
    const img = utils.result.current.entries.find((e) => e.name === "img.png")!;
    await act(async () => { await utils.result.current.readFile(img); });
    expect(utils.result.current.imagePreviewUrl).toBe("blob:preview");
    expect(utils.result.current.editingContent).toBeNull();
    urlSpy.mockRestore();
  });

  it("超 10MB 文本 → 过大提示", async () => {
    const utils = await mountOpened();
    const big = fileEntry("big.log", makeFileHandle("big.log", { size: 11 * 1024 * 1024 }), "/root/big.log");
    await act(async () => { await utils.result.current.readFile(big); });
    expect(utils.result.current.editingContent).toContain("文件过大");
  });

  it("二进制文件 → 二进制提示", async () => {
    const utils = await mountOpened();
    const bin = utils.result.current.entries.find((e) => e.name === "bin.dat")!;
    await act(async () => { await utils.result.current.readFile(bin); });
    expect(utils.result.current.editingContent).toContain("二进制文件");
  });

  it("读取异常 → toast + 清空内容", async () => {
    const utils = await mountOpened();
    const bad = fileEntry("x.md", makeFileHandle("x.md", { failText: true }), "/root/x.md");
    await act(async () => { await utils.result.current.readFile(bad); });
    expect(toast.error).toHaveBeenCalledWith("读取失败: read fail");
    expect(utils.result.current.editingContent).toBeNull();
  });

  it("非文件条目为空操作", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.readFile(dirEntry("src", null, "/root/src")); });
    expect(utils.result.current.selectedEntry).toBeNull();
  });
});

// ============================================================
// 保存 + 版本快照
// ============================================================

describe("useHostFileSystem — 保存与版本", () => {
  async function openAFile() {
    const utils = await mountOpened();
    const srcEntry = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.navigateToDir(srcEntry); });
    const a = utils.result.current.entries.find((e) => e.name === "a.ts")!;
    await act(async () => { await utils.result.current.readFile(a); });
    return utils;
  }

  it("保存：写文件 + 生成 v1 快照 + toast", async () => {
    const utils = await openAFile();
    act(() => { utils.result.current.setEditingContent("updated"); });
    expect(utils.result.current.editingDirty).toBe(true);
    await act(async () => { await utils.result.current.saveFile(); });
    expect(idbPut).toHaveBeenCalledTimes(1);
    const version = (idbPut as ReturnType<typeof vi.fn>).mock.calls[0][1] as FileVersion;
    expect(version.filePath).toBe("root/src/a.ts");
    expect(version.content).toBe("export default 1;"); // 旧内容快照
    expect(utils.result.current.versions).toHaveLength(1);
    expect(utils.result.current.versions[0].label).toMatch(/^v1 · /);
    expect(utils.result.current.editingDirty).toBe(false);
    expect(toast.success).toHaveBeenCalledWith("已保存: a.ts");
  });

  it("快照失败不阻塞保存", async () => {
    const utils = await openAFile();
    act(() => { utils.result.current.setEditingContent("v2"); });
    const snapFail = makeFileHandle("a.ts", { failGetFile: true });
    (idbGetAll as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    await act(async () => {
      // 直接替换 selectedEntry.handle 为快照失败句柄
      utils.result.current.setSelectedEntry({ ...utils.result.current.selectedEntry!, handle: snapFail });
      await utils.result.current.saveFile();
    });
    expect(toast.success).toHaveBeenCalledWith("已保存: a.ts");
  });

  it("无选中文件 → 保存空操作", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.saveFile(); });
    expect(toast.success).not.toHaveBeenCalledWith(expect.stringContaining("已保存"));
  });

  it("写入异常 → toast 报错", async () => {
    const utils = await openAFile();
    act(() => { utils.result.current.setEditingContent("x"); });
    const badHandle = makeFileHandle("a.ts");
    badHandle.createWritable = async () => { throw new Error("disk full"); };
    act(() => { utils.result.current.setSelectedEntry({ ...utils.result.current.selectedEntry!, handle: badHandle }); });
    await act(async () => { await utils.result.current.saveFile(); });
    expect(toast.error).toHaveBeenCalledWith("保存失败: disk full");
  });

  it("恢复版本：同路径写入旧内容；异路径提示先打开", async () => {
    const utils = await openAFile();
    const ver: FileVersion = {
      id: "ver-1", fileId: "f", fileName: "a.ts", filePath: "root/src/a.ts",
      content: "old", size: 3, savedAt: 1, label: "v1 · 09:00",
    };
    await act(async () => { await utils.result.current.restoreVersion(ver); });
    expect(utils.result.current.editingContent).toBe("old");
    expect(toast.success).toHaveBeenCalledWith("已恢复到: v1 · 09:00");

    const wrong: FileVersion = { ...ver, filePath: "/other" };
    await act(async () => { await utils.result.current.restoreVersion(wrong); });
    expect(toast.error).toHaveBeenCalledWith("请先打开对应文件");
  });

  it("删除版本快照", async () => {
    const utils = await openAFile();
    await act(async () => { await utils.result.current.deleteVersion("ver-1"); });
    expect(idbDelete).toHaveBeenCalledWith("fileVersions", "ver-1");
    expect(toast.success).toHaveBeenCalledWith("版本快照已删除");
  });
});

// ============================================================
// 增删改名 / 上传下载 / 搜索
// ============================================================

describe("useHostFileSystem — 文件操作", () => {
  it("创建文件（带内容）与空文件", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.createFile("new.ts", "hello"); });
    expect(toast.success).toHaveBeenCalledWith("已创建: new.ts");
    expect(utils.tree.root.children.has("new.ts")).toBe(true);

    await act(async () => { await utils.result.current.createFile("empty.md"); });
    expect(toast.success).toHaveBeenCalledWith("已创建: empty.md");
  });

  it("创建文件异常 → toast", async () => {
    const utils = await mountOpened();
    utils.tree.root.getFileHandle = async () => { throw new Error("no perm"); };
    await act(async () => { await utils.result.current.createFile("x.ts"); });
    expect(toast.error).toHaveBeenCalledWith("创建失败: no perm");
  });

  it("创建目录", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.createDirectory("docs"); });
    expect(toast.success).toHaveBeenCalledWith("已创建目录: docs");
  });

  it("创建目录异常 → toast", async () => {
    const utils = await mountOpened();
    utils.tree.root.getDirectoryHandle = async () => { throw new Error("readonly"); };
    await act(async () => { await utils.result.current.createDirectory("d"); });
    expect(toast.error).toHaveBeenCalledWith("创建目录失败: readonly");
  });

  it("删除文件：列表移除 + 选中清理", async () => {
    const utils = await mountOpened();
    const z = utils.result.current.entries.find((e) => e.name === "z.txt")!;
    act(() => { utils.result.current.setSelectedEntry(z); });
    await act(async () => { await utils.result.current.deleteEntry(z); });
    expect(utils.result.current.entries.some((e) => e.name === "z.txt")).toBe(false);
    expect(utils.result.current.selectedEntry).toBeNull();
    expect(toast.success).toHaveBeenCalledWith("已删除: z.txt");
  });

  it("删除目录（recursive）异常 → toast", async () => {
    const utils = await mountOpened();
    utils.tree.root.removeEntry = async () => { throw new Error("not empty"); };
    const srcE = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.deleteEntry(srcE); });
    expect(toast.error).toHaveBeenCalledWith("删除失败: not empty");
  });

  it("重命名文件：内容迁移 + 旧名删除", async () => {
    const utils = await mountOpened();
    const z = utils.result.current.entries.find((e) => e.name === "z.txt")!;
    await act(async () => { await utils.result.current.renameEntry(z, "renamed.txt"); });
    expect(utils.tree.root.children.has("renamed.txt")).toBe(true);
    expect(utils.tree.root.children.has("z.txt")).toBe(false);
    expect(toast.success).toHaveBeenCalledWith("已重命名: z.txt → renamed.txt");
  });

  it("重命名目录 → 明确不支持提示", async () => {
    const utils = await mountOpened();
    const srcE = utils.result.current.entries.find((e) => e.name === "src")!;
    await act(async () => { await utils.result.current.renameEntry(srcE, "lib"); });
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("暂不支持目录重命名"));
  });

  it("重命名异常 → toast", async () => {
    const utils = await mountOpened();
    const z = utils.result.current.entries.find((e) => e.name === "z.txt")!;
    (z.handle as unknown as { getFile: () => Promise<never> }).getFile = () => { throw new Error("gone"); };
    await act(async () => { await utils.result.current.renameEntry(z, "n"); });
    expect(toast.error).toHaveBeenCalledWith("重命名失败: gone");
  });

  it("下载文件：创建 a 标签点击", async () => {
    const urlSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:dl");
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    const utils = await mountOpened();
    const z = utils.result.current.entries.find((e) => e.name === "z.txt")!;
    await act(async () => { await utils.result.current.downloadFile(z); });
    expect(clickSpy).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("下载中: z.txt");
    urlSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("下载异常 → toast", async () => {
    const utils = await mountOpened();
    const bad = fileEntry("z.txt", makeFileHandle("z.txt", { failGetFile: true }), "/root/z.txt");
    await act(async () => { await utils.result.current.downloadFile(bad); });
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("下载失败"));
  });

  it("上传多个文件", async () => {
    const utils = await mountOpened();
    const f1 = new File(["a"], "u1.txt");
    const f2 = new File(["b"], "u2.txt");
    await act(async () => { await utils.result.current.uploadFiles([f1, f2]); });
    expect(toast.success).toHaveBeenCalledWith("已上传 2 个文件");
    expect(utils.tree.root.children.has("u1.txt")).toBe(true);
    expect(utils.tree.root.children.has("u2.txt")).toBe(true);
  });

  it("上传异常 → toast", async () => {
    const utils = await mountOpened();
    utils.tree.root.getFileHandle = async () => { throw new Error("quota"); };
    await act(async () => { await utils.result.current.uploadFiles([new File(["x"], "u.txt")]); });
    expect(toast.error).toHaveBeenCalledWith("上传失败: quota");
  });

  it("搜索：大小写不敏感 + 命中嵌套目录；空查询清空", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.searchFiles("A."); });
    expect(utils.result.current.searchResults.map((r) => r.name)).toEqual(["a.ts"]);
    expect(utils.result.current.searching).toBe(false);

    await act(async () => { await utils.result.current.searchFiles(""); });
    expect(utils.result.current.searchResults).toEqual([]);
  });

  it("搜索目录名命中含子项条目", async () => {
    const utils = await mountOpened();
    await act(async () => { await utils.result.current.searchFiles("src"); });
    expect(utils.result.current.searchResults.some((r) => r.name === "src")).toBe(true);
  });

  it("未打开根时搜索直接清空", async () => {
    const utils = renderHook(() => useHostFileSystem());
    await act(async () => { await utils.result.current.searchFiles("x"); });
    expect(utils.result.current.searchResults).toEqual([]);
  });
});

// ============================================================
// 工具函数补齐
// ============================================================

describe("useHostFileSystem — getFileTypeInfo", () => {
  it("常见扩展名命中图标映射", () => {
    const { getFileTypeInfo } = useHostFileSystemStatics();
    expect(getFileTypeInfo("a.json")).toEqual({ icon: "{ }", color: "#ffaa00" });
    expect(getFileTypeInfo("a.tsx").icon).toBe("TSX");
    expect(getFileTypeInfo("a.svg").icon).toBe("SVG");
  });

  it("未知扩展名 → 前 3 位大写兜底；无扩展名 → FILE", () => {
    const { getFileTypeInfo } = useHostFileSystemStatics();
    expect(getFileTypeInfo("data.xyz")).toEqual({ icon: "XYZ", color: "rgba(0,212,255,0.5)" });
    expect(getFileTypeInfo("README").icon).toBe("FILE");
  });

  it("特殊文件名按文本处理（dockerfile/.env 等）", () => {
    const { isTextFile } = useHostFileSystemStatics();
    expect(isTextFile("Dockerfile")).toBe(true);
    expect(isTextFile(".env.local")).toBe(true);
    expect(isTextFile("photo.png")).toBe(false);
  });
});

// 直接调用工具函数（hook 返回值亦暴露，静态导入更直接）
import { getFileTypeInfo, isTextFile } from "../hooks/useHostFileSystem";
function useHostFileSystemStatics() {
  return { getFileTypeInfo, isTextFile };
}
