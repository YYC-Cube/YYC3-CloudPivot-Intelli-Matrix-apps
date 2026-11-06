/**
 * @file: RbacCenter.tsx
 * @description: YYC³ Admin · RBAC 治理中心 —— 角色×路由矩阵 + 命令白名单 + 导入导出/差异预览/变更历史
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [admin], [rbac], [governance]
 * @trace_id: YYC3-admin-rbac-20261007-006
 */

import React, { useMemo, useState } from "react";
import { ShieldCheck, Download, Upload, RotateCcw, History, X } from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "../shared/GlassCard";
import { useRbacSlice } from "../../store/slices/rbac-slice";
import {
  canAccessRoute,
  canRunCommand,
  commandRisk,
  mapAuthRoleToRbacRole,
  type PolicyDiffEntry,
} from "../../lib/rbac/engine";
import { useShallow } from "zustand/shallow";

const toastStyle = {
  background: "rgba(8, 25, 55, 0.95)",
  border: "1px solid rgba(0, 255, 136, 0.3)",
  color: "#e0f0ff",
};
const toastErrorStyle = {
  background: "rgba(8, 25, 55, 0.95)",
  border: "1px solid rgba(255, 51, 102, 0.3)",
  color: "#e0f0ff",
};

const RISK_COLOR: Record<string, string> = {
  low: "#00ff88",
  mid: "#ffcc00",
  high: "#ff3366",
};

