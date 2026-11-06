/**
 * @file: McpMarketPage.tsx
 * @description: E4 MCP 工具市场 —— 内置服务器注册（filesystem/terminal）+ 远端目录（HTTP 传输 + url-guard）+ 工具列表/调用演示 + 审计环
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [e4], [mcp], [market]
 * @trace_id: YYC3-GW-mcp-market-20261007-001
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Blocks, HardDrive, Play, RefreshCw, Server, ShieldCheck, Terminal as TerminalIcon, Trash2,
} from "lucide-react";
import {
  McpClient, McpRegistry, createFilesystemMcpServer, createTerminalMcpServer,
  createHttpTransport, createInlineTransport, assertPublicHttpUrl,
  type RegistryToolEntry, type McpAuditEntry,
} from "../../lib/mcp";

/** 内存 FS 演示件（市场页内置 filesystem 服务器的后端） */
const demoFs = {
  files: new Map<string, string>([
    ["README.md", "# YYC³ Gateway MCP 演示\n\n内置 filesystem 服务器就绪。"],
    ["gw-notes.txt", "自动回退：2min 失败≥5 次。\n步进：5→10→30→50→100。"],
  ]),
  async readFile(path: string) { return this.files.get(path) ?? null; },
  async writeFile(path: string, content: string) { this.files.set(path, content); },
  async listFiles() { return [...this.files.keys()]; },
};

/** 白名单终端演示件（对齐 AGENT_ALLOWED_COMMANDS 语义） */
const ALLOWED = new Set(["pnpm", "npm", "node", "npx", "git"]);
const demoTerminal = async (cmd: string, args: string[]) => {
  const started = Date.now();
  if (!ALLOWED.has(cmd)) {
    return { ok: false, output: `[拦截] 命令 "${cmd}" 不在白名单`, exitCode: -1, blocked: true, durationMs: Date.now() - started };
  }
  const out = `$ ${cmd} ${args.join(" ")}\n（内置演示执行器 · 白名单通过）`;
  return { ok: true, output: out, exitCode: 0, blocked: false, durationMs: Date.now() - started };
};

interface CatalogEntry { name: string; kind: "builtin" | "remote"; desc: string }

