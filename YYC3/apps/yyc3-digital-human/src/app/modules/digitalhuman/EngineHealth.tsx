/**
 * @file: EngineHealth.tsx
 * @description: 引擎健康 · M4 MPS 产线进程只读观测（docker-observer 范式）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";
import { fetchEngineHealth, type EngineHealth as EngHealth } from "../../lib/manifest-bridge";

export function EngineHealth() {
  const [eng, setEng] = useState<EngHealth | null>(null);

  useEffect(() => {
    let alive = true;
    fetchEngineHealth().then((e) => { if (alive) { setEng(e); } });
    return () => { alive = false; };
  }, []);

  const pct = eng ? Math.round((eng.vramUsedGb / eng.vramTotalGb) * 100) : 0;

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-engine-page">
      <div className="flex items-center gap-3 mb-4">
        <h1 className="text-xl font-bold text-white/90">引擎健康</h1>
        {eng?.degraded && (
          <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>模拟徽标 · 探针位</span>
        )}
      </div>
      <div className="rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]">
        <div className="text-xs text-white/50">设备 · {eng?.device ?? "—"}</div>
        <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct > 80 ? "#ffdd00" : "#00ff88" }} />
        </div>
        <div className="mt-1 text-xs text-white/45" data-testid="dh-engine-vram">
          显存 {eng?.vramUsedGb ?? "—"}/{eng?.vramTotalGb ?? "—"} GB（{pct}%）· 排队 {eng?.queueDepth ?? "—"}
        </div>
      </div>
      <div className="mt-4 space-y-2" data-testid="dh-engine-processes">
        {(eng?.processes ?? []).map((p) => (
          <div key={p.pid} className="flex items-center justify-between rounded-lg px-4 py-2 bg-[rgba(6,14,31,.6)] border border-[#00d4ff22]">
            <span className="text-sm text-white/75">[{p.pid}] {p.name}</span>
            <span className="text-sm text-[#00ff88]">{p.gpuPct}%</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/35">E1 演进位：lib/h3_common.py 性能计时字段经 manifest 透出（单镜耗时/批次周期）</p>
    </div>
  );
}
