/**
 * @file: mcp.test.ts
 * @description: E3 MCP 工具层测试 —— URL 安全闸/JSON-RPC 帧/内置服务器/注册表审计/Runner tool 步骤
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [mcp], [dev]
 * @trace_id: YYC3-dev-mcp-test-001
 */

import { describe, it, expect } from "vitest";
import {
  assertPublicHttpUrl,
  isPublicHttpUrl,
  McpClient,
  McpRegistry,
  createInlineTransport,
  createFilesystemMcpServer,
  createTerminalMcpServer,
} from "../lib/mcp";
import {
  createSimulatedExecutor,
  AgentRunner,
  MemoryFilesystem,
  type LlmPort,
} from "../lib/agent/loop";

// ============================================================
//  URL 安全闸（Mimosa 验收条件）
// ============================================================

describe("url-guard 公网安全闸", () => {
  it("放行公网 http/https", () => {
    expect(isPublicHttpUrl("https://mcp.example.com/rpc")).toBe(true);
    expect(isPublicHttpUrl("http://api.example.org:8080")).toBe(true);
    expect(assertPublicHttpUrl("https://open.bigmodel.cn/api").protocol).toBe("https:");
  });

  it("拒绝非 http/https 协议", () => {
    expect(isPublicHttpUrl("ftp://example.com")).toBe(false);
    expect(isPublicHttpUrl("file:///etc/passwd")).toBe(false);
    expect(isPublicHttpUrl("javascript:alert(1)")).toBe(false);
  });

  it("拒绝环回与本机名", () => {
    for (const u of [
      "http://localhost:3000",
      "http://localhost.example:3000",
      "http://127.0.0.1:11434",
      "http://127.255.0.1",
      "https://[::1]/rpc",
      "https://[::]/rpc",
      "http://0.0.0.0",
    ]) {
      expect(isPublicHttpUrl(u)).toBe(false);
    }
  });

  it("拒绝私网/链路本地/CGNAT", () => {
    for (const u of [
      "http://10.1.2.3",
      "http://172.16.0.9",
      "http://172.31.255.255",
      "http://192.168.1.5:8000",
      "http://169.254.10.10",
      "http://100.64.0.1",
      "https://[fe80::1]/rpc",
      "https://[fd00::1]/rpc",
      "https://[::ffff:127.0.0.1]/rpc",
    ]) {
      expect(isPublicHttpUrl(u)).toBe(false);
    }
  });

  it("拒绝 .local 保留后缀；公网边界放行", () => {
    expect(isPublicHttpUrl("http://printer.local/rpc")).toBe(false);
    expect(isPublicHttpUrl("http://172.32.0.1")).toBe(true); // 172.32/12 之外 → 公网
    expect(isPublicHttpUrl("http://8.8.8.8")).toBe(true);
    expect(isPublicHttpUrl("http://100.128.0.1")).toBe(true); // 100.64/10 之外
    expect(assertPublicHttpUrl("https://mcp.example.com").hostname).toBe("mcp.example.com");
  });
});

// ============================================================
//  JSON-RPC 客户端 × Inline 传输
// ============================================================

describe("McpClient × InlineTransport", () => {
  const fs = new MemoryFilesystem({ "a.ts": "export const A = 1;\n" });
  const client = new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(fs)));

  it("initialize 握手返回服务端信息", async () => {
    const info = await client.initialize();
    expect(info.name).toBe("filesystem");
    expect(info.version).toBe("1.0.0");
  });

  it("listTools 返回工具定义", async () => {
    const tools = await client.listTools();
    expect([...tools.map((t) => t.name)].sort()).toEqual(["fs_list", "fs_read", "fs_write"]);
  });

  it("callTool 读/写/列文件", async () => {
    const read = await client.callTool("fs_read", { path: "a.ts" });
    expect(read.isError).toBe(false);
    expect(read.content).toContain("export const A");

    const write = await client.callTool("fs_write", { path: "b.ts", content: "x" });
    expect(write.isError).toBe(false);

    const list = await client.callTool("fs_list", {});
    expect(list.content).toContain("b.ts");
  });

  it("未知文件 → isError=true；未知工具 → isError 结果（非协议层错误）", async () => {
    const miss = await client.callTool("fs_read", { path: "nope.ts" });
    expect(miss.isError).toBe(true);
    const unknown = await client.callTool("fs_hack", {});
    expect(unknown.isError).toBe(true);
    expect(unknown.content).toContain("未知工具");
  });

  it("describe 传输为 inline://<server>", () => {
    expect(client.describeTransport()).toBe("inline://filesystem");
  });
});

// ============================================================
//  terminal 内置服务器
// ============================================================

describe("terminal MCP 服务器", () => {
  const client = new McpClient("terminal", createInlineTransport(createTerminalMcpServer(createSimulatedExecutor({ files: new Map([["x.ts", "1"]]) }))));

  it("白名单命令执行成功", async () => {
    const r = await client.callTool("terminal_run", { cmd: "pnpm", args: ["build"] });
    expect(r.isError).toBe(false);
    expect(r.content).toContain("build");
  });

  it("拦截命令 → isError=true 且内容带 [拦截]", async () => {
    const r = await client.callTool("terminal_run", { cmd: "rm", args: ["-rf", "/"] });
    expect(r.isError).toBe(true);
    expect(r.content).toContain("[拦截]");
  });
});

// ============================================================
//  注册表：命名空间调用 + 审计环
// ============================================================