export function RbacCenter() {
  const { policy, history, toggleRoleRoute, toggleRoleCommand, exportPolicy, previewImport, importPolicy, resetPolicy } =
    useRbacSlice(
      useShallow((s) => ({
        policy: s.policy,
        history: s.history,
        toggleRoleRoute: s.toggleRoleRoute,
        toggleRoleCommand: s.toggleRoleCommand,
        exportPolicy: s.exportPolicy,
        previewImport: s.previewImport,
        importPolicy: s.importPolicy,
        resetPolicy: s.resetPolicy,
      })),
    );

  const [selectedRoleId, setSelectedRoleId] = useState(policy.roles[0]?.id ?? "super-admin");
  const [tab, setTab] = useState<"matrix" | "commands" | "history">("matrix");
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [pendingDiff, setPendingDiff] = useState<PolicyDiffEntry[] | null>(null);

  const selectedRole = useMemo(
    () => policy.roles.find((r) => r.id === selectedRoleId) ?? policy.roles[0],
    [policy.roles, selectedRoleId],
  );

  const handleExport = () => {
    const json = exportPolicy();
    try {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yyc3-rbac-policy-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("策略已导出（七应用共享 schema v1）", { style: toastStyle });
    } catch {
      toast.error("导出失败", { style: toastErrorStyle });
    }
  };

  const handlePreviewImport = () => {
    const result = previewImport(importJson);
    if (!result.ok) {
      setPendingDiff(null);
      toast.error(result.errors[0] ?? "策略校验失败", { style: toastErrorStyle });
      return;
    }
    setPendingDiff(result.diff);
    toast.success(`校验通过，差异 ${result.diff.length} 项，确认后落库`, { style: toastStyle });
  };

  const handleConfirmImport = () => {
    const errors = importPolicy(importJson, "current-user");
    if (errors) {
      toast.error(errors[0], { style: toastErrorStyle });
      return;
    }
    setShowImport(false);
    setImportJson("");
    setPendingDiff(null);
    toast.success("RBAC 策略已导入并生效", { style: toastStyle });
  };

  const handleReset = () => {
    resetPolicy("current-user");
    toast.success("已重置为默认策略", { style: toastStyle });
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1400px] mx-auto" data-testid="rbac-center">
      {/* 头部 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.15)]">
            <ShieldCheck className="w-5 h-5 text-[#ff3366]" />
          </div>
          <div>
            <h2 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem" }}>RBAC 治理中心</h2>
            <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.72rem" }}>
              角色→路由/命令白名单矩阵 · 共享 Schema v{policy.version} · 七应用家族级
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            data-testid="rbac-export-btn"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(0,255,136,0.08)] border border-[rgba(0,255,136,0.2)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.15)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <Download className="w-3.5 h-3.5" /> 导出
          </button>
          <button
            data-testid="rbac-import-btn"
            onClick={() => { setShowImport(true); setPendingDiff(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.2)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.15)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <Upload className="w-3.5 h-3.5" /> 导入
          </button>
          <button
            data-testid="rbac-reset-btn"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.2)] text-[#ff3366] hover:bg-[rgba(255,51,102,0.12)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> 重置
          </button>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[rgba(4,10,22,0.6)] border border-[rgba(0,180,255,0.08)] w-fit">
        {([
          ["matrix", "路由矩阵"],
          ["commands", "命令白名单"],
          ["history", `变更历史 (${history.length})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            data-testid={`rbac-tab-${id}`}
            onClick={() => setTab(id)}
            className={`px-4 py-1.5 rounded-lg transition-all ${tab === id
              ? "bg-[rgba(0,212,255,0.12)] text-[#00d4ff]"
              : "text-[rgba(0,212,255,0.35)] hover:text-[rgba(0,212,255,0.6)]"}`}
            style={{ fontSize: "0.72rem" }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 路由矩阵 */}
      {tab === "matrix" && (
        <GlassCard className="p-4 overflow-x-auto" data-testid="rbac-matrix">
          <table className="w-full border-collapse" data-testid="rbac-matrix-table">
            <thead>
              <tr>
                <th className="text-left text-[rgba(0,212,255,0.5)] pb-2 pr-4 sticky left-0 bg-[#050d1c]" style={{ fontSize: "0.68rem", minWidth: 120 }}>路由</th>
                {policy.roles.map((role) => (
                  <th key={role.id} className="pb-2 px-2" style={{ fontSize: "0.64rem" }}>
                    <button
                      data-testid={`rbac-role-${role.id}`}
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`mx-auto block px-2 py-1 rounded-md transition-all ${role.id === selectedRoleId ? "text-[#00d4ff] bg-[rgba(0,212,255,0.1)]" : "text-[rgba(224,240,255,0.55)] hover:text-[#e0f0ff]"}`}
                      style={{ writingMode: "vertical-rl", maxHeight: 92, letterSpacing: "0.1em" }}
                      title={role.description}
                    >
                      {role.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {policy.routes.map((route) => (
                <tr key={route.path} className="border-t border-[rgba(0,180,255,0.06)]">
                  <td className="py-1.5 pr-4 sticky left-0 bg-[#050d1c]">
                    <span className="text-[#e0f0ff]" style={{ fontSize: "0.7rem" }}>{route.label}</span>
                    <span className="ml-2 text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.62rem", fontFamily: "monospace" }}>{route.path}</span>
                  </td>
                  {policy.roles.map((role) => {
                    const allowed = canAccessRoute(policy, role.id, route.path);
                    return (
                      <td key={role.id} className="text-center py-1.5 px-2">
                        <button
                          data-testid={`rbac-cell-${role.id}-${route.path}`}
                          aria-label={`${role.name} 访问 ${route.label}`}
                          aria-pressed={allowed}
                          onClick={() => toggleRoleRoute(role.id, route.path)}
                          className={`w-5 h-5 rounded-md border transition-all ${allowed
                            ? "bg-[rgba(0,255,136,0.15)] border-[rgba(0,255,136,0.4)] text-[#00ff88]"
                            : "bg-transparent border-[rgba(0,212,255,0.12)] text-transparent hover:border-[rgba(0,212,255,0.3)]"}`}
                          style={{ fontSize: "0.6rem" }}
                        >
                          ✓
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}

      {/* 命令白名单 */}
      {tab === "commands" && selectedRole && (
        <GlassCard className="p-4" data-testid="rbac-commands">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>
              {selectedRole.name} · 命令白名单
            </h3>
            <span className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.68rem" }}>
              点击切换授权 · 风险等级标注
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {policy.commands.map((cmd) => {
              const allowed = canRunCommand(policy, selectedRole.id, cmd.key);
              const risk = commandRisk(policy, cmd.key);
              return (
                <button
                  key={cmd.key}
                  data-testid={`rbac-cmd-${selectedRole.id}-${cmd.key}`}
                  onClick={() => toggleRoleCommand(selectedRole.id, cmd.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all ${allowed
                    ? "bg-[rgba(0,255,136,0.1)] border-[rgba(0,255,136,0.35)] text-[#e0f0ff]"
                    : "bg-transparent border-[rgba(0,212,255,0.12)] text-[rgba(224,240,255,0.35)] hover:border-[rgba(0,212,255,0.3)]"}`}
                  style={{ fontSize: "0.68rem", fontFamily: "monospace" }}
                  title={`风险: ${risk}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: allowed ? RISK_COLOR[risk] : "rgba(0,212,255,0.15)" }} />
                  {cmd.key}
                </button>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* 变更历史 */}
      {tab === "history" && (
        <GlassCard className="p-4" data-testid="rbac-history">
          <div className="flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-[rgba(0,212,255,0.5)]" />
            <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>变更历史（最近 50 条）</h3>
          </div>
          {history.length === 0 ? (
            <p className="text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.72rem" }}>暂无变更记录</p>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
              {history.map((h, i) => (
                <div key={`${h.at}-${i}`} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.05)]">
                  <div>
                    <span className="text-[#e0f0ff]" style={{ fontSize: "0.72rem" }}>{h.summary}</span>
                    <span className="ml-2 text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.64rem" }}>操作者: {h.actor}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#ffcc00]" style={{ fontSize: "0.64rem" }}>{h.diffCount} 项变更</span>
                    <span className="text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.62rem", fontFamily: "monospace" }}>{h.at.slice(0, 19).replace("T", " ")}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* 导入弹层 */}
      {showImport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" data-testid="rbac-import-modal">
          <div className="w-[560px] max-w-[92vw] max-h-[80vh] overflow-y-auto rounded-2xl border border-[rgba(0,180,255,0.15)] bg-[#050d1c] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.9rem" }}>导入 RBAC 策略（先预览差异，确认后落库）</h3>
              <button data-testid="rbac-import-close" onClick={() => setShowImport(false)} className="text-[rgba(0,212,255,0.4)] hover:text-[#00d4ff]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              data-testid="rbac-import-textarea"
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder='{"version":"1.0.0","family":"yyc3",...}'
              className="w-full h-40 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] resize-none focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
              style={{ fontSize: "0.7rem", fontFamily: "monospace" }}
            />
            {pendingDiff !== null && (
              <div data-testid="rbac-import-diff" className="p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,255,136,0.15)] max-h-48 overflow-y-auto">
                <p className="text-[#00ff88] mb-2" style={{ fontSize: "0.72rem" }}>差异 {pendingDiff.length} 项：</p>
                {pendingDiff.length === 0 ? (
                  <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.68rem" }}>与当前策略无差异</p>
                ) : (
                  pendingDiff.map((d, i) => (
                    <div key={i} className="flex items-center gap-2" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>
                      <span className="text-[rgba(0,212,255,0.4)]">{d.roleId}</span>
                      <span className="text-[#e0f0ff]">{d.key}</span>
                      <span className={d.after ? "text-[#00ff88]" : "text-[#ff3366]"}>
                        {d.before ? "✓→✗" : "✗→✓"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button data-testid="rbac-import-preview" onClick={handlePreviewImport} className="px-4 py-1.5 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.18)]" style={{ fontSize: "0.72rem" }}>
                预览差异
              </button>
              <button data-testid="rbac-import-confirm" onClick={handleConfirmImport} disabled={pendingDiff === null} className="px-4 py-1.5 rounded-lg bg-[rgba(0,255,136,0.12)] border border-[rgba(0,255,136,0.3)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.2)] disabled:opacity-40 disabled:cursor-not-allowed" style={{ fontSize: "0.72rem" }}>
                确认导入
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 供 Sidebar 判定当前会话角色的辅助导出（复用 engine 映射）
export { mapAuthRoleToRbacRole };
