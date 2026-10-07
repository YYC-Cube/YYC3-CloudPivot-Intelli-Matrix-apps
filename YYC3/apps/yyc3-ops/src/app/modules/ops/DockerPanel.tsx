/**
 * @file: DockerPanel.tsx
 * @description: YYC³ Ops · Docker 只读观测面板 —— 容器列表/详情摘要双 Tab，写操作拦截演示（E1 观测面）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ops], [docker], [observer], [component]
 * @trace_id: YYC3-ops-docker-page-20261007-001
 *
 * @brief: 只读 Docker 观测面板：真实执行走 Electron SHELL 桥（electronAPI.shell.execute），
 *         浏览器/无桥环境回退样例快照（SAMPLE_PS_OUTPUT / SAMPLE_INSPECT_JSON）并显示「模拟数据」徽标。
 *         全部命令经由 buildDockerCommand 白名单构造，写操作（rm/stop/…）直接抛错并在界面上展示拦截提示。
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Container, PlayCircle, RefreshCw, ShieldCheck, StopCircle } from "lucide-react";
import { GlassCard } from "../shared/GlassCard";
import {
  buildDockerCommand,
  parseDockerInspect,
  parseDockerPs,
  SAMPLE_INSPECT_JSON,
  SAMPLE_PS_OUTPUT,
  type DockerContainerView,
  type DockerInspectSummary,
} from "../../lib/docker-observer";

// ============================================================
//  Electron SHELL 桥（只读执行通道；无桥时回退样例快照）
// ============================================================

/** Electron 预注入桥的最小形状 —— 只声明本面板用到的 shell.execute */
interface ElectronShellBridge {
  shell?: {
    execute?: (cmd: string, args?: string[]) => Promise<string>;
  };
}

/** 读取全局 Electron 桥的 shell.execute（不存在/非函数返回 null） */
function resolveShellExecute(): ((cmd: string, args?: string[]) => Promise<string>) | null {
  const bridge = (globalThis as unknown as { electronAPI?: ElectronShellBridge }).electronAPI;
  const execute = bridge?.shell?.execute;
  return typeof execute === "function" ? execute : null;
}

// ============================================================
//  面板 Tab 定义
// ============================================================

type DockerTab = "list" | "inspect";

const TABS: Array<{ id: DockerTab; label: string }> = [
  { id: "list", label: "容器列表" },
  { id: "inspect", label: "详情" },
];

// ============================================================
//  组件
// ============================================================

