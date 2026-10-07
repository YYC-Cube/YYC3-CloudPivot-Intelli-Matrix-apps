/**
 * @file: transport.ts
 * @description: YYC³ Gateway · E4（回移自 dev，范式 14） MCP 传输层 —— Inline（进程内内置服务器）+ HTTP（公网安全闸）双传输
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [dev], [mcp], [transport]
 * @trace_id: YYC3-dev-mcp-20261007-003
 *
 * @brief: 浏览器侧无 stdio——内置服务器走 InlineTransport（零网络），
 *          远程 MCP Server 走 HttpMcpTransport（POST JSON-RPC，URL 过安全闸，超时可配）。
 */

import type { JsonRpcRequest, JsonRpcResponse, McpServerModule, McpTransport } from "./types";
import { assertPublicHttpUrl } from "./url-guard";

// ============================================================
//  Inline 传输（内置服务器：进程内直调，零网络）
// ============================================================

export function createInlineTransport(server: McpServerModule): McpTransport {
  return {
    async call(request: JsonRpcRequest): Promise<JsonRpcResponse> {
      try {
        if (request.method === "initialize") {
          return {
            jsonrpc: "2.0",
            id: request.id,
            result: { name: server.name, version: server.version, capabilities: { tools: {} } },
          };
        }
        if (request.method === "tools/list") {
          return { jsonrpc: "2.0", id: request.id, result: { tools: server.tools } };
        }
        if (request.method === "tools/call") {
          const params = (request.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
          if (!params.name) {
            return { jsonrpc: "2.0", id: request.id, error: { code: -32602, message: "缺少工具名" } };
          }
          const result = await server.call(params.name, params.arguments ?? {});
          return { jsonrpc: "2.0", id: request.id, result };
        }
        return { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: `未知方法: ${request.method}` } };
      } catch (err) {
        // 工具执行异常 → JSON-RPC 应用层错误（isError 语义由 error 帧承载）
        return { jsonrpc: "2.0", id: request.id, error: { code: -32000, message: (err as Error).message } };
      }
    },
    describe: () => `inline://${server.name}`,
  };
}

// ============================================================
//  HTTP 传输（远程 MCP Server：POST JSON-RPC，公网安全闸 + 超时）
// ============================================================

export interface HttpTransportOptions {
  url: string;
  /** 请求头（如 Authorization: Bearer …），键值均由调用方提供 */
  headers?: Record<string, string>;
  /** 超时毫秒（默认 10000） */
  timeoutMs?: number;
}

export function createHttpTransport(options: HttpTransportOptions): McpTransport {
  // 构造时即过闸：环回/私网/保留地址直接拒绝（防 SSRF）
  const url = assertPublicHttpUrl(options.url);
  return {
    async call(request: JsonRpcRequest): Promise<JsonRpcResponse> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 10_000);
      try {
        const res = await fetch(url.toString(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(options.headers ?? {}),
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`MCP HTTP ${res.status}: ${res.statusText}`);
        }
        const data: unknown = await res.json();
        return data as JsonRpcResponse;
      } finally {
        clearTimeout(timer);
      }
    },
    describe: () => `http://${url.host}`,
  };
}
