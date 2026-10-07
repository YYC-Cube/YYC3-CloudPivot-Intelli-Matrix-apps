/**
 * @file: RbacPolicyPage.tsx
 * @description: YYC³ AI Assistant · RBAC 策略导入页 —— admin 导出策略 JSON 一键导入（预览差异 → 确认落库）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rbac], [policy-import]
 * @trace_id: YYC3-ai-assistant-rbac-import-20261007-001
 */

import { useMemo, useState } from "react";
import { ShieldCheck, Download, Upload, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/shallow";
import { GlassCard } from "../shared/GlassCard";
import { useRbacSlice } from "../../store/slices/rbac-slice";
import type { PolicyDiffEntry } from "../../lib/rbac/engine";

// toast 配色与全站深蓝玻璃风一致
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

/** 导出文件名（家族同构命名：yyc3-<app>-rbac-policy.json） */
const EXPORT_FILENAME = "yyc3-ai-assistant-rbac-policy.json";

/** 差异明细最多展示条数（超出折叠计数） */
const DIFF_PREVIEW_CAP = 8;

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
  // 预览结果：null=尚未预览；ok=false 时 errors 非空
  const [preview, setPreview] = useState<{ ok: boolean; errors: string[]; diff: PolicyDiffEntry[] } | null>(null);

  // 摘要卡数据（policy 变化时自动刷新）
  const summary = useMemo(
    () => ({
      version: policy.version,
      roleCount: policy.roles.length,
      routeCount: policy.routes.length,
      commandCount: policy.commands.length,
      updatedAt: policy.updatedAt.slice(0, 19).replace("T", " "),
    }),
    [policy],
  );

  // 校验预览：不落库，仅计算 ok/errors/diff
  const handlePreview = () => {
    const result = previewImport(importJson);
    setPreview(result);
    if (!result.ok) {
      toast.error(result.errors[0] ?? "策略校验失败", { style: toastErrorStyle });
      return;
    }
    toast.success(`校验通过，差异 ${result.diff.length} 项，确认后落库`, { style: toastStyle });
  };

  // 确认导入：仅在预览通过后可用
  const handleConfirm = () => {
    const errors = importPolicy(importJson, "current-user");
    if (errors) {
      toast.error(errors[0] ?? "导入失败", { style: toastErrorStyle });
      return;
    }
    setImportJson("");
    setPreview(null);
    toast.success("RBAC 策略已导入并生效", { style: toastStyle });
  };

  // 导出本应用策略：Blob 下载（与 admin 导出格式同构）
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
      toast.success("策略已导出（Schema v1 家族同构）", { style: toastStyle });
    } catch {
      toast.error("导出失败", { style: toastErrorStyle });
    }
  };

  // 重置为默认策略
  const handleReset = () => {
    resetPolicy("current-user");
    setPreview(null);
    toast.success("已重置为默认策略", { style: toastStyle });
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1200px] mx-auto" data-testid="rbac-policy-page">
      {/* ── 头部 ── */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.15)]">
          <ShieldCheck className="w-5 h-5 text-[#ff3366]" />
        </div>
        <div>
          <h2 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem" }}>RBAC 策略导入</h2>
          <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.72rem" }}>
            从 YYC³ Admin 导出策略 JSON，粘贴后一键导入本应用（Schema v{policy.version} 家族同构）
          </p>
        </div>
      </div>

      {/* ── 当前策略摘要卡 ── */}
      <GlassCard className="p-4" data-testid="rbac-summary">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <div>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>Schema 版本</p>
            <p className="text-[#00d4ff]" style={{ fontSize: "0.85rem", fontFamily: "monospace" }}>{summary.version}</p>
          </div>
          <div>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>角色数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>{summary.roleCount}</p>
          </div>
          <div>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>路由数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>{summary.routeCount}</p>
          </div>
          <div>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>命令数</p>
            <p className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>{summary.commandCount}</p>
          </div>
          <div>
            <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.62rem" }}>最后更新</p>
            <p className="text-[rgba(224,240,255,0.7)]" style={{ fontSize: "0.78rem", fontFamily: "monospace" }}>{summary.updatedAt}</p>
          </div>
        </div>
      </GlassCard>

      {/* ── 导入区 ── */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-[rgba(0,212,255,0.5)]" />
          <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>导入策略（先校验预览，确认后落库）</h3>
        </div>
        <textarea
          data-testid="rbac-import-textarea"
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
          placeholder='{"version":"1.0.0","family":"yyc3",...}'
          className="w-full h-44 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] resize-none focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
          style={{ fontSize: "0.7rem", fontFamily: "monospace" }}
        />
        {/* 预览结果：错误列表 / 差异明细（前 8 条 roleId+key+方向） */}
        {preview && !preview.ok && (
          <div data-testid="rbac-import-error" className="p-3 rounded-xl bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.2)]">
            <p className="text-[#ff3366] mb-1" style={{ fontSize: "0.72rem" }}>校验失败（{preview.errors.length} 项错误）：</p>
            {preview.errors.slice(0, DIFF_PREVIEW_CAP).map((e, i) => (
              <p key={i} className="text-[rgba(255,51,102,0.8)]" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>· {e}</p>
            ))}
          </div>
        )}
        {preview && preview.ok && (
          <div data-testid="rbac-import-diff" className="p-3 rounded-xl bg-[rgba(0,255,136,0.05)] border border-[rgba(0,255,136,0.15)] max-h-52 overflow-y-auto">
            <p className="text-[#00ff88] mb-2" style={{ fontSize: "0.72rem" }}>
              校验通过 · 差异 {preview.diff.length} 项{preview.diff.length > DIFF_PREVIEW_CAP ? `（展示前 ${DIFF_PREVIEW_CAP} 条）` : ""}：
            </p>
            {preview.diff.length === 0 ? (
              <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.68rem" }}>与当前策略无差异</p>
            ) : (
              preview.diff.slice(0, DIFF_PREVIEW_CAP).map((d, i) => (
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
        <div className="flex flex-wrap justify-end gap-2">
          <button
            data-testid="rbac-import-preview"
            onClick={handlePreview}
            disabled={!importJson.trim()}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.18)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            校验预览
          </button>
          <button
            data-testid="rbac-import-confirm"
            onClick={handleConfirm}
            disabled={!preview || !preview.ok}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[rgba(0,255,136,0.12)] border border-[rgba(0,255,136,0.3)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.2)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            确认导入
          </button>
        </div>
      </GlassCard>

      {/* ── 导出 / 重置 ── */}
      <div className="flex flex-wrap gap-2">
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
  );
}
