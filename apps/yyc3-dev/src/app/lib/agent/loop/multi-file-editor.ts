/**
 * @file: multi-file-editor.ts
 * @description: YYC³ IDE · E2 多文件编辑器 —— 精确补丁应用 + 统一 diff 生成（全程可见可回滚）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [agent], [editor], [diff]
 * @trace_id: YYC3-dev-agent-20261007-004
 *
 * @brief: 编码者（Coder）角色内核。补丁唯一形态 = { file, search, replace }（最小修复契约）；
 *         每次应用产出 FileDiff（含 before/after 全文，支持回滚）。
 */

import type { FileDiff, FilesystemPort, Patch } from "./types.ts";

/** 计算精简统一 diff（+/- 行，忽略纯缩进噪声的公共前后缀压缩） */
export function computeDiff(before: string, after: string): Pick<FileDiff, "added" | "removed" | "hunks"> {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  const hunks: string[] = [];
  let added = 0;
  let removed = 0;

  // 公共前缀
  let p = 0;
  while (p < beforeLines.length && p < afterLines.length && beforeLines[p] === afterLines[p]) { p++; }
  // 公共后缀
  let s = 0;
  while (
    s < beforeLines.length - p &&
    s < afterLines.length - p &&
    beforeLines[beforeLines.length - 1 - s] === afterLines[afterLines.length - 1 - s]
  ) { s++; }

  const removedPart = beforeLines.slice(p, beforeLines.length - s);
  const addedPart = afterLines.slice(p, afterLines.length - s);
  for (const line of removedPart) { hunks.push(`-${line}`); removed++; }
  for (const line of addedPart) { hunks.push(`+${line}`); added++; }

  return { added, removed, hunks };
}

export class MultiFileEditor {
  private fs: FilesystemPort;
  constructor(fs: FilesystemPort) {
    this.fs = fs;
  }

  /**
   * 应用补丁集：search 精确出现且唯一时替换；search 为空视为整文件替换；
   * 全部成功返回 diffs，任一失败抛错（调用方进入 SelfHeal）。
   */
  async applyPatches(patches: Patch[]): Promise<FileDiff[]> {
    const diffs: FileDiff[] = [];
    for (const patch of patches) {
      const before = await this.fs.readFile(patch.file);
      if (before === null) {
        throw new Error(`文件不存在: ${patch.file}`);
      }
      let after: string;
      if (patch.search === "") {
        after = patch.replace;
      } else {
        const occurrences = before.split(patch.search).length - 1;
        if (occurrences === 0) {
          throw new Error(`补丁锚点未命中: ${patch.file} :: ${patch.search.slice(0, 60)}`);
        }
        if (occurrences > 1) {
          throw new Error(`补丁锚点不唯一(${occurrences} 处): ${patch.file} :: ${patch.search.slice(0, 60)}`);
        }
        after = before.replace(patch.search, patch.replace);
      }
      await this.fs.writeFile(patch.file, after);
      diffs.push({ file: patch.file, before, after, ...computeDiff(before, after) });
    }
    return diffs;
  }

  /** 回滚一批 diff（按原样写回 before） */
  async rollback(diffs: FileDiff[]): Promise<void> {
    for (const d of diffs) {
      await this.fs.writeFile(d.file, d.before);
    }
  }

  /** 由编辑步骤推断补丁（离线模板策略：追加注释桩，保持最小改动可验证） */
  async scaffoldPatch(file: string, task: string): Promise<Patch> {
    const content = await this.fs.readFile(file);
    if (content === null) {
      return { file, search: "", replace: `// ${task}\nexport {};\n` };
    }
    const anchor = content.endsWith("\n") ? content : `${content}\n`;
    return {
      file,
      search: anchor.slice(-Math.min(80, anchor.length)),
      replace: `${anchor.slice(-Math.min(80, anchor.length))}\n// [YYC³ Agent] ${task} — scaffold applied ${new Date().toISOString().slice(0, 10)}\n`,
    };
  }
}

/** 内存文件系统（测试与无 IDE 壳场景） */
export class MemoryFilesystem implements FilesystemPort {
  files = new Map<string, string>();

  constructor(initial?: Record<string, string>) {
    if (initial) {
      for (const [k, v] of Object.entries(initial)) { this.files.set(k, v); }
    }
  }

  async readFile(path: string): Promise<string | null> {
    return this.files.get(path) ?? null;
  }
  async writeFile(path: string, content: string): Promise<void> {
    this.files.set(path, content);
  }
  async listFiles(): Promise<string[]> {
    return [...this.files.keys()];
  }
}
