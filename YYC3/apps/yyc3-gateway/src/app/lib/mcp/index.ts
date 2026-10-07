/**
 * @file: index.ts
 * @description: YYC³ Gateway · MCP 模块出口（assistant 版核心五件 + dev 版工具层五件回移，E4 市场）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e4], [mcp]
 */

// ── assistant 版核心（server/context/bridge/tools-builtin/types 已在位）──
export * from "./mcp-types";
export { YYC3MCPServer, getMCPServer, resetMCPServer } from "./mcp-server";
export { MCPContextManager, getMCPContextManager, resetMCPContextManager } from "./mcp-context";
export { getMCPBridge, destroyMCPBridge } from "./mcp-bridge";
export { registerBuiltinAgents } from "./mcp-tools-builtin";

// ── dev 版工具层回移（E4：client/registry/transport/url-guard/builtin-servers）──
export * from "./types";
export { assertPublicHttpUrl, isPublicHttpUrl } from "./url-guard";
export { createInlineTransport, createHttpTransport, type HttpTransportOptions } from "./transport";
export { McpClient } from "./client";
export { createFilesystemMcpServer, createTerminalMcpServer } from "./builtin-servers";
export { McpRegistry, type RegistryToolEntry, type McpAuditEntry } from "./registry";
