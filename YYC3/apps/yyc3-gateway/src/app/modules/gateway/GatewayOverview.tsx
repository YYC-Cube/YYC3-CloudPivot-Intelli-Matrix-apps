/**
 * @file: GatewayOverview.tsx
 * @description: 网关总览 · 上游池时钟（核心页）— 12 刻度表盘 × 上游位 × 主用指针 × 中央心跳
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[overview],[clock]
 *
 * 设计溯源：AI-Family 时钟布局核心页（八位家人环布+中央实时时钟+指针指向当班位）
 * → 语义置换为「上游当值」：表盘位=上游模型位，指针=当前主用上游，绿黄红=健康态。
 */

import { useEffect, useState } from "react";
import {
  fetchGatewaySnapshot,
  type GatewaySnapshot,
  type GatewayUpstream,
  type UpstreamHealth,
} from "../../lib/gateway-api";

const HEALTH_COLOR: Record<UpstreamHealth, string> = {
  green: "#00ff88",
  yellow: "#ffdd00",
  red: "#ff3366",
};

const HEALTH_LABEL: Record<UpstreamHealth, string> = {
  green: "正常",
  yellow: "劣化",
  red: "已回退",
};

/** 六个上游位按钟点布位（12 刻度表盘，每 2 小时一位） */
const POSITION_ANGLE: Record<string, number> = {
  primary: -90,
  standby: -30,
  embed: 30,
  rerank: 90,
  shadow: 150,
  governance: 210,
};

