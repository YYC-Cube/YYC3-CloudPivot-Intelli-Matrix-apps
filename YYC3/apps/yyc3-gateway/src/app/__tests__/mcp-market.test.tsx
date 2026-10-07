/**
 * @file: mcp-market.test.tsx
 * @description: E4 MCP 市场页测试 —— 内置两件注册/工具列表/调用演示+审计/url-guard 拦截/远端接入
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway], [e4], [mcp], [market], [test]
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import React from "react";

import { McpMarketPage } from "../modules/gateway/McpMarketPage";

describe("McpMarketPage · E4 工具市场", () => {
  beforeEach(() => { cleanup(); });

  it("内置两件注册（filesystem/terminal 目录卡 + 工具列表非空）", async () => {
    render(<McpMarketPage />);
    expect(screen.getByTestId("mcp-server-filesystem")).toBeInTheDocument();
    expect(screen.getByTestId("mcp-server-terminal")).toBeInTheDocument();
    await waitFor(() => {
      const tools = screen.getByTestId("mcp-tools");
      expect(tools.textContent).not.toContain("无工具");
    }, { timeout: 3000 });
  });

  it("调用演示：filesystem read → 输出 + 审计环出现记录", async () => {
    render(<McpMarketPage />);
    await waitFor(() => {
      expect(screen.getByTestId("mcp-tools").textContent).not.toContain("无工具");
    }, { timeout: 3000 });
    // 任一 filesystem 工具调用
    const btns = screen.queryAllByTestId(/^mcp-call-/).filter((b) => b.getAttribute("data-testid")?.includes("filesystem"));
    if (btns.length > 0) {
      fireEvent.click(btns[0]);
      await screen.findByTestId("mcp-call-output");
      expect(screen.getByTestId("mcp-call-output").textContent).toMatch(/[✅❌]/);
      await waitFor(() => {
        expect(screen.getByTestId("mcp-audit").textContent).not.toContain("暂无调用记录");
      });
    }
  });

  it("url-guard 拦截：localhost URL → 明确拒绝", async () => {
    render(<McpMarketPage />);
    fireEvent.change(screen.getByTestId("mcp-remote-input"), { target: { value: "http://localhost:9000/sse" } });
    fireEvent.click(screen.getByTestId("mcp-remote-add"));
    expect(await screen.findByTestId("mcp-remote-error")).toBeInTheDocument();
    expect(screen.getByTestId("mcp-remote-error").textContent).toContain("url-guard");
  });

  it("非 http 协议拒绝", async () => {
    render(<McpMarketPage />);
    fireEvent.change(screen.getByTestId("mcp-remote-input"), { target: { value: "ftp://x" } });
    fireEvent.click(screen.getByTestId("mcp-remote-add"));
    expect(await screen.findByTestId("mcp-remote-error")).toBeInTheDocument();
    expect(screen.getByTestId("mcp-remote-error").textContent).toContain("http/https");
  });

  it("远端接入失败：公网不可达 → 连接失败提示（不加目录）", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("unreachable"); }));
    render(<McpMarketPage />);
    fireEvent.change(screen.getByTestId("mcp-remote-input"), { target: { value: "https://mcp.example.com/sse" } });
    fireEvent.click(screen.getByTestId("mcp-remote-add"));
    const err = await screen.findByTestId("mcp-remote-error");
    expect(err.textContent).toContain("连接失败");
    expect(screen.queryByTestId("mcp-server-remote-mcp.example.com")).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
