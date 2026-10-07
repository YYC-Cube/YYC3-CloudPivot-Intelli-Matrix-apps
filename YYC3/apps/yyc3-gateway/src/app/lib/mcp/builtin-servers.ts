/**
 * @file: builtin-servers.ts
 * @description: YYC³ Gateway · E4（回移自 dev，端口类型就地内联） 内置 MCP Servers —— filesystem（FilesystemPort）与 terminal（白名单执行器）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [mcp], [builtin]
 * @trace_id: YYC3-dev-mcp-20261007-004
 *
 * @brief: 内置服务器复用 Agent 闭环既有端口：filesystem=FilesystemPort（IDE FileStore/内存 FS），
 *          terminal=TerminalExecutor（白名单闸在执行器内，此处不二次鉴权只透传结果）。
 */

/** 端口类型就地内联（对齐 dev agent/loop 定义，gateway 侧最小依赖） */
interface FilesystemPort {
  readFile(path: string): Promise<string | null>;
  writeFile(path: string, content: string): Promise<void>;
  listFiles(): Promise<string[]>;
}
type TerminalExecutor = (cmd: string, args: string[]) => Promise<{ ok: boolean; output: string; exitCode: number; blocked?: boolean; durationMs: number }>;
import type { McpServerModule, McpToolResult } from "./types";

function text(content: string): McpToolResult {
  return { content, isError: false };
}

function err(content: string): McpToolResult {
  return { content, isError: true };
}

// ============================================================
//  filesystem server
// ============================================================

export function createFilesystemMcpServer(fs: FilesystemPort): McpServerModule {
  return {
    name: "filesystem",
    version: "1.0.0",
    tools: [
      { name: "fs_read", description: "读取文件内容", inputSchema: { path: "string" } },
      { name: "fs_write", description: "写入文件内容（整文件覆盖）", inputSchema: { path: "string", content: "string" } },
      { name: "fs_list", description: "列出工作区文件", inputSchema: {} },
    ],
    async call(tool, args) {
      switch (tool) {
        case "fs_read": {
          const path = String(args.path ?? "");
          const content = await fs.readFile(path);
          if (content === null) { return err(`文件不存在: ${path}`); }
          return text(content.slice(0, 4000));
        }
        case "fs_write": {
          const path = String(args.path ?? "");
          await fs.writeFile(path, String(args.content ?? ""));
          return text(`已写入 ${path}（${String(args.content ?? "").length} 字符）`);
        }
        case "fs_list": {
          const files = await fs.listFiles();
          return text(files.join("\n") || "(空工作区)");
        }
        default:
          return err(`filesystem 未知工具: ${tool}`);
      }
    },
  };
}

// ============================================================
//  terminal server
// ============================================================

export function createTerminalMcpServer(executor: TerminalExecutor): McpServerModule {
  return {
    name: "terminal",
    version: "1.0.0",
    tools: [
      {
        name: "terminal_run",
        description: "执行白名单命令（pnpm/npm/npx/node/git，安全闸在执行器内）",
        inputSchema: { cmd: "string", args: "string[]" },
      },
    ],
    async call(tool, args) {
      if (tool !== "terminal_run") { return err(`terminal 未知工具: ${tool}`); }
      const cmd = String(args.cmd ?? "");
      const list = Array.isArray(args.args) ? args.args.map(String) : [];
      const result = await executor(cmd, list);
      const head = result.blocked ? "[拦截] " : "";
      return { content: `${head}${cmd} ${list.join(" ")}\nexit=${result.exitCode}\n${result.output}`.slice(0, 4000), isError: !result.ok };
    },
  };
}
