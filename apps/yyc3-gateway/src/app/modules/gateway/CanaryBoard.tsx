/**
 * @file: CanaryBoard.tsx
 * @description: 灰度切换台 · E2 —— 配置状态卡（baseline/canary/weight/shadow/自动回退计数）+ 步进切换（预检+二次确认）+ 摘除 + 事件时间线
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [e2], [canary], [switchboard]
 * @trace_id: YYC3-GW-canary-board-v2-20261007-001
 */

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle, ArrowRight, FlaskConical, RotateCcw, ShieldCheck, Trash2,
} from "lucide-react";
import { fetchCanaryEvents, type CanaryEvent } from "../../lib/gateway-api";
import {
  CANARY_STAGES, deleteCanary, getCanary, nextStageWeight, precheckCanary, setCanary,
  type CanaryConfig, type CanaryStatusResult,
} from "../../lib/canary-api";

const KIND_LABEL: Record<CanaryEvent["kind"], string> = {
  "window-open": "窗口开启", promoted: "已转正", rollback: "已回退", observe: "观察中",
};
const KIND_COLOR: Record<CanaryEvent["kind"], string> = {
  "window-open": "#00d4ff", promoted: "#00ff88", rollback: "#ff3366", observe: "#ffdd00",
};

const DEFAULT_ALIAS = "chat-primary";

