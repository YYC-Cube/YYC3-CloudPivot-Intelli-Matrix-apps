/**
 * @file: BatchExplorer.tsx
 * @description: 批次浏览器 · manifest 批次卡墙（首帧墙语义）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";
import { fetchDhManifest, STATION_LABEL, type DhManifest } from "../../lib/manifest-bridge";

export function BatchExplorer() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDhManifest().then((m) => { if (alive) { setManifest(m); } });
    return () => { alive = false; };
  }, []);

  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="dh-batches-page">
      <div className="flex items-center gap-3 mb-4">
        <h1 className="text-xl font-bold text-white/90">批次浏览器</h1>
        {manifest?.degraded && (
          <span data-testid="dh-degraded-badge" className="px-3 py-1 rounded-full text-xs"
            style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>样例模式 · manifest 不可达</span>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(manifest?.batches ?? []).map((b) => (
          <div key={b.id} data-testid={`dh-batch-card-${b.id}`} className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
            <div className="text-sm font-semibold text-white/85">{b.id}</div>
            <div className="mt-1 text-xs text-white/55">{b.prompt}</div>
            <div className="mt-1 text-xs text-white/40">站点: {STATION_LABEL[b.station]} · Seed {b.seed}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/35">E1 数据桥演进位：output_batchXX 增量扫描（library-scanner 范式）</p>
    </div>
  );
}