export function DockerPanel() {
  const [tab, setTab] = useState<DockerTab>("list");
  const [containers, setContainers] = useState<DockerContainerView[]>([]);
  const [isMock, setIsMock] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);

  // 详情 Tab 状态：选中容器 → inspect 摘要
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [inspectSummary, setInspectSummary] = useState<DockerInspectSummary | null>(null);

  // 只读拦截演示：挂载时尝试构造一次写操作命令，捕获其抛错展示
  const [writeBlockedMsg, setWriteBlockedMsg] = useState<string>("");
  const writeBlockedProbeRef = useRef(false);

  useEffect(() => {
    // 「观测面只读 · 写操作已拦截」——构造 docker rm 即被命令白名单抛错拒绝
    if (writeBlockedProbeRef.current) { return; }
    writeBlockedProbeRef.current = true;
    try {
      buildDockerCommand({ op: "rm" } as never);
      setWriteBlockedMsg("");
    } catch (err) {
      setWriteBlockedMsg(err instanceof Error ? err.message : String(err));
    }
  }, []);

  /** 扫描容器：白名单构造 docker ps → 桥执行；无桥回退样例快照 */
  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      const plan = buildDockerCommand({ op: "ps" });
      const execute = resolveShellExecute();
      if (execute) {
        // 真实通道：Electron SHELL 桥执行只读命令
        const output = await execute(plan.cmd, plan.args);
        setIsMock(false);
        setContainers(parseDockerPs(output));
      } else {
        // 演示通道：浏览器环境无桥，回退样例快照
        setIsMock(true);
        setContainers(parseDockerPs(SAMPLE_PS_OUTPUT));
      }
      setHasScanned(true);
    } finally {
      setScanning(false);
    }
  }, []);

  /** 查看容器详情：白名单构造 docker inspect → 桥执行；无桥回退样例快照 */
  const openInspect = useCallback(async (name: string) => {
    setSelectedName(name);
    setTab("inspect");
    setInspectSummary(null);
    try {
      const plan = buildDockerCommand({ op: "inspect", target: name });
      const execute = resolveShellExecute();
      if (execute) {
        const output = await execute(plan.cmd, plan.args);
        setIsMock(false);
        setInspectSummary(parseDockerInspect(output));
      } else {
        setIsMock(true);
        setInspectSummary(parseDockerInspect(SAMPLE_INSPECT_JSON));
      }
    } catch {
      // 目标名不合法等场景：摘要置空即可（命令白名单已拦截）
      setInspectSummary(null);
    }
  }, []);

  return (
    <div className="space-y-4" data-testid="docker-panel">
      {/* ── 标题行 ── */}
      <GlassCard className="p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[rgba(0,212,255,0.12)] flex items-center justify-center">
              <Container className="w-5 h-5 text-[#00d4ff]" />
            </div>
            <div>
              <h3 className="text-[#e0f0ff] font-semibold text-lg">Docker 只读观测面板</h3>
              <p className="text-[rgba(0,212,255,0.5)] text-sm">容器列表与详情快照 · 全部命令走只读白名单</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isMock && (
              <span
                data-testid="docker-mock-badge"
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-[rgba(255,204,0,0.12)] text-[#ffcc00] border border-[rgba(255,204,0,0.3)]"
              >
                模拟数据
              </span>
            )}
            <button
              data-testid="docker-scan-btn"
              onClick={handleScan}
              disabled={scanning}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.18)] transition-all disabled:opacity-50"
              style={{ fontSize: "0.8rem" }}
            >
              <RefreshCw className={`w-4 h-4 ${scanning ? "animate-spin" : ""}`} />
              扫描容器
            </button>
          </div>
        </div>

        {/* 安全说明行：观测面只读 · 写操作已拦截 */}
        <div
          data-testid="docker-write-blocked"
          className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-[rgba(0,255,136,0.06)] border border-[rgba(0,255,136,0.2)] text-[#00ff88]"
          style={{ fontSize: "0.75rem" }}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>观测面只读 · 写操作已拦截</span>
          {writeBlockedMsg && (
            <span className="text-[rgba(0,255,136,0.6)]">（已验证：{writeBlockedMsg}）</span>
          )}
        </div>
      </GlassCard>

      {/* ── Tab 切换 ── */}
      <div className="flex items-center gap-2" role="tablist">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            role="tab"
            data-testid={`docker-tab-${tb.id}`}
            aria-selected={tab === tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-4 py-1.5 rounded-lg border transition-all ${tab === tb.id
              ? "bg-[rgba(0,212,255,0.12)] border-[rgba(0,212,255,0.35)] text-[#00d4ff]"
              : "bg-transparent border-[rgba(0,180,255,0.12)] text-[rgba(0,212,255,0.4)] hover:text-[rgba(0,212,255,0.7)]"
            }`}
            style={{ fontSize: "0.75rem" }}
          >
            {tb.label}
          </button>
        ))}
        {tab === "inspect" && selectedName && (
          <span className="text-[rgba(0,212,255,0.5)]" style={{ fontSize: "0.72rem" }}>
            目标容器：{selectedName}
          </span>
        )}
      </div>

      {/* ── 容器列表 Tab ── */}
      {tab === "list" && (
        <GlassCard className="p-4">
          {!hasScanned ? (
            <div className="text-center py-12">
              <Container className="w-12 h-12 text-[rgba(0,212,255,0.3)] mx-auto mb-3" />
              <p className="text-[rgba(0,212,255,0.5)]">尚未扫描 · 点击「扫描容器」获取容器列表</p>
            </div>
          ) : containers.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[rgba(0,212,255,0.5)]">未发现运行中的容器</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table data-testid="docker-container-table" className="w-full text-left">
                <thead>
                  <tr className="text-[rgba(0,212,255,0.5)] border-b border-[rgba(0,180,255,0.1)]" style={{ fontSize: "0.7rem" }}>
                    <th className="py-2 px-3 font-medium">名称</th>
                    <th className="py-2 px-3 font-medium">镜像</th>
                    <th className="py-2 px-3 font-medium">状态</th>
                    <th className="py-2 px-3 font-medium">端口</th>
                    <th className="py-2 px-3 font-medium">运行态</th>
                    <th className="py-2 px-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {containers.map((c) => (
                    <tr
                      key={c.id}
                      data-testid="docker-container-row"
                      className="border-b border-[rgba(0,180,255,0.05)] hover:bg-[rgba(0,212,255,0.04)] transition-colors"
                    >
                      <td className="py-2 px-3 text-[#e0f0ff]" style={{ fontSize: "0.78rem" }}>{c.name}</td>
                      <td className="py-2 px-3 text-[rgba(0,212,255,0.6)]" style={{ fontSize: "0.72rem" }}>{c.image}</td>
                      <td className="py-2 px-3 text-[rgba(224,240,255,0.7)]" style={{ fontSize: "0.72rem" }}>{c.status}</td>
                      <td className="py-2 px-3 text-[rgba(0,212,255,0.5)]" style={{ fontSize: "0.72rem" }}>{c.ports || "—"}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.running
                            ? "bg-[rgba(0,255,136,0.1)] text-[#00ff88] border border-[rgba(0,255,136,0.3)]"
                            : "bg-[rgba(255,51,54,0.1)] text-[#ff3366] border border-[rgba(255,51,54,0.3)]"
                          }`}
                        >
                          {c.running ? <PlayCircle className="w-3 h-3" /> : <StopCircle className="w-3 h-3" />}
                          {c.running ? "运行中" : "已停止"}
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <button
                          data-testid={`docker-inspect-btn-${c.name}`}
                          onClick={() => openInspect(c.name)}
                          className="px-2.5 py-1 rounded-md bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.2)] text-[rgba(0,212,255,0.8)] hover:bg-[rgba(0,212,255,0.16)] transition-all"
                          style={{ fontSize: "0.7rem" }}
                        >
                          详情
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {/* ── 详情 Tab ── */}
      {tab === "inspect" && (
        <GlassCard className="p-5">
          {!selectedName ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-10 h-10 text-[rgba(0,212,255,0.3)] mx-auto mb-3" />
              <p className="text-[rgba(0,212,255,0.5)]">请先在「容器列表」中选择一个容器</p>
            </div>
          ) : !inspectSummary ? (
            <div className="text-center py-12">
              <p className="text-[rgba(0,212,255,0.5)]">正在获取 {selectedName} 的 inspect 快照…</p>
            </div>
          ) : (
            <div data-testid="docker-inspect-summary" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 运行态 */}
                <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-4 border border-[rgba(0,180,255,0.1)]">
                  <div className="text-[rgba(0,212,255,0.6)] text-sm mb-2">运行态</div>
                  <div className={`font-semibold text-lg ${inspectSummary.running ? "text-[#00ff88]" : "text-[#ff3366]"}`}>
                    {inspectSummary.running ? "运行中" : "已停止"}
                    <span className="ml-2 text-[rgba(224,240,255,0.5)] text-sm font-normal">
                      state: {inspectSummary.state}
                    </span>
                  </div>
                  <div className="mt-1 text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.7rem" }}>
                    {inspectSummary.id} · {inspectSummary.image}
                  </div>
                </div>
                {/* 重启策略 */}
                <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-4 border border-[rgba(0,180,255,0.1)]">
                  <div className="text-[rgba(0,212,255,0.6)] text-sm mb-2">重启策略</div>
                  <div className="text-[#e0f0ff] font-semibold text-lg" data-testid="docker-inspect-restart-policy">
                    {inspectSummary.restartPolicy}
                  </div>
                </div>
              </div>
              {/* 挂载 */}
              <div className="bg-[rgba(0,0,0,0.2)] rounded-xl p-4 border border-[rgba(0,180,255,0.1)]">
                <div className="text-[rgba(0,212,255,0.6)] text-sm mb-2">挂载</div>
                {inspectSummary.mounts.length === 0 ? (
                  <div className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.75rem" }}>无挂载</div>
                ) : (
                  <ul className="space-y-1">
                    {inspectSummary.mounts.map((m, i) => (
                      <li
                        key={`${m}-${i}`}
                        data-testid="docker-inspect-mount"
                        className="text-[rgba(224,240,255,0.75)] font-mono"
                        style={{ fontSize: "0.72rem" }}
                      >
                        {m}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}
