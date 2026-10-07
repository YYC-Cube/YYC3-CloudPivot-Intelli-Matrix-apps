/**
 * @file: types.ts
 * @description: YYC³ Gateway（回移自 dev） · E3 MCP 类型 —— JSON-RPC 2.0 帧与 MCP 工具协议（浏览器侧：Inline/HTTP 双传输）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [mcp], [types]
 * @trace_id: YYC3-dev-mcp-20261007-002
 */

// ============================================================
//  JSON-RPC 2.0
// ============================================================

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number;
  result?: unknown;
  error?: JsonRpcError;
}

// ============================================================
//  MCP 工具协议（tools 能力子集）
// ============================================================

export interface McpToolDef {
  name: string;
  description: string;
  /** JSON Schema 简化描述（仅文档用途，不做运行时校验） */
  inputSchema?: Record<string, unknown>;
}

export interface McpToolResult {
  /** 文本内容（多段拼接） */
  content: string;
  isError: boolean;
}

/** MCP 协议版本（客户端声明，工具能力子集） */
export const MCP_PROTOCOL_VERSION = "2026-06-01";

// ============================================================
//  服务端模块（内置服务器实现此接口；Inline 传输直接进程内调用）
// ============================================================

export interface McpServerModule {
  name: string;
  version: string;
  tools: McpToolDef[];
  /** 工具调用实现；未知工具抛错（客户端转 JSON-RPC error） */
  call(tool: string, args: Record<string, unknown>): Promise<McpToolResult>;
}

// ============================================================
//  传输层
// ============================================================

export interface McpTransport {
  /** 发送一帧 JSON-RPC，返回响应（网络错误以异常抛出） */
  call(request: JsonRpcRequest): Promise<JsonRpcResponse>;
  /** 传输描述（审计展示用） */
  describe(): string;
}

// ============================================================
//  客户端命名空间工具
// ============================================================

/** 服务端工具的全局命名空间 id："server:tool" */
export function namespacedToolId(server: string, tool: string): string {
  return `${server}:${tool}`;
}

export function splitNamespacedToolId(id: string): { server: string; tool: string } | null {
  const idx = id.indexOf(":");
  if (idx <= 0 || idx === id.length - 1) { return null; }
  return { server: id.slice(0, idx), tool: id.slice(idx + 1) };
}
