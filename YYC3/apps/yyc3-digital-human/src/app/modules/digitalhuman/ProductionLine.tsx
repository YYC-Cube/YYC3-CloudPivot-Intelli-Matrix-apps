/**
 * @file: ProductionLine.tsx
 * @description: 产线时钟（核心页）· 八站点环布 × 批次指针 × 中央产线心跳
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [digital-human],[production-line],[clock]
 *
 * 设计溯源：AI-Family 时钟布局核心页 → 语义置换为「批次行进」：
 * 八站点=产线八站位，指针=当前批次所处站点（走完一圈=一批交付），
 * 中央=当日批次进度+实时时钟，顶部三徽标=批次/口型均分/显存。
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { FadeIn } from "../shared/FadeIn";
import { QuickActionGrid } from "../shared/QuickActionGrid";
import type { OperationItem } from "../../types";
import {
  fetchDhManifest,
  STATION_SEQUENCE,
  STATION_LABEL,
  type DhManifest,
  type StationId,
} from "../../lib/manifest-bridge";

/** 八站点钟点位（每 45° 一站，12 点位起顺时针） */
const STATION_ANGLE: Record<StationId, number> = {
  generate: -90,
  lipsync: -45,
  review: 0,
  analyze: 45,
  seed: 90,
  archive: 135,
  export: 180,
  engine: 225,
};

const STATION_COLOR: Record<StationId, string> = {
  generate: "#00d4ff",
  lipsync: "#aa55ff",
  review: "#ffdd00",
  analyze: "#00ff88",
  seed: "#00ff88",
  archive: "#00d4ff",
  export: "#aa55ff",
  engine: "#ff6600",
};

function stationState(station: StationId, manifest: DhManifest): "green" | "yellow" | "red" | "gray" {
  const at = manifest.batches.filter((b) => b.station === station);
  if (at.some((b) => b.failed)) { return "red"; }
  if (at.length > 0) { return "green"; }
  return manifest.batchesToday > 0 ? "gray" : "gray";
}

/** 家族快捷操作阵（QuickActionGrid · DH 产线语义） */
const DH_QUICK_ACTIONS: OperationItem[] = [
  { id: "open-batches", category: "task", label: "批次管理", description: "数字人批次队列", icon: "FileText", status: "pending" },
  { id: "open-scores", category: "task", label: "口型评分", description: "lipsync 质量分", icon: "HeartPulse", status: "pending" },
  { id: "open-review", category: "task", label: "复核台", description: "人工抽检复核", icon: "RefreshCw", status: "pending" },
  { id: "open-seeds", category: "node", label: "种子库", description: "素材种子管理", icon: "Upload", status: "pending" },
  { id: "open-engine", category: "node", label: "引擎舱", description: "M4 MPS 推理引擎", icon: "Play", status: "pending" },
  { id: "open-deliverables", category: "system", label: "交付物", description: "成片归档与导出", icon: "Download", status: "pending" },
];

const DH_ACTION_ROUTES: Record<string, string> = {
  "open-batches": "/batches",
  "open-scores": "/scores",
  "open-review": "/review",
  "open-seeds": "/seeds",
  "open-engine": "/engine",
  "open-deliverables": "/deliverables",
};