function formatNum(n: number): string {
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export function GatewayOverview() {
  const [snap, setSnap] = useState<GatewaySnapshot | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let alive = true;
    const load = () => { fetchGatewaySnapshot().then((s) => { if (alive) { setSnap(s); } }); };
    load();
    const t1 = setInterval(load, 5000);
    const t2 = setInterval(() => setNow(new Date()), 1000);
    const onVis = () => { if (document.visibilityState === "visible") { load(); } };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      clearInterval(t1);
      clearInterval(t2);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const upstreams: GatewayUpstream[] = snap?.upstreams ?? [];
  const online = upstreams.filter((u) => u.health === "green").length;
  const primary = upstreams.find((u) => u.role === "primary");
  const clockText = now.toLocaleTimeString("zh-CN", { hour12: false });

  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="gateway-overview-page">
      {/* 顶部三徽标 + 降级徽标 */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span data-testid="gw-badge-online" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
          在线路由 {online}/{upstreams.length || 6}
        </span>
        <span data-testid="gw-badge-tokens" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
          今日 tokens {snap ? formatNum(snap.tokensToday) : "—"}
        </span>
        <span data-testid="gw-badge-success" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>
          成功率 {snap ? `${(snap.successRate * 100).toFixed(1)}%` : "—"}
        </span>
        {snap?.degraded && (
          <span data-testid="gw-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例模式 · 网关不可达
          </span>
        )}
      </div>

      {/* 上游池时钟 */}
      <div className="flex items-center justify-center" data-testid="gw-clock">
        <svg width="520" height="520" viewBox="0 0 520 520" role="img" aria-label="上游池时钟">
          {/* 表盘与 12 刻度 */}
          <circle cx="260" cy="260" r="240" fill="none" stroke="rgba(0,212,255,.15)" strokeWidth="1.5" />
          <circle cx="260" cy="260" r="196" fill="none" stroke="rgba(0,212,255,.08)" strokeWidth="1" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * 30 - 90) * (Math.PI / 180);
            const r1 = 226;
            const r2 = i % 3 === 0 ? 208 : 216;
            return (
              <line key={i}
                x1={260 + r1 * Math.cos(a)} y1={260 + r1 * Math.sin(a)}
                x2={260 + r2 * Math.cos(a)} y2={260 + r2 * Math.sin(a)}
                stroke="rgba(0,212,255,.35)" strokeWidth={i % 3 === 0 ? 2.5 : 1.2} />
            );
          })}

          {/* 指针：指向主用上游 */}
          {primary && (
            <line
              x1="260" y1="260"
              x2={260 + 190 * Math.cos((POSITION_ANGLE[primary.role] * Math.PI) / 180)}
              y2={260 + 190 * Math.sin((POSITION_ANGLE[primary.role] * Math.PI) / 180)}
              stroke="#00d4ff" strokeWidth="3" strokeLinecap="round"
              data-testid="gw-clock-hand"
            />
          )}

          {/* 上游位 */}
          {upstreams.map((u) => {
            const a = (POSITION_ANGLE[u.role] * Math.PI) / 180;
            const cx = 260 + 170 * Math.cos(a);
            const cy = 260 + 170 * Math.sin(a);
            const color = HEALTH_COLOR[u.health];
            return (
              <g key={u.id} data-testid={`gw-upstream-${u.id}`}>
                <circle cx={cx} cy={cy} r="34" fill="rgba(6,14,31,.9)"
                  stroke={color} strokeWidth={u.role === "primary" ? 2.5 : 1.5} />
                <circle cx={cx + 24} cy={cy - 24} r="5" fill={color} data-testid={`gw-upstream-dot-${u.id}`} />
                <text x={cx} y={cy + 4} textAnchor="middle" fill="#e0f0ff" fontSize="11" fontWeight="600">
                  {u.role === "primary" ? "主用" : u.role === "standby" ? "备用" : u.role === "shadow" ? "Shadow" : u.role === "embed" ? "向量" : u.role === "rerank" ? "重排" : "治理"}
                </text>
                <text x={cx} y={cy + 52} textAnchor="middle" fill="rgba(224,240,255,.55)" fontSize="9.5">
                  {HEALTH_LABEL[u.health]}{u.ttftP95Ms != null ? ` · ${u.ttftP95Ms}ms` : ""}
                </text>
              </g>
            );
          })}

          {/* 中央心跳：QPS + 实时时钟 */}
          <circle cx="260" cy="260" r="62" fill="rgba(6,14,31,.95)" stroke="rgba(0,212,255,.4)" strokeWidth="1.5" />
          <text x="260" y="252" textAnchor="middle" fill="#00ff88" fontSize="20" fontWeight="700" data-testid="gw-center-qps">
            QPS {snap ? formatNum(snap.qps) : "—"}
          </text>
          <text x="260" y="278" textAnchor="middle" fill="#00d4ff" fontSize="16" fontWeight="600" data-testid="gw-center-clock">
            {clockText}
          </text>
          <text x="260" y="296" textAnchor="middle" fill="rgba(224,240,255,.45)" fontSize="9">
            {primary?.upstream ?? "主用上游待探测"}
          </text>
        </svg>
      </div>

      {/* 上游明细抽屉（表内位点击前的平铺明细） */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {upstreams.map((u) => (
          <div key={u.id} data-testid={`gw-card-${u.id}`}
            className="rounded-xl p-4 border"
            style={{ borderColor: `${HEALTH_COLOR[u.health]}44`, background: "rgba(6,14,31,.6)" }}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white/85">{u.name}</span>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ color: HEALTH_COLOR[u.health], background: `${HEALTH_COLOR[u.health]}1a` }}>
                {HEALTH_LABEL[u.health]}
              </span>
            </div>
            <div className="mt-2 text-xs text-white/50 flex gap-4">
              <span>TTFT P95: {u.ttftP95Ms != null ? `${u.ttftP95Ms}ms` : "—"}</span>
              <span>QPS: {u.qps != null ? formatNum(u.qps) : "—"}</span>
            </div>
            <div className="mt-1 text-xs" style={{ color: "rgba(0,212,255,.6)" }}>
              X-YYC3-Upstream: {u.upstream ?? "—"}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-6 text-xs text-white/35">
        亦师亦友亦伯乐，一言一语一协同 —— YYC³ Gateway · 0379-World 控制台
      </p>
    </div>
  );
}
