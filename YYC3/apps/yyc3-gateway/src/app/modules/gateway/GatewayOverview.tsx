/**
 * @file: GatewayOverview.tsx
 * @description: 网关总览 · 可视化操作面板 — monitor 范式仪表盘（告警横幅/KPI 行/趋势图/上游池时钟/负载环形/真实资产/端点矩阵/A2A 编队）
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway],[overview],[dashboard],[clock]
 *
 * 设计溯源：
 * - 密度与操作质感对齐监控中心 Dashboard 范式（告警横幅 + KPI 统计卡行 + 趋势图 + 分布环形）
 * - 时钟保留为家族身份元素（AI-Family 时钟布局 → 上游当值语义），压缩为仪表盘一隅
 * - 数据真源：gateway-api（真连/样例三级降级）+ model-assets（YYC3-MODELS-HUB du 实测 + 0379-World API 衔接文档）
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { FadeIn } from "../shared/FadeIn";
import { QuickActionGrid } from "../shared/QuickActionGrid";
import type { OperationItem } from "../../types";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Activity, Timer, Radar, Coins, ShieldCheck, RotateCcw, AlertTriangle } from "lucide-react";
import {
  fetchGatewaySnapshot,
  type GatewaySnapshot,
  type GatewayUpstream,
  type UpstreamHealth,
} from "../../lib/gateway-api";
import {
  REAL_MODEL_ASSETS,
  GW_ENDPOINTS,
  GW_PROD_ORIGIN,
  GW_AUTH_HEADER,
  A2A_AGENTS,
  A2A_GOVERNANCE_PORT,
  A2A_HEARTBEAT_TIMEOUT_S,
} from "../../lib/model-assets";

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

/** 家族快捷操作阵（QuickActionGrid · gateway 语义） */
const GW_QUICK_ACTIONS: OperationItem[] = [
  { id: "open-matrix", category: "model", label: "API 矩阵", description: "提供商矩阵与模型管理", icon: "ArrowRightLeft", status: "pending" },
  { id: "open-ai", category: "model", label: "AI 辅助决策", description: "模式识别 · 建议推荐", icon: "HeartPulse", status: "pending" },
  { id: "open-diagnosis", category: "node", label: "AI 诊断", description: "异常分析与预测维护", icon: "RefreshCw", status: "pending" },
  { id: "open-models", category: "model", label: "模型注册表", description: "Registry 六通道管控", icon: "FileText", status: "pending" },
  { id: "open-canary", category: "node", label: "灰度看板", description: " Canary 步进与摘除", icon: "Play", status: "pending" },
  { id: "open-playground", category: "model", label: "对话调试台", description: "0379-World 真连试炼", icon: "Terminal", status: "pending" },
];

/** 六个上游位按钟点布位（12 刻度表盘，每 2 小时一位） */
const POSITION_ANGLE: Record<string, number> = {
  primary: -90,
  standby: -30,
  embed: 30,
  rerank: 90,
  shadow: 150,
  governance: 210,
};

const ROLE_COLOR: Record<string, string> = {
  primary: "#00d4ff",
  standby: "#00ff88",
  shadow: "#ffdd00",
  governance: "#aa55ff",
};

/** 吞吐估算系数（tokens/s ≈ QPS × 单请求均 token，样例口径） */
const TOKENS_PER_QUERY = 34;
const SERIES_CAP = 48;
const SERIES_SEED = 32;

interface TrendPoint {
  t: string;
  qps: number;
  tps: number;
}

