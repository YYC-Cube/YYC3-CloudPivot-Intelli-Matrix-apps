/**
 * @file: ConfigGitCard.tsx
 * @description: E1 配置 Git 化治理卡片 —— 快照提交/历史/双快照 diff/YAML 导出导入（配置三中心共用）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [admin], [config], [git], [component]
 * @trace_id: YYC3-admin-config-git-ui-20261007-001
 */

import { useMemo, useState } from "react";
import { GitBranch, History, Download, Upload, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { GlassCard } from "../shared/GlassCard";
import { createConfigGit, toYaml, fromYaml, diffData, loadHistory, type ConfigDiffEntry, type ConfigSnapshot } from "../../lib/config-git";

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

export interface ConfigGitCardProps {
  /** 中心标识：config / variables / env */
  center: string;
  /** 当前配置数据（提交快照的数据源，由宿主页面提供） */
  getCurrentData: () => unknown;
}

export function ConfigGitCard({ center, getCurrentData }: ConfigGitCardProps) {
  const git = useMemo(() => createConfigGit(center), [center]);
  const [history, setHistory] = useState<ConfigSnapshot[]>(() => loadHistory(center));
  const [message, setMessage] = useState("");
  const [diffA, setDiffA] = useState<string | null>(null);
  const [diffB, setDiffB] = useState<string | null>(null);
  const [diff, setDiff] = useState<ConfigDiffEntry[] | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [pendingImport, setPendingImport] = useState<{ diffCount: number } | null>(null);

  const refresh = () => setHistory(loadHistory(center));

  const handleCommit = () => {
    const snap = git.commit(message || `快照 ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`, getCurrentData());
    setMessage("");
    refresh();
    toast.success(`已提交快照 ${snap.id.slice(-6)}`, { style: toastStyle });
  };

  const handleDiff = () => {
    if (!diffA || !diffB) { return; }
    setDiff(git.diff(diffA, diffB));
  };

  const handleRevert = (id: string) => {
    const target = history.find((h) => h.id === id);
    git.revert(id, target?.message ?? "");
    refresh();
    setDiff(null);
    toast.success("已回滚（生成新快照）", { style: toastStyle });
  };

  const handleExportYaml = () => {
    const yaml = git.exportYaml();
    if (!yaml) {
      toast.error("暂无快照可导出", { style: toastErrorStyle });
      return;
    }
    const blob = new Blob([yaml], { type: "text/yaml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yyc3-${center}-config.yaml`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("YAML 已导出（配置即代码）", { style: toastStyle });
  };

  const handlePreviewImport = () => {
    try {
      const data = fromYaml(importText);
      const before = history[0]?.data ?? null;
      const diffCount = diffData(before, data).length;
      setPendingImport({ diffCount });
      toast.success(`校验通过，与最新快照差异 ${diffCount} 项`, { style: toastStyle });
    } catch (err) {
      setPendingImport(null);
      toast.error(`YAML 校验失败：${(err as Error).message}`, { style: toastErrorStyle });
    }
  };

  const handleConfirmImport = () => {
    const result = git.importYaml(importText, "YAML 导入");
    if (!result) {
      toast.error("导入被校验闸拒绝", { style: toastErrorStyle });
      return;
    }
    setShowImport(false);
    setImportText("");
    setPendingImport(null);
    refresh();
    toast.success(`已导入为快照 ${result.snapshot.id.slice(-6)}（差异 ${result.diffCount} 项）`, { style: toastStyle });
  };

  return (
    <GlassCard className="p-4 space-y-3" data-testid={`config-git-card-${center}`}>
      {/* 头部 */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#00ff88]" />
          <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.85rem" }}>配置 Git 历史</h3>
          <span className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.66rem" }}>
            {center} 中心 · 快照 {history.length}/50
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            data-testid={`git-commit-input-${center}`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="提交说明（可空）"
            className="px-3 py-1.5 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
            style={{ fontSize: "0.7rem", width: 180 }}
          />
          <button
            data-testid={`git-commit-btn-${center}`}
            onClick={handleCommit}
            className="px-3 py-1.5 rounded-lg bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.3)] text-[#00ff88] hover:bg-[rgba(0,255,136,0.18)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            提交快照
          </button>
          <button
            data-testid={`git-export-btn-${center}`}
            onClick={handleExportYaml}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[rgba(0,212,255,0.2)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.08)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <Download className="w-3 h-3" /> YAML
          </button>
          <button
            data-testid={`git-import-btn-${center}`}
            onClick={() => { setShowImport(true); setPendingImport(null); }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[rgba(0,212,255,0.2)] text-[#00d4ff] hover:bg-[rgba(0,212,255,0.08)] transition-all"
            style={{ fontSize: "0.72rem" }}
          >
            <Upload className="w-3 h-3" /> 导入
          </button>
        </div>
      </div>

      {/* diff 选择条 */}
      {history.length >= 2 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.68rem" }}>差异对比：</span>
          {(["A", "B"] as const).map((slot) => (
            <select
              key={slot}
              data-testid={`git-diff-select-${slot}-${center}`}
              value={slot === "A" ? diffA ?? "" : diffB ?? ""}
              onChange={(e) => { slot === "A" ? setDiffA(e.target.value) : setDiffB(e.target.value); setDiff(null); }}
              className="px-2 py-1 rounded-lg bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#c0dcf0] focus:outline-none"
              style={{ fontSize: "0.68rem" }}
            >
              <option value="">选择快照 {slot}</option>
              {history.map((h) => (
                <option key={h.id} value={h.id}>{h.id.slice(-6)} · {h.message.slice(0, 16)}</option>
              ))}
            </select>
          ))}
          <button
            data-testid={`git-diff-btn-${center}`}
            onClick={handleDiff}
            disabled={!diffA || !diffB}
            className="px-3 py-1 rounded-lg border border-[rgba(255,204,0,0.3)] text-[#ffcc00] disabled:opacity-40"
            style={{ fontSize: "0.7rem" }}
          >
            对比
          </button>
        </div>
      )}

      {/* diff 结果 */}
      {diff !== null && (
        <div data-testid={`git-diff-result-${center}`} className="p-3 rounded-xl bg-[rgba(0,40,80,0.15)] border border-[rgba(255,204,0,0.15)] max-h-52 overflow-y-auto">
          {diff.length === 0 ? (
            <p className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.7rem" }}>两快照无差异</p>
          ) : (
            diff.map((d, i) => (
              <div key={i} className="flex items-center gap-2" style={{ fontSize: "0.66rem", fontFamily: "monospace" }}>
                <span className={d.kind === "added" ? "text-[#00ff88]" : d.kind === "removed" ? "text-[#ff3366]" : "text-[#ffcc00]"}>
                  {d.kind === "added" ? "+新增" : d.kind === "removed" ? "-删除" : "~变更"}
                </span>
                <span className="text-[#e0f0ff]">{d.path}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* 历史列表 */}
      <div className="space-y-1.5 max-h-64 overflow-y-auto" data-testid={`git-history-${center}`}>
        <div className="flex items-center gap-1.5 mb-1">
          <History className="w-3 h-3 text-[rgba(0,212,255,0.4)]" />
          <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.66rem" }}>快照历史</span>
        </div>
        {history.length === 0 ? (
          <p className="text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.68rem" }}>暂无快照 · 修改配置后点「提交快照」</p>
        ) : (
          history.map((h, idx) => (
            <div key={h.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.15)] border border-[rgba(0,180,255,0.05)]">
              <span className="text-[#00ff88]" style={{ fontSize: "0.64rem", fontFamily: "monospace" }}>{idx === 0 ? "最新" : h.id.slice(-6)}</span>
              <span className="text-[#e0f0ff] flex-1 truncate" style={{ fontSize: "0.72rem" }}>{h.message}</span>
              <span className="text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.62rem", fontFamily: "monospace" }}>{h.at.slice(5, 16).replace("T", " ")}</span>
              {idx !== 0 && (
                <button
                  data-testid={`git-revert-${h.id}`}
                  onClick={() => handleRevert(h.id)}
                  className="flex items-center gap-1 text-[rgba(255,51,102,0.6)] hover:text-[#ff3366]"
                  style={{ fontSize: "0.64rem" }}
                  title="回滚到此版本"
                >
                  <RotateCcw className="w-3 h-3" /> 回滚
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* 导入弹层 */}
      {showImport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" data-testid={`git-import-modal-${center}`}>
          <div className="w-[540px] max-w-[92vw] rounded-2xl border border-[rgba(0,180,255,0.15)] bg-[#050d1c] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.9rem" }}>导入 YAML（先校验预览，确认后落为快照）</h3>
              <button onClick={() => setShowImport(false)} className="text-[rgba(0,212,255,0.4)] hover:text-[#00d4ff]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              data-testid={`git-import-textarea-${center}`}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={"pages:\n  dashboard:\n    title: 仪表板"}
              className="w-full h-40 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.12)] text-[#e0f0ff] resize-none focus:outline-none"
              style={{ fontSize: "0.7rem", fontFamily: "monospace" }}
            />
            {pendingImport && (
              <p data-testid={`git-import-preview-${center}`} className="text-[#00ff88]" style={{ fontSize: "0.7rem" }}>
                校验通过 · 与最新快照差异 {pendingImport.diffCount} 项
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                data-testid={`git-import-preview-btn-${center}`}
                onClick={handlePreviewImport}
                className="px-4 py-1.5 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.25)] text-[#00d4ff]"
                style={{ fontSize: "0.72rem" }}
              >
                校验预览
              </button>
              <button
                data-testid={`git-import-confirm-btn-${center}`}
                onClick={handleConfirmImport}
                disabled={!pendingImport}
                className="px-4 py-1.5 rounded-lg bg-[rgba(0,255,136,0.12)] border border-[rgba(0,255,136,0.3)] text-[#00ff88] disabled:opacity-40"
                style={{ fontSize: "0.72rem" }}
              >
                确认导入
              </button>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
