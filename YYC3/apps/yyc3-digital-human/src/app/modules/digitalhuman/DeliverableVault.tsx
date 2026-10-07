/**
 * @file: DeliverableVault.tsx
 * @description: 成片导出位 · 产物资产库（E4 演进位，music 播放器回移承接）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { fetchDhManifest, STATION_LABEL, type DhManifest } from "../../lib/manifest-bridge";
import { useEffect, useState } from "react";

export function DeliverableVault() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDhManifest().then((m) => { if (alive) { setManifest(m); } });
    return () => { alive = false; };
  }, []);

  const exported = (manifest?.batches ?? []).filter((b) => b.station === "export");

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-deliverables-page">
      <h1 className="text-xl font-bold text-white/90 mb-4">成片导出位</h1>
      <div className="space-y-2" data-testid="dh-deliverable-list">
        {exported.map((b) => (
          <div key={b.id} className="rounded-lg px-4 py-2 bg-[rgba(6,14,31,.6)] border border-[#aa55ff22] flex items-center justify-between">
            <span className="text-sm text-white/75">{b.id} · {b.prompt}</span>
            <span className="text-xs" style={{ color: "#aa55ff" }}>{STATION_LABEL[b.station]}完成</span>
          </div>
        ))}
        {exported.length === 0 && <div className="text-sm text-white/40">暂无到站成片</div>}
      </div>
      <p className="mt-4 text-xs text-white/35">E4 演进位：播放器件回移（视频预览/按批导出/家族分发至 comic-drama）</p>
    </div>
  );
}