export function CanaryBoard() {
  const [state, setState] = useState<CanaryStatusResult | null>(null);
  const [events, setEvents] = useState<{ degraded: boolean; events: CanaryEvent[] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmAct, setConfirmAct] = useState<{ kind: "set" | "delete"; weight?: number } | null>(null);
  const [draft, setDraft] = useState({ baseline: "", canary: "", weight: "5" });

  const reload = useCallback(() => {
    getCanary(DEFAULT_ALIAS).then(setState);
    fetchCanaryEvents().then(setEvents);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // 状态就绪后，表单预填当前配置
  useEffect(() => {
    if (state?.config) {
      setDraft((d) => ({
        ...d,
        baseline: d.baseline || state.config!.baseline,
        canary: d.canary || state.config!.canary,
        weight: String(d.weight !== "5" ? Number(d.weight) : state.config!.weight),
      }));
    }
  }, [state?.config]);

  const cfg: CanaryConfig | null = state?.config ?? null;
  const degraded = state?.degraded ?? events?.degraded ?? false;

  const notify = (msg: string) => {
    setToast(msg);
    reload();
    window.setTimeout(() => { setToast(null); }, 4000);
  };

  const payload = () => ({
    baseline: draft.baseline.trim(),
    canary: draft.canary.trim(),
    weight: Number(draft.weight) || 0,
  });

  const precheck = (): string | null => {
    const pc = precheckCanary(payload(), []);
    return pc.ok ? null : pc.reason;
  };

  const handleSet = async (weight?: number) => {
    const p = weight != null ? { ...payload(), weight } : payload();
    setConfirmAct(null);
    const r = await setCanary(DEFAULT_ALIAS, p);
    notify(r.message);
  };

  const handleDelete = async () => {
    setConfirmAct(null);
    const r = await deleteCanary(DEFAULT_ALIAS);
    notify(r.message);
  };

  const weightColor = (w: number) => (w === 0 ? "rgba(224,240,255,.4)" : w >= 50 ? "#ffdd00" : "#00d4ff");

  return (
    <div className="p-6 max-w-[960px] mx-auto" data-testid="gateway-canary-page">
      {/* 头部 */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">灰度切换台</h1>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>
          <ShieldCheck className="w-3.5 h-3.5" /> canary:switch 高危 · 仅 super-admin
        </span>
        {degraded && (
          <span data-testid="gw-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例模式 · 网关不可达（切换仅本地生效）
          </span>
        )}
      </div>

      {toast && (
        <div data-testid="canary-toast" className="mb-3 px-4 py-2 rounded-lg text-xs"
          style={{ background: "rgba(0,255,136,.08)", border: "1px solid rgba(0,255,136,.25)", color: "#00ff88" }}>
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 左：配置状态卡 */}
        <div data-testid="canary-config-card" className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
          <div className="flex items-center gap-2 mb-3">
            <FlaskConical className="w-4 h-4 text-[#aa55ff]" />
            <span className="text-sm font-semibold text-white/85">当前灰度配置 · {DEFAULT_ALIAS}</span>
          </div>
          {cfg ? (
            <div className="space-y-2 text-xs" data-testid="canary-config-body">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-1 rounded-lg" style={{ background: "rgba(0,212,255,.1)", color: "#00d4ff" }}>{cfg.baseline}</span>
                <ArrowRight className="w-3.5 h-3.5 text-white/30" />
                <span className="px-2 py-1 rounded-lg" style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>{cfg.weight}%</span>
                <ArrowRight className="w-3.5 h-3.5 text-white/30" />
                <span className="px-2 py-1 rounded-lg" style={{ background: "rgba(255,221,0,.1)", color: "#ffdd00" }}>{cfg.canary}</span>
              </div>
              <div className="text-white/45" data-testid="canary-shadow-line">
                shadow 采样：{cfg.shadow ?? "—"} · 更新：{cfg.updatedAt ? new Date(cfg.updatedAt).toLocaleTimeString("zh-CN") : "—"}
              </div>
              <div className="flex items-center gap-1.5" data-testid="canary-rollback-line">
                <RotateCcw className="w-3.5 h-3.5" style={{ color: cfg.autoRollbacks > 0 ? "#ff3366" : "rgba(224,240,255,.4)" }} />
                <span style={{ color: cfg.autoRollbacks > 0 ? "#ff3366" : "rgba(224,240,255,.5)" }}>
                  自动回退 {cfg.autoRollbacks} 次（2min 失败≥5 触发 · 远端闭环）
                </span>
              </div>
              {/* 流量条 */}
              <div className="mt-2 h-2 rounded-full overflow-hidden flex" data-testid="canary-weight-bar">
                <div style={{ width: `${100 - cfg.weight}%`, background: "rgba(0,212,255,.55)" }} />
                <div style={{ width: `${cfg.weight}%`, background: "rgba(170,85,255,.75)" }} />
              </div>
              <div className="flex justify-between text-[10px] text-white/40">
                <span>baseline {100 - cfg.weight}%</span><span>canary {cfg.weight}%</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-white/35 py-4">未配置灰度 — 使用右侧切换台创建</div>
          )}
        </div>

        {/* 右：切换台 */}
        <div data-testid="canary-switch-panel" className="rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]">
          <div className="text-sm font-semibold text-white/85 mb-3">切换台（PUT /registry/v1/canary/{DEFAULT_ALIAS}）</div>
          <div className="grid grid-cols-3 gap-2 mb-2">
            <input value={draft.baseline} onChange={(e) => setDraft((d) => ({ ...d, baseline: e.target.value }))}
              placeholder="baseline" data-testid="canary-form-baseline"
              className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
            <input value={draft.canary} onChange={(e) => setDraft((d) => ({ ...d, canary: e.target.value }))}
              placeholder="canary（须 ready）" data-testid="canary-form-canary"
              className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#aa55ff33] text-white/85 text-xs outline-none" />
            <input value={draft.weight} onChange={(e) => setDraft((d) => ({ ...d, weight: e.target.value }))}
              placeholder="weight 0-100" type="number" data-testid="canary-form-weight"
              className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#ffdd0033] text-white/85 text-xs outline-none" />
          </div>
          {precheck() && (
            <div data-testid="canary-precheck-warn" className="mb-2 flex items-center gap-1.5 text-[10px]" style={{ color: "#ff3366" }}>
              <AlertTriangle className="w-3 h-3" /> {precheck()}
            </div>
          )}
          {/* 步进建议 */}
          <div className="flex items-center gap-1.5 mb-3 flex-wrap" data-testid="canary-stages">
            <span className="text-[10px] text-white/40">步进建议：</span>
            {CANARY_STAGES.map((s) => (
              <button key={s} onClick={() => { setDraft((d) => ({ ...d, weight: String(s) })); }}
                data-testid={`canary-stage-${s}`}
                className="px-2 py-0.5 rounded text-[10px]"
                style={{
                  background: cfg?.weight === s ? "rgba(170,85,255,.2)" : "rgba(0,0,0,.3)",
                  color: cfg?.weight === s ? "#aa55ff" : "rgba(224,240,255,.55)",
                }}>
                {s}%
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setConfirmAct({ kind: "set" }); }} data-testid="canary-set-btn"
              disabled={!!precheck()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs disabled:opacity-40"
              style={{ background: "rgba(170,85,255,.15)", color: "#aa55ff", border: "1px solid rgba(170,85,255,.3)" }}>
              <FlaskConical className="w-3.5 h-3.5" /> 提交切换
            </button>
            {cfg && cfg.weight > 0 && (
              <button onClick={() => { setConfirmAct({ kind: "set", weight: nextStageWeight(cfg.weight) }); }}
                data-testid="canary-stepup-btn"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
                style={{ background: "rgba(0,212,255,.1)", color: "#00d4ff", border: "1px solid rgba(0,212,255,.25)" }}>
                步进至 {nextStageWeight(cfg.weight)}%
              </button>
            )}
            {cfg && cfg.weight > 0 && (
              <button onClick={() => { setConfirmAct({ kind: "delete" }); }} data-testid="canary-delete-btn"
                className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
                style={{ background: "rgba(255,51,102,.1)", color: "#ff3366" }}>
                <Trash2 className="w-3.5 h-3.5" /> 摘除灰度
              </button>
            )}
          </div>

          {/* 高危二次确认 */}
          {confirmAct && (
            <div data-testid="canary-confirm" className="mt-3 px-3 py-2.5 rounded-lg flex items-center gap-3 text-xs flex-wrap"
              style={{ background: "rgba(255,51,102,.08)", border: "1px solid rgba(255,51,102,.3)" }}>
              <span className="text-[#ff3366]">
                {confirmAct.kind === "delete"
                  ? `确认摘除 ${DEFAULT_ALIAS}？（全量回 baseline · 高危）`
                  : `确认${confirmAct.weight != null ? `步进灰度至 ${confirmAct.weight}%` : `提交灰度 weight=${Number(draft.weight) || 0}%`}？（高危 · 幂等覆盖）`}
              </span>
              <button
                onClick={() => { confirmAct.kind === "delete" ? handleDelete() : handleSet(confirmAct.weight); }}
                data-testid="canary-confirm-btn"
                className="px-2.5 py-1 rounded" style={{ background: "rgba(255,51,102,.2)", color: "#ff3366" }}>
                确认执行
              </button>
              <button onClick={() => { setConfirmAct(null); }} className="px-2.5 py-1 rounded text-white/50">取消</button>
            </div>
          )}
        </div>
      </div>

      {/* 事件时间线 */}
      <div className="mt-5">
        <div className="text-sm font-semibold text-white/80 mb-2">事件时间线（2min 失败≥5 自动回退 · 保留 30 天对齐 Loki）</div>
        <div className="space-y-2" data-testid="canary-timeline">
          {(events?.events ?? []).map((e, i) => (
            <div key={i} data-testid={`canary-event-${i}`}
              className="rounded-xl p-3 border bg-[rgba(6,14,31,.6)]"
              style={{ borderColor: `${KIND_COLOR[e.kind]}44` }}>
              <div className="flex items-center gap-3">
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ color: KIND_COLOR[e.kind], background: `${KIND_COLOR[e.kind]}1a` }}>
                  {KIND_LABEL[e.kind]}
                </span>
                <span className="text-sm text-white/80">{e.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
