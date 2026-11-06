/**
 * @file: RbacPolicyPage.tsx
 * @description: YYC³ Monitor · RBAC 策略导入页 —— admin 导出 → 本应用一键导入（预览差异/导出/重置）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [monitor], [rbac], [import], [admin]
 * @trace_id: YYC3-monitor-rbac-import-20261007-001
 *
 * @brief: 消费 rbac-slice 的 previewImport/importPolicy/exportPolicy/resetPolicy（只消费不修改语义）
 */

import { useMemo, useState } from "react";
import { ShieldCheck, Download, Upload, RotateCcw, FileJson } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/shallow";
import { GlassCard } from "../shared/GlassCard";
import { useRbacSlice } from "../../store/slices/rbac-slice";
import type { PolicyDiffEntry } from "../../lib/rbac/engine";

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

/** 导出文件名（应用域命名，与 admin 导出家族命名区分） */
const EXPORT_FILENAME = "yyc3-monitor-rbac-policy.json";

/** diff 明细最多展示条数（超出部分以计数提示） */
const DIFF_PREVIEW_LIMIT = 8;

interface PreviewResult {
  ok: boolean;
  errors: string[];
  diff: PolicyDiffEntry[];
}

export function RbacPolicyPage() {
  const { policy, exportPolicy, previewImport, importPolicy, resetPolicy } = useRbacSlice(
    useShallow((s) => ({
      policy: s.policy,
      exportPolicy: s.exportPolicy,
      previewImport: s.previewImport,
      importPolicy: s.importPolicy,
      resetPolicy: s.resetPolicy,
    })),
  );

  const [importJson, setImportJson] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);

  const diffPreview = useMemo(
    () => (preview?.ok ? preview.diff.slice(0, DIFF_PREVIEW_LIMIT) : []),
    [preview],
  );

  /** 校验预览：不落库，仅计算 ok/errors/diff */
  const handlePreview = () => {
    const result = previewImport(importJson);
    setPreview(result);
    if (!result.ok) {
      toast.error(result.errors[0] ?? "策略校验失败", { style: toastErrorStyle });
      return;
    }
    toast.success(`校验通过，差异 ${result.diff.length} 项，确认后落库`, { style: toastStyle });
  };

  /** 确认导入：仅在预览通过后可用（未预览/预览失败时禁用） */
  const handleConfirm = () => {
    const errors = importPolicy(importJson, "current-user");
    if (errors) {
      toast.error(errors[0], { style: toastErrorStyle });
      return;
    }
    setImportJson("");
    setPreview(null);
    toast.success("RBAC 策略已导入本应用并生效", { style: toastStyle });
  };

  /** 导出本应用当前策略为 JSON 文件（Blob 下载） */
  const handleExport = () => {
    try {
      const json = exportPolicy();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = EXPORT_FILENAME;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`已导出 ${EXPORT_FILENAME}`, { style: toastStyle });
    } catch {
      toast.error("导出失败", { style: toastErrorStyle });
    }
  };

  /** 重置默认：二次确认后恢复出厂策略 */
  const handleReset = () => {
    if (!window.confirm("确认重置为默认 RBAC 策略？当前自定义授权将被覆盖。")) { return; }
    resetPolicy("current-user");
    setPreview(null);
    toast.success("已重置为默认策略", { style: toastStyle });
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1400px] mx-auto" data-testid="rbac-policy-page">
      {/* ── 头部 ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.15)]">
            <ShieldCheck className="w-5 h-5 text-[#ff3366]" />
          </div>
          <div>
            <h2 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem" }}>RBAC 策略导入</h2>
            <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.72rem" }}>
              从 YYC³ Admin 导出策略 JSON，粘贴后一键导入本应用（Schema v1 家族同构）
            </p>
          </div>
        </div>
      </div>

      {/* ── 当前策略摘要卡 ── */}
      <GlassCard className="p-4" data-testid="rbac-summary">
        <div className="flex items-center gap-2 mb-3">
          <FileJson className="w-4 h-4 text-[rgba(0,212,255,0.5)]" />
          <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>当前策略摘要</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)]">
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>版本</p>
            <p className="text-[#00d4ff] font-mono" style={{ fontSize: "0.78rem" }} data-testid="rbac-summary-version">{policy.version}</p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)]">
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>角色数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.78rem" }} data-testid="rbac-summary-roles">{policy.roles.length}</p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)]">
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>路由数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.78rem" }} data-testid="rbac-summary-routes">{policy.routes.length}</p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)]">
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>命令数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.78rem" }} data-testid="rbac-summary-commands">{policy.commands.length}</p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)]">
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>最后更新时间</p>
            <p className="text-[rgba(224,240,255,0.7)] font-mono" style={{ fontSize: "0.7rem" }} data-testid="rbac-summary-updated">
              {policy.updatedAt.slice(0, 19).replace("T", " ")}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* ── 导入区 ── */}
      <GlassCard className="p-4" data-testid="rbac-import-panel">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>导入策略 JSON</h3>
          <span className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.68rem" }}>
            先校验预览差异，确认后落库
          </span>
        </div>
        <textarea
          data-testid="rbac-import-textarea"
          value={importJson}
          onChange={(e) => { setImportJson(e.target.value); setPreview(null); }}
          placeholder='{"version":"1.0.0","family":"yyc3",...}'
          className="w-full h-44 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] resize-none focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
          style={{ fontSize: "0.7rem", fontFamily: "monospace" }}
        />

        {/* 预览结果：校验错误 / 差异明细 */}
        {preview !== null && !preview.ok && (
          <div data-testid="rbac-import-errors" className="mt-3 p-3 rounded-xl bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.2)]">
            <p className="text-[#ff3366] mb-1.5" style={{ fontSize: "0.72rem" }}>
              校验失败（{preview.errors.length} 项错误）：
            </p>
            {preview.errors.slice(0, DIFF_PREVIEW_LIMIT).map((err, i) => (
              <p key={i} className="text-[rgba(255,51,102,0.75)]" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>
                · {err}
              </p>
            ))}
          </div>
        )}
        {preview !== null && preview.ok && (
          <div data-testid="rbac-import-diff" className="mt-3 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,255,136,0.15)] max-h-56 overflow-y-auto">
            <p className="text-[#00ff88] mb-2" style={{ fontSize: "0.72rem" }}>
              校验通过 · 差异 {preview.diff.length} 项{preview.diff.length > DIFF_PREVIEW_LIMIT ? `（仅展示前 ${DIFF_PREVIEW_LIMIT} 条）` : ""}：
            </p>
            {preview.diff.length === 0 ? (
              <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.68rem" }}>与当前策略无差异</p>
            ) : (
              diffPreview.map((d, i) => (
                <div key={`${d.roleId}-${d.key}-${i}`} className="flex items-center gap-2" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>
                  <span className="text-[rgba(0,212,255,0.4)]">{d.roleId}</span>
                  <span className="text-[#e0f0ff]">{d.kind}:{d.key}</span>
                  <span className={d.after ? "text-[#00ff88]" : "text-[#ff3366]"}>
                    {d.before ? "✓→✗" : "✗→✓"}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 mt-3">
          <button
            data-testid="rbac-import-preview"
            onClick={handlePreview}
            disabled={importJson.trim().length === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.18)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <FileJson className="w-3.5 h-3.5" /> 校验预览
          </button>
          <button
            data-testid="rbac-import-confirm"
            onClick={handleConfirm}
            disabled={preview === null || !preview.ok}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[rgba(0,255,136,0.12)] border border-[rgba(0,255,136,0.3)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.2)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <Upload className="w-3.5 h-3.5" /> 确认导入
          </button>
        </div>
      </GlassCard>

      {/* ── 导出 / 重置 ── */}
      <GlassCard className="p-4" data-testid="rbac-maintenance">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>维护操作</h3>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.68rem" }}>
              导出本应用策略回传 Admin 汇总，或恢复出厂默认授权矩阵
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              data-testid="rbac-export"
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(0,255,136,0.08)] border border-[rgba(0,255,136,0.2)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.15)] transition-all"
              style={{ fontSize: "0.72rem" }}
            >
              <Download className="w-3.5 h-3.5" /> 导出本应用策略
            </button>
            <button
              data-testid="rbac-reset"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.2)] text-[#ff3366] hover:bg-[rgba(255,51,102,0.12)] transition-all"
              style={{ fontSize: "0.72rem" }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> 重置默认
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
