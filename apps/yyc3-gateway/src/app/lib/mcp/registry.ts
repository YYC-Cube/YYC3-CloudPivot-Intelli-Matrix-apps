/**
 * @file: registry.ts
 * @description: YYC³ Gateway · E4（回移自 dev，范式 14） MCP 注册表 —— 多服务器命名空间工具统一调用位 + 调用审计环
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [mcp], [registry]
 * @trace_id: YYC3-dev-mcp-20261007-006
 */

import { McpClient } from "./client";
import { namespacedToolId, splitNamespacedToolId, type McpToolDef } from "./types";

export interface RegistryToolEntry {
  /** "server:tool" */
  id: string;
  server: string;
  def: McpToolDef;
}

export interface McpAuditEntry {
  at: string;
  /** "server:tool" */
  tool: string;
  transport: string;
  ok: boolean;
  /** 内容摘要（前 120 字符） */
  digest: string;
  durationMs: number;
}

const AUDIT_CAP = 100;

export class McpRegistry {
  private clients = new Map<string, McpClient>();
  private audit: McpAuditEntry[] = [];

  /** 注册客户端（同名覆盖）；不握手（首次 listTools 时惰性可见性由调用方决定） */
  register(client: McpClient): void {
    this.clients.set(client.serverName, client);
  }

  unregister(serverName: string): boolean {
    return this.clients.delete(serverName);
  }

  has(serverName: string): boolean {
    return this.clients.has(serverName);
  }

  serverNames(): string[] {
    return [...this.clients.keys()];
  }

  /** 全部已注册工具（命名空间 id 排序） */
  async listTools(): Promise<RegistryToolEntry[]> {
    const entries: RegistryToolEntry[] = [];
    for (const [name, client] of this.clients) {
      try {
        const tools = await client.listTools();
        for (const def of tools) {
          entries.push({ id: namespacedToolId(name, def.name), server: name, def });
        }
      } catch {
        // 单服务器失败不阻塞其余（离线服务器工具暂不可见）
      }
    }
    return entries.sort((a, b) => a.id.localeCompare(b.id));
  }

  /** 统一调用位：按 "server:tool" 路由并记审计 */
  async call(namespacedId: string, args: Record<string, unknown>): Promise<{ ok: boolean; content: string }> {
    const split = splitNamespacedToolId(namespacedId);
    if (!split) {
      return { ok: false, content: `工具 id 非法: ${namespacedId}（应为 server:tool）` };
    }
    const client = this.clients.get(split.server);
    if (!client) {
      return { ok: false, content: `服务器未注册: ${split.server}` };
    }
    const start = Date.now();
    let ok = false;
    let content = "";
    try {
      const result = await client.callTool(split.tool, args);
      ok = !result.isError;
      content = result.content;
    } catch (err) {
      ok = false;
      content = (err as Error).message;
    }
    this.pushAudit({
      at: new Date().toISOString(),
      tool: namespacedId,
      transport: client.describeTransport(),
      ok,
      digest: content.slice(0, 120),
      durationMs: Date.now() - start,
    });
    return { ok, content };
  }

  /** 工具调用审计（最近 100 条，新的在前） */
  getAudit(): McpAuditEntry[] {
    return [...this.audit];
  }

  private pushAudit(entry: McpAuditEntry): void {
    this.audit = [entry, ...this.audit].slice(0, AUDIT_CAP);
  }
}
