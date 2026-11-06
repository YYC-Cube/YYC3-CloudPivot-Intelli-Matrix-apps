/**
 * @file: mcp-core.test.ts
 * @description: E3 MCP 核心测试（assistant 版）—— ContextManager 生命周期 + Server Agent 管理（移植自 dev 同源用例）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [e3], [mcp], [test]
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  MCPContextManager,
  getMCPContextManager,
  resetMCPContextManager,
} from "../lib/mcp/mcp-context";
import {
  YYC3MCPServer,
  getMCPServer,
  resetMCPServer,
} from "../lib/mcp/mcp-server";
import type { MCPAgentConfig } from "../lib/mcp/mcp-types";

const MOCK_AGENT_CONFIG: MCPAgentConfig = {
  agentId: "test-agent",
  displayName: "Test Agent",
  capabilities: { tools: true },
  tools: [
    {
      name: "test_tool",
      description: "A test tool",
      inputSchema: {
        type: "object",
        properties: { input: { type: "string", description: "test input" } },
        required: ["input"],
      },
    },
  ],
};

describe("MCPContextManager（assistant）", () => {
  let manager: MCPContextManager;

  beforeEach(() => {
    resetMCPContextManager();
    manager = new MCPContextManager();
    localStorage.clear();
  });

  afterEach(() => {
    resetMCPContextManager();
  });

  it("should create context for new agent", () => {
    const ctx = manager.getOrCreate("agent-1");
    expect(ctx.agentId).toBe("agent-1");
    expect(ctx.messages).toEqual([]);
    expect(ctx.maxTokens).toBe(4096);
  });

  it("should return same context on repeated calls", () => {
    const a = manager.getOrCreate("agent-1");
    const b = manager.getOrCreate("agent-1");
    expect(a).toBe(b);
  });

  it("should use custom maxTokens", () => {
    const ctx = manager.getOrCreate("agent-1", 8192);
    expect(ctx.maxTokens).toBe(8192);
  });

  it("getMCPContextManager returns singleton", () => {
    const a = getMCPContextManager();
    const b = getMCPContextManager();
    expect(a).toBe(b);
  });
});

describe("YYC3MCPServer（assistant）", () => {
  let server: YYC3MCPServer;

  beforeEach(() => {
    resetMCPServer();
    server = new YYC3MCPServer();
  });

  afterEach(() => {
    resetMCPServer();
  });

  it("should register an agent", () => {
    server.registerAgent(MOCK_AGENT_CONFIG);
    expect(server.getAgent("test-agent")).toEqual(MOCK_AGENT_CONFIG);
  });

  it("should return all registered agents", () => {
    server.registerAgent(MOCK_AGENT_CONFIG);
    expect(server.getAllAgents()).toHaveLength(1);
  });

  it("should unregister an agent", () => {
    server.registerAgent(MOCK_AGENT_CONFIG);
    expect(server.unregisterAgent("test-agent")).toBe(true);
    expect(server.getAgent("test-agent")).toBeUndefined();
  });

  it("should return false when unregistering non-existent agent", () => {
    expect(server.unregisterAgent("ghost")).toBe(false);
  });

  it("should emit agent:registered event", () => {
    const handler = vi.fn();
    server.on("agent:registered", handler);
    server.registerAgent(MOCK_AGENT_CONFIG);
    expect(handler).toHaveBeenCalledWith(MOCK_AGENT_CONFIG);
  });

  it("getMCPServer returns singleton", () => {
    expect(getMCPServer()).toBe(getMCPServer());
  });

  it("should get agent tools from config", () => {
    server.registerAgent(MOCK_AGENT_CONFIG);
    const tools = server.getAgentTools("test-agent");
    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe("test_tool");
  });
});