export function ProductionLine() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let alive = true;
    const load = () => { fetchDhManifest().then((m) => { if (alive) { setManifest(m); } }); };
    load();
    const t1 = setInterval(load, 8000);
    const t2 = setInterval(() => setNow(new Date()), 1000);
    return () => { alive = false; clearInterval(t1); clearInterval(t2); };
  }, []);

  const navigate = useNavigate();
  const [executingAction, setExecutingAction] = useState<string | null>(null);
  const runQuickAction = (id: string) => {
    if (DH_ACTION_ROUTES[id]) { navigate(DH_ACTION_ROUTES[id]); }
  };

  const current = manifest?.batches.find((b) => b.id === manifest.currentBatchId) ?? manifest?.batches[0] ?? null;
  const currentStation: StationId = current?.station ?? "generate";
  const handAngle = STATION_ANGLE[currentStation];
  const clockText = now.toLocaleTimeString("zh-CN", { hour12: false });

  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="dh-production-page">
      {/* 顶部三徽标 + 降级徽标 */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span data-testid="dh-badge-batches" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,212,255,.12)", color: "#00d4ff" }}>
          批次 {manifest?.batchesToday ?? "—"}/{manifest?.batchesTotal ?? "—"}
        </span>
        <span data-testid="dh-badge-lipsync" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
          口型均分 {manifest ? manifest.lipsyncAvg.toFixed(2) : "—"}
        </span>
        <span data-testid="dh-badge-engine" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(170,85,255,.12)", color: "#aa55ff" }}>
          M4 MPS 产线
        </span>
        {manifest?.degraded && (
          <span data-testid="dh-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
            样例模式 · manifest 不可达
          </span>
        )}
      </div>

      {/* 家族快捷操作阵（QuickActionGrid · FadeIn 错峰） */}
      <FadeIn delay={0.04} className="mb-4">
        <QuickActionGrid actions={DH_QUICK_ACTIONS} isExecuting={executingAction} onExecute={runQuickAction} />
      </FadeIn>

      <FadeIn delay={0.08}>
      {/* 产线时钟 */}
      <div className="flex items-center justify-center" data-testid="dh-clock">
        <svg width="520" height="520" viewBox="0 0 520 520" role="img" aria-label="产线时钟">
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

          {/* 指针：当前批次所处站点 */}
          <line
            x1="260" y1="260"
            x2={260 + 190 * Math.cos((handAngle * Math.PI) / 180)}
            y2={260 + 190 * Math.sin((handAngle * Math.PI) / 180)}
            stroke="#00d4ff" strokeWidth="3" strokeLinecap="round"
            data-testid="dh-clock-hand"
          />

          {/* 八站点 */}
          {STATION_SEQUENCE.map((s) => {
            const a = (STATION_ANGLE[s] * Math.PI) / 180;
            const cx = 260 + 170 * Math.cos(a);
            const cy = 260 + 170 * Math.sin(a);
            const st = stationState(s, manifest ?? { batches: [] as never[], batchesToday: 0 } as unknown as DhManifest);
            const color = st === "green" ? "#00ff88" : st === "red" ? "#ff3366" : st === "yellow" ? "#ffdd00" : "rgba(224,240,255,.3)";
            return (
              <g key={s} data-testid={`dh-station-${s}`}>
                <circle cx={cx} cy={cy} r="34" fill="rgba(6,14,31,.9)" stroke={color} strokeWidth={s === currentStation ? 2.5 : 1.5} />
                <circle cx={cx + 24} cy={cy - 24} r="5" fill={color} data-testid={`dh-station-dot-${s}`} />
                <text x={cx} y={cy + 4} textAnchor="middle" fill="#e0f0ff" fontSize="11" fontWeight="600">{STATION_LABEL[s]}</text>
                <text x={cx} y={cy + 52} textAnchor="middle" fill="rgba(224,240,255,.5)" fontSize="9.5">
                  {manifest?.batches.filter((b) => b.station === s).length ?? 0} 批在站
                </text>
              </g>
            );
          })}

          {/* 中央产线心跳 */}
          <circle cx="260" cy="260" r="62" fill="rgba(6,14,31,.95)" stroke="rgba(0,212,255,.4)" strokeWidth="1.5" />
          <text x="260" y="250" textAnchor="middle" fill="#00ff88" fontSize="15" fontWeight="700" data-testid="dh-center-progress">
            {manifest ? `${manifest.batchesToday}/${manifest.batchesTotal} 批` : "—"}
          </text>
          <text x="260" y="274" textAnchor="middle" fill="#00d4ff" fontSize="16" fontWeight="600" data-testid="dh-center-clock">
            {clockText}
          </text>
          <text x="260" y="294" textAnchor="middle" fill="rgba(224,240,255,.45)" fontSize="9">
            {current ? `${current.id} · ${STATION_LABEL[current.station]}` : "当前批次待探测"}
          </text>
        </svg>
      </div>
      </FadeIn>

      {/* 站点明细（首帧墙语义：批次卡） */}
      <FadeIn delay={0.12}>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(manifest?.batches ?? []).map((b) => (
          <div key={b.id} data-testid={`dh-batch-card-${b.id}`}
            className="rounded-xl p-4 border"
            style={{
              borderColor: b.failed ? "#ff336644" : `${STATION_COLOR[b.station]}44`,
              background: "rgba(6,14,31,.6)",
            }}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white/85">{b.id}</span>
              <span className="text-xs px-2 py-0.5 rounded-full"
                style={{ color: b.failed ? "#ff3366" : STATION_COLOR[b.station], background: `${b.failed ? "#ff3366" : STATION_COLOR[b.station]}1a` }}>
                {b.failed ? "失败待处置" : STATION_LABEL[b.station]}
              </span>
            </div>
            <div className="mt-2 text-xs text-white/55">{b.prompt}</div>
            <div className="mt-1 text-xs text-white/40 flex gap-4">
              <span>Seed: {b.seed}</span>
              <span>口型: {b.lipsyncScore != null ? b.lipsyncScore.toFixed(2) : "—"}</span>
            </div>
          </div>
        ))}
      </div>

      </FadeIn>

      <p className="mt-6 text-xs text-white/35">
        五步闭环：批量生成 → 口型评分 → 人工精评 → 报告分析 → Seed 回写 —— YYC³ Digital Human · MiniMax-H3 工作台
      </p>
    </div>
  );
}
