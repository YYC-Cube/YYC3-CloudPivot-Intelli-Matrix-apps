/**
 * @file: client.ts
 * @description: YYC³ Gateway · E4（回移自 dev，范式 14） MCP 客户端 —— JSON-RPC 2.0 帧（initialize / tools/list / tools/call）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [mcp], [client]
 * @trace_id: YYC3-dev-mcp-20261007-005
 */

import type {
  JsonRpcRequest,
  JsonRpcResponse,
  McpToolDef,
  McpToolResult,
  McpTransport,
} from "./types";
import { MCP_PROTOCOL_VERSION } from "./types";

export class McpClient {
  private nextId = 1;
  private serverInfo: { name: string; version: string } | null = null;

  constructor(
    readonly serverName: string,
    private transport: McpTransport,
  ) {}

  private async request(method: string, params?: Record<string, unknown>): Promise<unknown> {
    const frame: JsonRpcRequest = { jsonrpc: "2.0", id: this.nextId++, method, params };
    const res: JsonRpcResponse = await this.transport.call(frame);
    if (res.jsonrpc !== "2.0" || res.id !== frame.id) {
      throw new Error(`JSON-RPC 帧不匹配: id=${res.id}`);
    }
    if (res.error) {
      throw new Error(`MCP 错误 ${res.error.code}: ${res.error.message}`);
    }
    return res.result;
  }

  /** 握手：initialize + 记录服务端信息 */
  async initialize(): Promise<{ name: string; version: string }> {
    const result = (await this.request("initialize", {
      protocolVersion: MCP_PROTOCOL_VERSION,
      clientInfo: { name: "yyc3-ide", version: "1.0.0" },
    })) as { name?: string; version?: string } | null;
    this.serverInfo = { name: result?.name ?? this.serverName, version: result?.version ?? "0" };
    return this.serverInfo;
  }

  /** 工具清单（tools/list） */
  async listTools(): Promise<McpToolDef[]> {
    const result = (await this.request("tools/list")) as { tools?: McpToolDef[] } | null;
    return result?.tools ?? [];
  }

  /** 工具调用（tools/call）；传输层异常原样抛出 */
  async callTool(tool: string, args: Record<string, unknown>): Promise<McpToolResult> {
    const result = (await this.request("tools/call", { name: tool, arguments: args })) as McpToolResult | null;
    if (!result || typeof result.content !== "string") {
      throw new Error(`工具 ${tool} 返回帧非法`);
    }
    return { content: result.content, isError: result.isError === true };
  }

  describeTransport(): string {
    return this.transport.describe();
  }

  getServerInfo(): { name: string; version: string } | null {
    return this.serverInfo;
  }
}
