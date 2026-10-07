/**
 * @file: LipSyncBoard.tsx
 * @description: 口型评分台 · SyncNet 双后端分数分布（离线质量闸口径）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";
import { fetchDhManifest, type DhManifest } from "../../lib/manifest-bridge";

export function LipSyncBoard() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDhManifest().then((m) => { if (alive) { setManifest(m); } });
    return () => { alive = false; };
  }, []);

  const scored = (manifest?.batches ?? []).filter((b) => b.lipsyncScore != null);

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-scores-page">
      <div className="flex items-center gap-3 mb-4">
        <h1 className="text-xl font-bold text-white/90">口型评分台</h1>
        {manifest?.degraded && (
          <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>样例模式</span>
        )}
      </div>
      <div className="rounded-xl p-4 border border-[#00ff8833] bg-[rgba(6,14,31,.6)]">
        <div className="text-xs text-white/50">批次均分（SyncNet 离线评分口径）</div>
        <div className="mt-1 text-3xl font-bold text-[#00ff88]" data-testid="dh-lipsync-avg">
          {manifest ? manifest.lipsyncAvg.toFixed(2) : "—"}
        </div>
      </div>
      <div className="mt-4 space-y-2" data-testid="dh-lipsync-list">
        {scored.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-lg px-4 py-2 bg-[rgba(6,14,31,.6)] border border-[#00d4ff22]">
            <span className="text-sm text-white/75">{b.id} · {b.prompt}</span>
            <span className="text-sm font-semibold" style={{ color: (b.lipsyncScore ?? 0) >= 0.8 ? "#00ff88" : "#ffdd00" }}>
              {(b.lipsyncScore ?? 0).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/35">口径规范：SyncNet 离线评分（质量闸）与 MuseTalk 类实时口型（交互预览）分层，不混用。</p>
    </div>
  );
}