export function McpMarketPage() {
  const registry = useMemo(() => new McpRegistry(), []);
  const [tools, setTools] = useState<RegistryToolEntry[]>([]);
  const [audit, setAudit] = useState<McpAuditEntry[]>([]);
  const [remoteUrl, setRemoteUrl] = useState("");
  const [remoteErr, setRemoteErr] = useState("");
  const [callOut, setCallOut] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);

  const refresh = useCallback(async () => {
    try { setTools(await registry.listTools()); } catch { /* 服务器未注册 */ }
    setAudit(registry.getAudit());
  }, [registry]);

  useEffect(() => {
    // 内置两件随挂载注册（Inline 传输 · 零网络）
    const fsServer = createFilesystemMcpServer(demoFs);
    const termServer = createTerminalMcpServer(demoTerminal);
    registry.register(new McpClient("filesystem", createInlineTransport(fsServer)));
    registry.register(new McpClient("terminal", createInlineTransport(termServer)));
    setCatalog([
      { name: "filesystem", kind: "builtin", desc: "读写演示文件库（Inline 传输 · 零网络）" },
      { name: "terminal", kind: "builtin", desc: "白名单命令演示执行器（对齐 agent 白名单）" },
    ]);
    void refresh();
    return () => { registry.unregister("filesystem"); registry.unregister("terminal"); };
  }, [registry, refresh]);

  const addRemote = async () => {
    const url = remoteUrl.trim();
    setRemoteErr("");
    if (!url) { return; }
    if (!/^https?:\/\//.test(url)) { setRemoteErr("仅支持 http/https URL"); return; }
    try {
      assertPublicHttpUrl(url);
    } catch (guardErr) {
      setRemoteErr(`url-guard 拦截：${guardErr instanceof Error ? guardErr.message : String(guardErr)}（仅公网地址）`);
      return;
    }
    const name = `remote-${new URL(url).hostname}`;
    try {
      const client = new McpClient(name, createHttpTransport({ url }));
      await client.initialize();
      registry.register(client);
      setCatalog((prev) => [...prev.filter((c) => c.name !== name), { name, kind: "remote" as const, desc: url }]);
      setRemoteUrl("");
      await refresh();
    } catch (e) {
      setRemoteErr(`连接失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const callDemo = async (entry: RegistryToolEntry) => {
    setCallOut(null);
    try {
      const args = entry.def.inputSchema
        ? Object.fromEntries(Object.keys(entry.def.inputSchema).slice(0, 3).map((k) => [k, "demo"]))
        : {};
      const r = await registry.call(entry.id, args);
      setCallOut(`✅ ${entry.id} → ${r.ok ? "成功" : "失败"}\n${r.content.slice(0, 400)}`);
    } catch (e) {
      setCallOut(`❌ ${e instanceof Error ? e.message : String(e)}`);
    }
    await refresh();
  };

  const removeServer = async (name: string) => {
    registry.unregister(name);
    setCatalog((prev) => prev.filter((c) => c.name !== name));
    await refresh();
  };

  return (
    <div className="p-6 max-w-[1000px] mx-auto" data-testid="gateway-mcp-page">
      {/* 头部 */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">MCP 工具市场</h1>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
          <ShieldCheck className="w-3.5 h-3.5" /> JSON-RPC · Inline/HTTP 双传输 · url-guard 安全闸
        </span>
        <button onClick={() => { void refresh(); }} data-testid="mcp-refresh"
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
          style={{ border: "1px solid rgba(0,180,255,.25)", color: "#00d4ff" }}>
          <RefreshCw className="w-3.5 h-3.5" /> 刷新
        </button>
      </div>

      {/* 服务器目录 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4" data-testid="mcp-catalog">
        {catalog.map((c) => (
          <div key={c.name} data-testid={`mcp-server-${c.name}`}
            className="rounded-xl px-4 py-3 border flex items-center gap-3"
            style={{ borderColor: c.kind === "builtin" ? "#00ff8833" : "#aa55ff33", background: "rgba(6,14,31,.6)" }}>
            {c.kind === "builtin" ? <HardDrive className="w-4 h-4 text-[#00ff88]" /> : <Server className="w-4 h-4 text-[#aa55ff]" />}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white/85">{c.name}</div>
              <div className="text-[10px] text-white/40 truncate">{c.desc}</div>
            </div>
            {c.kind === "remote" && (
              <button onClick={() => { void removeServer(c.name); }} data-testid={`mcp-remove-${c.name}`}
                className="p-1.5 rounded hover:bg-[rgba(255,51,102,.12)]">
                <Trash2 className="w-3.5 h-3.5" style={{ color: "rgba(255,51,102,.6)" }} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* 添加远端 */}
      <div className="flex gap-2 mb-4" data-testid="mcp-add-remote">
        <input value={remoteUrl} onChange={(e) => setRemoteUrl(e.target.value)} placeholder="https://mcp.example.com/sse（公网 MCP 服务器 URL）"
          data-testid="mcp-remote-input"
          className="flex-1 px-4 py-2 rounded-xl bg-[rgba(0,40,80,.3)] border border-[rgba(0,180,255,.15)] text-white/85 text-xs outline-none" />
        <button onClick={() => { void addRemote(); }} data-testid="mcp-remote-add"
          className="px-4 py-2 rounded-xl text-xs"
          style={{ background: "rgba(170,85,255,.15)", color: "#aa55ff", border: "1px solid rgba(170,85,255,.3)" }}>
          接入
        </button>
      </div>
      {remoteErr && <div data-testid="mcp-remote-error" className="mb-3 text-xs" style={{ color: "#ff3366" }}>{remoteErr}</div>}

      {/* 工具列表 */}
      <div data-testid="mcp-tools" className="rounded-xl border border-[#00d4ff22] overflow-hidden">
        <div className="px-4 py-2 text-[10px] uppercase tracking-wide text-white/40 flex items-center gap-2"
          style={{ background: "rgba(0,40,80,.35)" }}>
          <Blocks className="w-3 h-3" /> 工具（{tools.length}） · 服务器 / 工具名 / 描述
        </div>
        {tools.length === 0 && <div className="px-4 py-4 text-xs text-white/35">无工具 — 注册服务器后点刷新</div>}
        {tools.map((t) => (
          <div key={t.id} data-testid={`mcp-tool-${t.id.replace(":", "-")}`}
            className="grid grid-cols-[auto_1fr_auto] gap-3 px-4 py-2 border-t border-[#00d4ff11] items-center">
            {t.server === "terminal" ? <TerminalIcon className="w-3.5 h-3.5 text-[#ffdd00]" /> : <Blocks className="w-3.5 h-3.5 text-[#00d4ff]" />}
            <div className="min-w-0 text-xs">
              <span className="text-white/80 font-semibold">{t.def.name}</span>
              <span className="text-white/30 ml-1.5">{t.server}</span>
              <div className="text-[10px] text-white/40 truncate">{t.def.description}</div>
            </div>
            <button onClick={() => { void callDemo(t); }} data-testid={`mcp-call-${t.id.replace(":", "-")}`}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-[10px]"
              style={{ background: "rgba(0,212,255,.1)", color: "#00d4ff" }}>
              <Play className="w-3 h-3" /> 调用
            </button>
          </div>
        ))}
      </div>

      {/* 调用输出 */}
      {callOut && (
        <pre data-testid="mcp-call-output" className="mt-3 px-4 py-3 rounded-xl text-[10px] whitespace-pre-wrap font-mono"
          style={{ background: "rgba(0,0,0,.3)", border: "1px solid rgba(0,180,255,.15)", color: "rgba(224,240,255,.8)" }}>
          {callOut}
        </pre>
      )}

      {/* 审计环 */}
      <div className="mt-4" data-testid="mcp-audit">
        <div className="text-sm font-semibold text-white/80 mb-2">审计环（100 条 · 与 dev E3 同构）</div>
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {audit.length === 0 && <div className="text-xs text-white/35">暂无调用记录</div>}
          {audit.map((a, i) => (
            <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px]" style={{ background: "rgba(0,0,0,.25)" }}>
              <span style={{ color: a.ok ? "#00ff88" : "#ff3366" }}>{a.ok ? "✓" : "✗"}</span>
              <span className="text-white/70">{a.tool}</span>
              <span className="text-white/30 ml-auto">{new Date(a.at).toLocaleTimeString("zh-CN")}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