describe("McpRegistry", () => {
  it("命名空间工具枚举与调用 + 审计记录", async () => {
    const reg = new McpRegistry();
    reg.register(new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(new MemoryFilesystem({ "f.ts": "ok" })))));
    reg.register(new McpClient("terminal", createInlineTransport(createTerminalMcpServer(createSimulatedExecutor({ files: new Map() })))));

    const tools = await reg.listTools();
    const ids = tools.map((t) => t.id);
    expect(ids).toContain("filesystem:fs_read");
    expect(ids).toContain("terminal:terminal_run");

    const r = await reg.call("filesystem:fs_read", { path: "f.ts" });
    expect(r.ok).toBe(true);
    expect(r.content).toContain("ok");

    const audit = reg.getAudit();
    expect(audit).toHaveLength(1);
    expect(audit[0].tool).toBe("filesystem:fs_read");
    expect(audit[0].ok).toBe(true);
    expect(audit[0].transport).toBe("inline://filesystem");
  });

  it("未注册服务器/非法 id → 失败且不入审计之外的副作用", async () => {
    const reg = new McpRegistry();
    const bad = await reg.call("ghost:tool", {});
    expect(bad.ok).toBe(false);
    expect(bad.content).toContain("未注册");
    const malformed = await reg.call("nocolon", {});
    expect(malformed.ok).toBe(false);
  });

  it("审计环封顶 100 条", async () => {
    const reg = new McpRegistry();
    reg.register(new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(new MemoryFilesystem({ "f.ts": "ok" })))));
    for (let i = 0; i < 105; i++) {
      await reg.call("filesystem:fs_read", { path: "f.ts" });
    }
    expect(reg.getAudit()).toHaveLength(100);
  });
});

// ============================================================
//  Runner tool 步骤（AgentPanel 工具调用位）
// ============================================================

describe("AgentRunner × MCP tool 步骤", () => {
  const noopLlm: LlmPort = { available: () => false, complete: async () => "" };

  function toolStepPlanLlm(): LlmPort {
    return {
      available: () => true,
      complete: async () =>
        JSON.stringify({
          steps: [
            { id: "t1", action: "tool", target: "filesystem:fs_list", detail: "列出台账", risk: "low" },
            { id: "t2", action: "tool", target: "terminal:terminal_run", detail: "构建验证", risk: "low", command: { cmd: "pnpm", args: ["build"] } },
          ],
        }),
    };
  }

  function makeRegistry() {
    const reg = new McpRegistry();
    reg.register(new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(new MemoryFilesystem({ "src/a.ts": "x" })))));
    reg.register(new McpClient("terminal", createInlineTransport(createTerminalMcpServer(createSimulatedExecutor({ files: new Map([["src/a.ts", "x"]]) })))));
    return reg;
  }

  it("tool 步骤经注册表执行成功（LLM 计划含 tool 动作）", async () => {
    const runner = new AgentRunner({
      fs: new MemoryFilesystem({ "src/a.ts": "x" }),
      llm: toolStepPlanLlm(),
      executor: createSimulatedExecutor({ files: new Map() }),
      mcp: makeRegistry(),
    });
    const report = await runner.run("用工具列文件并构建");
    expect(report.success).toBe(true);
    const toolSteps = report.steps.filter((s) => s.step.action === "tool");
    expect(toolSteps).toHaveLength(2);
    expect(toolSteps.every((s) => s.status === "success")).toBe(true);
  });

  it("未注入 MCP 层时 tool 步骤失败且原因可见", async () => {
    const runner = new AgentRunner({
      fs: new MemoryFilesystem({}),
      llm: toolStepPlanLlm(),
      executor: createSimulatedExecutor({ files: new Map() }),
    });
    const report = await runner.run("无 MCP 层");
    expect(report.success).toBe(false);
    expect(report.steps.find((s) => s.step.action === "tool")?.output).toContain("MCP 工具层未注入");
  });

  it("服务器未注册 → 失败；非法 target 被安全闸降级 verify", async () => {
    const runner = new AgentRunner({
      fs: new MemoryFilesystem({}),
      llm: {
        available: () => true,
        complete: async () =>
          JSON.stringify({
            steps: [
              { id: "g1", action: "tool", target: "ghost:tool", detail: "未注册服务器", risk: "low" },
              { id: "g2", action: "tool", target: "malformed", detail: "非法 target", risk: "low" },
            ],
          }),
      },
      executor: createSimulatedExecutor({ files: new Map() }),
      mcp: makeRegistry(),
    });
    const report = await runner.run("异常 tool 步骤");
    const g1 = report.steps.find((s) => s.step.id === "g1");
    expect(g1?.status).toBe("failed");
    expect(g1?.output).toContain("未注册");
    const g2 = report.steps.find((s) => s.step.id === "g2");
    expect(g2?.step.action).toBe("verify");
  });

  it("tool 失败自动重试 ≤3 次后失败（自愈通道）", async () => {
    const reg = new McpRegistry();
    reg.register(new McpClient("filesystem", createInlineTransport(createFilesystemMcpServer(new MemoryFilesystem()))));
    const runner = new AgentRunner({
      fs: new MemoryFilesystem({}),
      llm: {
        available: () => true,
        complete: async () =>
          JSON.stringify({ steps: [{ id: "bad", action: "tool", target: "filesystem:fs_read", detail: "读不存在文件", risk: "low" }] }),
      },
      executor: createSimulatedExecutor({ files: new Map() }),
      mcp: reg,
    });
    const r2 = await runner.run("读取不存在文件");
    const bad = r2.steps.find((s) => s.step.id === "bad");
    expect(bad?.attempts).toBe(3);
    expect(bad?.status).toBe("failed");
  });
});
