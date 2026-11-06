/**
 * @file: TrafficMetrics.tsx
 * @description: 流量观测 · P0 三件套（backend_requests/TTFT/rollback）+ 预算水位线
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[traffic],[metrics]
 */

import { useEffect, useState } from "react";
import { fetchGatewaySnapshot, type GatewaySnapshot } from "../../lib/gateway-api";

/** 家族示例预算（tokens/日）—— E3 演进接 Registry 配额 API */
const SAMPLE_DAILY_BUDGET = 30_000_000;

export function TrafficMetrics() {
  const [snap, setSnap] = useState<GatewaySnapshot | null>(null);

  useEffect(() => {
    let alive = true;
    fetchGatewaySnapshot().then((s) => { if (alive) { setSnap(s); } });
    const t = setInterval(() => { fetchGatewaySnapshot().then((s) => { if (alive) { setSnap(s); } }); }, 5000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const tokens = snap?.tokensToday ?? 0;
  const pct = Math.min(100, Math.round((tokens / SAMPLE_DAILY_BUDGET) * 100));

  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="gateway-traffic-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">流量观测</h1>
        {snap?.degraded && (
          <span data-testid="gw-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例模式 · 网关不可达
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { id: "req", label: "QPS（实时）", value: snap ? String(snap.qps) : "—" },
          { id: "ttft", label: "TTFT P95（主用）", value: `${snap?.upstreams.find((u) => u.role === "primary")?.ttftP95Ms ?? "—"}ms` },
          { id: "rollback", label: "回退（24h）", value: snap ? String(snap.rollbacks24h) : "—" },
          { id: "success", label: "成功率", value: snap ? `${(snap.successRate * 100).toFixed(1)}%` : "—" },
        ].map((m) => (
          <div key={m.id} data-testid={`traffic-metric-${m.id}`}
            className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
            <div className="text-xs text-white/45">{m.label}</div>
            <div className="mt-1 text-2xl font-bold text-[#00ff88]">{m.value}</div>
          </div>
        ))}
      </div>

      {/* 预算水位线 */}
      <div className="mt-6 rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]" data-testid="traffic-budget">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span>今日 token 预算水位</span>
          <span data-testid="traffic-budget-pct">{pct}%</span>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div data-testid="traffic-budget-bar"
            className="h-full rounded-full"
            style={{ width: `${pct}%`, background: pct > 80 ? "#ffdd00" : "#00ff88" }} />
        </div>
        <div className="mt-1 text-[10px] text-white/35">
          {tokens.toLocaleString()} / {SAMPLE_DAILY_BUDGET.toLocaleString()} tokens（{'>'}80% 黄线预警）
        </div>
      </div>
    </div>
  );
}
