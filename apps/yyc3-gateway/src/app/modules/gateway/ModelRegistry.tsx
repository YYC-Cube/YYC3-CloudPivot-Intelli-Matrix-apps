/**
 * @file: ModelRegistry.tsx
 * @description: 模型注册表 · E1 管控台 —— 远端 Registry 全字段表（心跳/健康/容量三必显）+ 纳管/启停/注销/版本回滚 + 服务商声明式目录
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [e1], [registry], [管控]
 * @trace_id: YYC3-GW-model-registry-v2-20261007-001
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ChevronDown, ChevronRight, HeartPulse, PackagePlus, RotateCcw,
  ShieldCheck, Trash2,
} from "lucide-react";
import { fetchGatewaySnapshot, type GatewaySnapshot } from "../../lib/gateway-api";
import { REGISTRY_PROVIDERS, registryStats, type ProviderProtocol } from "../../lib/provider-registry";
import {
  deregisterModel, heartbeatFreshness, listModelVersions, listRegistryModels,
  registerModel, rollbackModel, setModelEnabled,
  type HeartbeatFreshness, type MutationResult, type RegistryListResult,
  type RegistryModel, type RegistryVersion,
} from "../../lib/registry-api";

const PROTOCOL_LABEL: Record<ProviderProtocol, string> = {
  chat: "对话", image: "文生图", tts: "配音", video: "图生视频", score: "评分",
};

const FRESHNESS_META: Record<HeartbeatFreshness, { label: string; color: string }> = {
  fresh: { label: "心跳正常", color: "#00ff88" },
  aging: { label: "心跳迟缓", color: "#ffdd00" },
  stale: { label: "心跳丢失", color: "#ff3366" },
  none: { label: "未上报", color: "rgba(224,240,255,.4)" },
};

function ago(ts: number | null): string {
  if (ts == null) { return "—"; }
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) { return `${s}s 前`; }
  if (s < 3600) { return `${Math.floor(s / 60)}m 前`; }
  return `${Math.floor(s / 3600)}h 前`;
}

export function ModelRegistry() {
  const [snap, setSnap] = useState<GatewaySnapshot | null>(null);
  const [reg, setReg] = useState<RegistryListResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [versions, setVersions] = useState<{ modelId: string; degraded: boolean; list: RegistryVersion[] } | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ modelId: "", displayName: "", backend: "local", baseUrl: "", maxConcurrency: "8", cost: "0" });

  const reload = useCallback(() => {
    listRegistryModels().then(setReg);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchGatewaySnapshot().then((s) => { if (alive) { setSnap(s); } });
    reload();
    return () => { alive = false; };
  }, [reload]);

  const notify = (r: MutationResult) => {
    setToast(r.message);
    reload();
    window.setTimeout(() => { setToast(null); }, 4000);
  };

  const stats = registryStats();
  const models = useMemo(() => reg?.models ?? [], [reg]);

  const handleToggle = async (m: RegistryModel) => {
    notify(await setModelEnabled(m.modelId, !m.enabled));
  };

  const handleDelete = async (modelId: string) => {
    setConfirmDel(null);
    notify(await deregisterModel(modelId));
  };

  const handleExpand = async (modelId: string) => {
    if (expanded === modelId) { setExpanded(null); setVersions(null); return; }
    setExpanded(modelId);
    setVersions(null);
    const v = await listModelVersions(modelId);
    setVersions({ modelId, degraded: v.degraded, list: v.versions });
  };

  const handleRollback = async (modelId: string, version: string) => {
    notify(await rollbackModel(modelId, version));
  };

  const handleRegister = async () => {
    if (!draft.modelId.trim() || !draft.displayName.trim()) { return; }
    notify(await registerModel({
      modelId: draft.modelId.trim(),
      displayName: draft.displayName.trim(),
      backend: draft.backend,
      baseUrl: draft.baseUrl.trim() || undefined,
      maxConcurrency: Number(draft.maxConcurrency) || 1,
      costPer1kTokens: Number(draft.cost) || 0,
    }));
    setDraft({ modelId: "", displayName: "", backend: "local", baseUrl: "", maxConcurrency: "8", cost: "0" });
    setShowForm(false);
  };

  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="gateway-models-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">模型注册表 · 管控台</h1>
        {(reg?.degraded ?? snap?.degraded) && (
          <span data-testid="gw-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例模式 · 网关不可达（管控动作仅本地生效）
          </span>
        )}
        <span className="ml-auto flex items-center gap-2 text-xs text-white/45">
          <ShieldCheck className="w-3.5 h-3.5" /> registry:write 高危 · 仅 super-admin
        </span>
        <button
          onClick={() => { setShowForm((v) => !v); }}
          data-testid="registry-register-toggle"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
          style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff", border: "1px solid rgba(0,212,255,.25)" }}
        >
          <PackagePlus className="w-3.5 h-3.5" /> 纳管模型
        </button>
      </div>

      {toast && (
        <div data-testid="registry-toast" className="mb-3 px-4 py-2 rounded-lg text-xs"
          style={{ background: "rgba(0,255,136,.08)", border: "1px solid rgba(0,255,136,.25)", color: "#00ff88" }}>
          {toast}
        </div>
      )}

      {showForm && (
        <div data-testid="registry-register-form" className="mb-4 p-4 rounded-xl grid grid-cols-2 md:grid-cols-3 gap-2"
          style={{ background: "rgba(6,14,31,.7)", border: "1px solid rgba(0,212,255,.2)" }}>
          <input value={draft.modelId} onChange={(e) => setDraft((d) => ({ ...d, modelId: e.target.value }))}
            placeholder="model_id（如 minimax-h3-t2v）" data-testid="registry-form-id"
            className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <input value={draft.displayName} onChange={(e) => setDraft((d) => ({ ...d, displayName: e.target.value }))}
            placeholder="显示名" data-testid="registry-form-name"
            className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <select value={draft.backend} onChange={(e) => setDraft((d) => ({ ...d, backend: e.target.value }))}
            data-testid="registry-form-backend"
            className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none">
            {["local", "openai", "zhipu", "deepseek", "ollama", "custom"].map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <input value={draft.baseUrl} onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))}
            placeholder="base_url（可选）" className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <input value={draft.maxConcurrency} onChange={(e) => setDraft((d) => ({ ...d, maxConcurrency: e.target.value }))}
            placeholder="最大并发" type="number" className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <input value={draft.cost} onChange={(e) => setDraft((d) => ({ ...d, cost: e.target.value }))}
            placeholder="成本/1k tokens" type="number" className="px-3 py-2 rounded-lg bg-[rgba(0,0,0,.3)] border border-[#00d4ff33] text-white/85 text-xs outline-none" />
          <div className="col-span-2 md:col-span-3 flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className="px-3 py-1.5 rounded-lg text-xs text-white/50">取消</button>
            <button onClick={handleRegister} data-testid="registry-form-submit"
              className="px-4 py-1.5 rounded-lg text-xs"
              style={{ background: "rgba(0,255,136,.12)", color: "#00ff88", border: "1px solid rgba(0,255,136,.3)" }}>
              提交纳管
            </button>
          </div>
        </div>
      )}

      <div data-testid="registry-manage-table" className="rounded-xl overflow-hidden border border-[#00d4ff22]">
        <div className="grid grid-cols-[1.4fr_.7fr_.9fr_.8fr_.8fr_auto] gap-2 px-4 py-2 text-[10px] text-white/40 uppercase tracking-wide"
          style={{ background: "rgba(0,40,80,.35)" }}>
          <span>模型 / 版本</span><span>后端</span><span>心跳（必显）</span><span>健康</span><span>容量/并发</span><span>管控</span>
        </div>
        {models.map((m) => {
          const fresh = heartbeatFreshness(m.lastHeartbeatAt);
          const fm = FRESHNESS_META[fresh];
          const open = expanded === m.modelId;
          return (
            <div key={m.modelId} data-testid={`registry-row-${m.modelId}`} className="border-t border-[#00d4ff11]">
              <div className="grid grid-cols-[1.4fr_.7fr_.9fr_.8fr_.8fr_auto] gap-2 px-4 py-2.5 items-center text-xs">
                <button onClick={() => { handleExpand(m.modelId); }} className="flex items-center gap-1.5 text-left min-w-0" data-testid={`registry-expand-${m.modelId}`}>
                  {open ? <ChevronDown className="w-3.5 h-3.5 text-[#00d4ff]/60 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-[#00d4ff]/60 shrink-0" />}
                  <span className="truncate">
                    <span className="text-white/85 font-semibold">{m.displayName}</span>
                    <span className="text-white/35 ml-1.5">{m.version}</span>
                    {!m.enabled && <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px]" style={{ background: "rgba(255,51,102,.12)", color: "#ff3366" }}>已停用</span>}
                  </span>
                </button>
                <span className="text-white/55 truncate">{m.backend}</span>
                <span className="flex items-center gap-1.5" data-testid={`registry-hb-${m.modelId}`}>
                  <HeartPulse className="w-3.5 h-3.5" style={{ color: fm.color }} />
                  <span style={{ color: fm.color }}>{ago(m.lastHeartbeatAt)}</span>
                </span>
                <span data-testid={`registry-health-${m.modelId}`} className="px-2 py-0.5 rounded text-[10px] inline-block text-center"
                  style={{ background: `${fm.color}18`, color: fm.color }}>
                  {fresh === "none" ? "未知" : fm.label}
                </span>
                <span className="text-white/55">{m.maxConcurrency} 并发{m.throughputTps > 0 ? ` · ${m.throughputTps} tps` : ""}</span>
                <span className="flex items-center gap-1">
                  <button onClick={() => { handleToggle(m); }} data-testid={`registry-toggle-${m.modelId}`}
                    title={m.enabled ? "停用" : "启用"}
                    className="px-2 py-1 rounded text-[10px]"
                    style={{ background: m.enabled ? "rgba(255,221,0,.1)" : "rgba(0,255,136,.1)", color: m.enabled ? "#ffdd00" : "#00ff88" }}>
                    {m.enabled ? "停用" : "启用"}
                  </button>
                  <button onClick={() => { setConfirmDel(m.modelId); }} data-testid={`registry-del-${m.modelId}`}
                    title="注销（高危）" className="p-1.5 rounded hover:bg-[rgba(255,51,102,.12)]">
                    <Trash2 className="w-3.5 h-3.5" style={{ color: "rgba(255,51,102,.6)" }} />
                  </button>
                </span>
              </div>

              {open && (
                <div className="px-8 pb-3 pt-1" data-testid={`registry-versions-${m.modelId}`}>
                  {confirmDel === m.modelId && (
                    <div data-testid={`registry-confirm-${m.modelId}`} className="mb-2 px-3 py-2 rounded-lg flex items-center gap-3 text-xs"
                      style={{ background: "rgba(255,51,102,.08)", border: "1px solid rgba(255,51,102,.3)" }}>
                      <span className="text-[#ff3366]">确认注销 {m.modelId}？（高危 · 不可轻撤）</span>
                      <button onClick={() => { handleDelete(m.modelId); }} data-testid={`registry-confirm-btn-${m.modelId}`} className="px-2.5 py-1 rounded" style={{ background: "rgba(255,51,102,.2)", color: "#ff3366" }}>确认注销</button>
                      <button onClick={() => { setConfirmDel(null); }} className="px-2.5 py-1 rounded text-white/50">取消</button>
                    </div>
                  )}
                  <div className="text-[10px] text-white/40 mb-1.5 flex items-center gap-2">
                    <Activity className="w-3 h-3" /> 版本历史 {versions?.modelId === m.modelId && versions.degraded && <span style={{ color: "#ffdd00" }}>（样例）</span>}
                  </div>
                  {(versions?.modelId === m.modelId ? versions.list : []).map((v) => (
                    <div key={v.version} className="flex items-center gap-3 px-3 py-1.5 rounded-lg mb-1"
                      style={{ background: "rgba(0,0,0,.25)" }} data-testid={`registry-version-${m.modelId}-${v.version}`}>
                      <span className="text-white/75 text-xs font-semibold">{v.version}</span>
                      <span className="text-white/35 text-[10px]">{new Date(v.createdAt).toLocaleDateString("zh-CN")}</span>
                      <span className="text-white/45 text-[10px] truncate">{v.note ?? ""}</span>
                      <button onClick={() => { handleRollback(m.modelId, v.version); }}
                        data-testid={`registry-rollback-${m.modelId}-${v.version}`}
                        className="ml-auto px-2 py-0.5 rounded text-[10px] flex items-center gap-1"
                        style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>
                        <RotateCcw className="w-3 h-3" /> 回滚
                      </button>
                    </div>
                  ))}
                  {versions?.modelId !== m.modelId && <div className="text-[10px] text-white/30 py-2">加载版本中…</div>}
                  <div className="mt-2 text-[10px] text-white/35">
                    base_url: {m.baseUrl ?? "—"} · fallback: {m.fallbackUrl ?? "—"} · 成本 {m.costPer1kTokens}/1k · 延迟 {m.avgLatencyMs}ms · 标签 [{m.tags.join(", ")}]
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {models.length === 0 && <div className="px-4 py-6 text-center text-xs text-white/35">注册表为空 — 使用「纳管模型」接入首个上游</div>}
      </div>

      <div className="mt-6" data-testid="registry-provider-catalog">
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <h2 className="text-base font-bold text-white/80">服务商声明式目录</h2>
          <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}
            data-testid="registry-catalog-total">
            {stats.total} 家 · 本地 {stats.local} / 云端 {stats.remote}
          </span>
          <span className="text-xs text-white/35">
            {Object.entries(stats.byProtocol).map(([k, v]) => `${PROTOCOL_LABEL[k as ProviderProtocol]} ${v}`).join(" · ")}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {REGISTRY_PROVIDERS.map((p) => (
            <div key={p.id} data-testid={`registry-catalog-${p.id}`}
              className="rounded-lg px-3 py-2 border bg-[rgba(6,14,31,.6)]"
              style={{ borderColor: p.isLocal ? "#00ff8833" : "#00d4ff22" }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/80">{p.label}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded"
                  style={{ color: p.isLocal ? "#00ff88" : "rgba(0,212,255,.7)", background: p.isLocal ? "#00ff881a" : "#00d4ff1a" }}>
                  {PROTOCOL_LABEL[p.protocol ?? "chat"]}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] text-white/40 truncate">{p.baseUrl}</div>
              <div className="text-[10px] text-white/35">{p.models.length} 模型</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/35">
          溯源：回移自 YYC3-AI-API-Token-Console @81268f2 —— 声明式接入：编辑 config/builtin-providers.json 零代码生效。
        </p>
      </div>
    </div>
  );
}