function formatNum(n: number): string {
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

/** 时间序列：轮询累积（真连=实测点，样例=确定性正弦 walk），预播种让首帧即有曲线 */
function useTrendSeries(snap: GatewaySnapshot | null): TrendPoint[] {
  const [series, setSeries] = useState<TrendPoint[]>(() => {
    const pts: TrendPoint[] = [];
    const t0 = Date.now() - SERIES_SEED * 5000;
    for (let i = 0; i < SERIES_SEED; i++) {
      const wave = Math.sin(i / 3.1) * 380 + Math.sin(i / 1.7) * 160;
      const qps = Math.round(3900 + wave);
      pts.push({
        t: new Date(t0 + i * 5000).toLocaleTimeString("zh-CN", { hour12: false }),
        qps,
        tps: qps * TOKENS_PER_QUERY,
      });
    }
    return pts;
  });
  const lastQps = useRef<number | null>(null);
  useEffect(() => {
    if (!snap) { return; }
    const key = `${snap.capturedAt}-${snap.qps}`;
    if (lastQps.current === snap.qps && series.at(-1)?.qps === snap.qps) { return; }
    lastQps.current = snap.qps;
    setSeries((prev) => {
      const next = prev.length >= SERIES_CAP ? prev.slice(1) : prev.slice();
      next.push({
        t: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
        qps: snap.qps,
        tps: Math.round(snap.qps * TOKENS_PER_QUERY),
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap]);
  return series;
}

// ============================================================
// 监控范式子件
// ============================================================

function KpiCard({ testid, icon: Icon, chipColor, value, valueColor, label, delta }: {
  testid: string;
  icon: typeof Activity;
  chipColor: string;
  value: string;
  valueColor: string;
  label: string;
  delta: string | null;
}) {
  return (
    <div data-testid={testid} className="rounded-xl p-4 border border-[rgba(0,212,255,.1)] relative"
      style={{ background: "rgba(6,14,31,.6)" }}>
      <div className="flex items-start justify-between">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${chipColor}1f` }}>
          <Icon className="w-4 h-4" style={{ color: chipColor }} />
        </span>
        {delta && (
          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ color: "#00ff88", background: "rgba(0,255,136,.1)" }}>
            {delta}
          </span>
        )}
      </div>
      <div className="mt-2 font-semibold tracking-tight" style={{ color: valueColor, fontSize: "1.55rem" }}>{value}</div>
      <div className="text-xs text-white/45 mt-0.5">{label}</div>
    </div>
  );
}

const CHART_TOOLTIP_STYLE = {
  background: "rgba(6,14,31,.95)",
  border: "1px solid rgba(0,212,255,.25)",
  borderRadius: 10,
  fontSize: 12,
  color: "#e0f0ff",
};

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
  const degradedCount = upstreams.filter((u) => u.health === "yellow").length;
  const downCount = upstreams.filter((u) => u.health === "red").length;
  const primary = upstreams.find((u) => u.role === "primary");
  const clockText = now.toLocaleTimeString("zh-CN", { hour12: false });
  const series = useTrendSeries(snap);

  // KPI 环比（取序列末两点）
  const delta = (pick: (p: TrendPoint) => number): string | null => {
    if (series.length < 2) { return null; }
    const a = pick(series[series.length - 2]);
    const b = pick(series[series.length - 1]);
    if (!a) { return null; }
    const pct = ((b - a) / a) * 100;
    return `${pct >= 0 ? "↗" : "↘"} ${Math.abs(pct).toFixed(1)}%`;
  };

  // 负载环形数据（有流量份额的上游）
  const donutData = useMemo(
    () =>
      upstreams
        .filter((u) => (u.qps ?? 0) > 0)
        .map((u) => ({ name: u.upstream ?? u.id, value: u.qps ?? 0, role: u.role })),
    [upstreams],
  );
  const donutTotal = donutData.reduce((s, d) => s + d.value, 0);

  const liveEndpoints = GW_ENDPOINTS.filter((e) => e.status === "live").length;
  const navigate = useNavigate();
  const [executingAction, setExecutingAction] = useState<string | null>(null);
  const runQuickAction = (id: string) => {
    const route: Record<string, string> = {
      "open-matrix": "/matrix",
      "open-ai": "/ai",
      "open-diagnosis": "/ai-diagnosis",
      "open-models": "/models",
      "open-canary": "/canary",
      "open-playground": "/playground",
    };
    if (route[id]) navigate(route[id]);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto" data-testid="gateway-overview-page">
      {/* 告警横幅（监控中心范式：红=上游下线，黄=降级样例） */}
      {(downCount > 0 || snap?.degraded) && (
        <div data-testid="gw-alert-banner"
          className="mb-4 rounded-xl px-4 py-3 flex items-center gap-3 border"
          style={{
            background: downCount > 0 ? "rgba(255,51,102,.08)" : "rgba(255,221,0,.06)",
            borderColor: downCount > 0 ? "rgba(255,51,102,.35)" : "rgba(255,221,0,.3)",
          }}>
          <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: downCount > 0 ? "#ff3366" : "#ffdd00" }} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium" style={{ color: downCount > 0 ? "#ff3366" : "#ffdd00" }}>
              {downCount > 0
                ? `${downCount} 个上游已回退 — 熔断摘除（3 败摘除 · 30s 半开恢复）`
                : "网关不可达 · 面板展示样例数据（真实拓扑口径）"}
            </div>
            <div className="text-xs text-white/40 mt-0.5">
              检查 /api/gw 反代与 {GW_AUTH_HEADER} 配置；生产入口 {GW_PROD_ORIGIN}（chat + models 现役）
            </div>
          </div>
          <span className="text-xs shrink-0" style={{ color: downCount > 0 ? "#ff3366" : "#ffdd00" }}>
            {degradedCount > 0 ? `${degradedCount} 劣化` : ""}
          </span>
        </div>
      )}

      {/* 状态条（监控中心连接条范式） */}
      <div className="mb-4 rounded-xl px-4 py-2.5 flex items-center gap-5 flex-wrap border border-[rgba(0,212,255,.12)]"
        style={{ background: "rgba(6,14,31,.6)" }} data-testid="gw-status-strip">
        <span data-testid="gw-degraded-badge" className="px-3 py-1 rounded-full text-xs font-medium"
          style={{
            background: snap?.degraded ? "rgba(255,221,0,.15)" : "rgba(0,255,136,.12)",
            color: snap?.degraded ? "#ffdd00" : "#00ff88",
          }}>
          {snap?.degraded ? "◐ 样例模式" : "● 实时连接"}
        </span>
        <span className="text-xs text-white/55">TTFT P95 <b className="text-[#e0f0ff]">{primary?.ttftP95Ms != null ? `${primary.ttftP95Ms}ms` : "—"}</b></span>
        <span className="text-xs text-white/55">QPS <b className="text-[#e0f0ff]">{snap ? formatNum(snap.qps) : "—"}</b></span>
        <span className="text-xs text-white/55">吞吐 <b className="text-[#e0f0ff]">{snap ? `${formatNum(Math.round(snap.qps * TOKENS_PER_QUERY))}/s` : "—"}</b></span>
        <span className="text-xs text-white/35 ml-auto">
          数据基准：0379-World 设备-模型-API 矩阵 · 更新 {snap ? new Date(snap.capturedAt).toLocaleTimeString("zh-CN", { hour12: false }) : "—"}
        </span>
      </div>

      {/* 家族快捷操作阵（QuickActionGrid · FadeIn 错峰） */}
      <FadeIn delay={0.04} className="mb-4">
        <QuickActionGrid actions={GW_QUICK_ACTIONS} isExecuting={executingAction} onExecute={runQuickAction} />
      </FadeIn>

      {/* KPI 统计卡行（六卡，监控中心范式） */}
      <FadeIn delay={0.08}>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-4" data-testid="gw-kpi-row">
        <KpiCard testid="gw-kpi-qps" icon={Activity} chipColor="#00d4ff" value={snap ? formatNum(snap.qps) : "—"} valueColor="#00d4ff" label="QPS" delta={delta((p) => p.qps)} />
        <KpiCard testid="gw-kpi-ttft" icon={Timer} chipColor="#00ff88" value={primary?.ttftP95Ms != null ? `${primary.ttftP95Ms}ms` : "—"} valueColor="#00ff88" label="TTFT P95（旗舰）" delta={null} />
        <KpiCard testid="gw-kpi-online" icon={Radar} chipColor="#aa55ff" value={`${online}/${upstreams.length || 6}`} valueColor="#aa55ff" label="在线路由" delta={null} />
        <KpiCard testid="gw-kpi-tokens" icon={Coins} chipColor="#f59e0b" value={snap ? formatNum(snap.tokensToday) : "—"} valueColor="#f59e0b" label="今日 tokens" delta={delta((p) => p.tps)} />
        <KpiCard testid="gw-kpi-success" icon={ShieldCheck} chipColor="#00ff88" value={snap ? `${(snap.successRate * 100).toFixed(1)}%` : "—"} valueColor="#00ff88" label="成功率" delta={null} />
        <KpiCard testid="gw-kpi-rollback" icon={RotateCcw} chipColor="#ff3366" value={snap ? String(snap.rollbacks24h) : "—"} valueColor="#ff3366" label="24h 回滚" delta={null} />
      </div>
      </FadeIn>

      {/* 主区：趋势图（2/3）+ 上游池时钟（1/3 compact） */}
      <FadeIn delay={0.12}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
        <div data-testid="gw-trend-chart" className="lg:col-span-2 rounded-xl p-4 border border-[rgba(0,212,255,.1)]"
          style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white/85">推理吞吐趋势</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
              5s 采样 · 近 {SERIES_CAP} 点
            </span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={series} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="gqps" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ff88" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#00ff88" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gtps" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(0,212,255,.08)" vertical={false} />
              <XAxis dataKey="t" tick={{ fill: "rgba(224,240,255,.35)", fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={48} />
              <YAxis yAxisId="l" tick={{ fill: "rgba(224,240,255,.35)", fontSize: 10 }} tickLine={false} axisLine={false} width={52} />
              <YAxis yAxisId="r" orientation="right" hide />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area yAxisId="l" type="monotone" dataKey="qps" name="QPS" stroke="#00ff88" strokeWidth={1.8} fill="url(#gqps)" isAnimationActive={false} />
              <Area yAxisId="r" type="monotone" dataKey="tps" name="tokens/s" stroke="#00d4ff" strokeWidth={1.4} fill="url(#gtps)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 上游池时钟（家族身份元素 · compact） */}
        <div className="rounded-xl p-4 border border-[rgba(0,212,255,.1)]" style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-semibold text-white/85">上游池时钟</span>
            <span data-testid="gw-badge-online" className="px-2 py-0.5 rounded-full text-[10px]"
              style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
              在线 {online}/{upstreams.length || 6}
            </span>
          </div>
          <div className="flex items-center justify-center" data-testid="gw-clock">
            <svg width="100%" height="auto" viewBox="0 0 520 520" role="img" aria-label="上游池时钟" style={{ maxWidth: 340 }}>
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
          <div className="flex items-center justify-center gap-3 mt-1 flex-wrap">
            <span data-testid="gw-badge-tokens" className="px-2 py-0.5 rounded-full text-[10px]"
              style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
              今日 tokens {snap ? formatNum(snap.tokensToday) : "—"}
            </span>
            <span data-testid="gw-badge-success" className="px-2 py-0.5 rounded-full text-[10px]"
              style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>
              成功率 {snap ? `${(snap.successRate * 100).toFixed(1)}%` : "—"}
            </span>
          </div>
        </div>
      </div>
      </FadeIn>

      {/* 副区：负载环形 + 真实模型资产 + 端点矩阵 */}
      <FadeIn delay={0.16}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
        {/* 上游负载分布（环形） */}
        <div data-testid="gw-donut" className="rounded-xl p-4 border border-[rgba(0,212,255,.1)]" style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="text-sm font-semibold text-white/85 mb-1">上游负载分布</div>
          <ResponsiveContainer width="100%" height={190}>
            <PieChart>
              <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3} stroke="none" isAnimationActive={false}>
                {donutData.map((d) => (
                  <Cell key={d.name} fill={ROLE_COLOR[d.role] ?? "#00d4ff"} />
                ))}
              </Pie>
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1 mt-1">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: ROLE_COLOR[d.role] ?? "#00d4ff" }} />
                <span className="text-white/60 truncate flex-1">{d.name}</span>
                <span className="text-white/40">{donutTotal ? `${Math.round((d.value / donutTotal) * 100)}%` : "—"}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 真实模型资产（YYC3-MODELS-HUB du 实测口径） */}
        <div data-testid="gw-assets-table" className="lg:col-span-2 rounded-xl p-4 border border-[rgba(0,212,255,.1)]" style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white/85">真实模型资产 · NAS / Max 节点</span>
            <span className="text-[10px] text-white/35">du 实测口径 · YYC3-MODELS-HUB</span>
          </div>
          <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
            {REAL_MODEL_ASSETS.map((a) => (
              <div key={a.id} data-testid={`gw-asset-${a.id}`} className="rounded-lg px-3 py-2 border border-[rgba(255,255,255,.06)]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-white/85">{a.name}</span>
                  <span className="text-[10px] text-white/40">{a.spec}</span>
                  <span className="ml-auto text-[10px]" style={{ color: a.live ? "#00ff88" : "rgba(224,240,255,.4)" }}>
                    {a.role}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 flex-wrap text-[10px] text-white/40">
                  {a.nodes.map((n, i) => (
                    <span key={i} className="truncate">
                      <span style={{ color: n.node === "nas" ? "#8b9dc9" : "#f59e0b" }}>{n.node === "nas" ? "🛰️ NAS" : "⚡ Max"}</span>{" "}
                      {n.path}
                      {n.gb != null ? ` · ${n.gb}G` : ""}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </FadeIn>

      {/* 对外端点矩阵 + A2A 编队 */}
      <FadeIn delay={0.2}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4">
        <div data-testid="gw-endpoints-strip" className="rounded-xl p-4 border border-[rgba(0,212,255,.1)]" style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white/85">对外端点矩阵 · {GW_PROD_ORIGIN.replace("https://", "")}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(0,255,136,.1)", color: "#00ff88" }}>
              {GW_AUTH_HEADER} · {liveEndpoints}/{GW_ENDPOINTS.length} 现役
            </span>
          </div>
          <div className="space-y-1">
            {GW_ENDPOINTS.map((e) => (
              <div key={e.path} className="flex items-center gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: e.status === "live" ? "#00ff88" : "rgba(224,240,255,.25)" }} />
                <code className="text-[#00d4ff]/80">{e.path}</code>
                <span className="text-white/40 truncate">{e.label}</span>
                <span className="ml-auto text-[10px] shrink-0" style={{ color: e.status === "live" ? "#00ff88" : "rgba(224,240,255,.35)" }}>
                  {e.statusLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div data-testid="gw-a2a-strip" className="rounded-xl p-4 border border-[rgba(0,212,255,.1)]" style={{ background: "rgba(6,14,31,.6)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white/85">A2A Agent 编队 · 八位</span>
            <span className="text-[10px] text-white/35">心跳 {A2A_HEARTBEAT_TIMEOUT_S}s 超时离线 · /v1/a2a/agents</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {A2A_AGENTS.map((ag) => (
              <div key={ag.id} data-testid={`gw-agent-${ag.id}`} title={`${ag.role} · ${ag.layer} 层`}
                className="rounded-lg px-2.5 py-1.5 border border-[rgba(255,255,255,.06)] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: ag.deployed ? "#00ff88" : "#ffdd00" }} />
                <span className="text-[10px] text-white/80 truncate">{ag.name}</span>
                <code className="text-[9px] text-white/35 truncate hidden xl:inline">{ag.id}</code>
                <span className="ml-auto text-[10px] text-white/35 shrink-0">:{ag.port}</span>
              </div>
            ))}
            <div className="rounded-lg px-2.5 py-1.5 border border-[rgba(170,85,255,.25)] flex items-center gap-2 col-span-2">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "#aa55ff" }} />
              <code className="text-[10px] text-[#aa55ff]/90">a2a-governance</code>
              <span className="text-[10px] text-white/40">审计/预算三闸门（402/403/429）</span>
              <span className="ml-auto text-[10px] text-white/35">:{A2A_GOVERNANCE_PORT}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 上游明细卡（表内位平铺明细） */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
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
      </FadeIn>

      <p className="mt-6 text-xs text-white/35">
        亦师亦友亦伯乐，一言一语一协同 —— YYC³ Gateway · 0379-World 控制台
      </p>
    </div>
  );
}
