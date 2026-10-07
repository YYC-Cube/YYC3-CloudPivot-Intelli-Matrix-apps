/**
 * @file: SeedVault.tsx
 * @description: Seed 库 · 最优 Seed 回写记录 + 推荐证据链位
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";
import { fetchDhManifest, type DhManifest } from "../../lib/manifest-bridge";

export function SeedVault() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDhManifest().then((m) => { if (alive) { setManifest(m); } });
    return () => { alive = false; };
  }, []);

  const top = [...(manifest?.batches ?? [])]
    .filter((b) => b.lipsyncScore != null)
    .sort((a, b) => (b.lipsyncScore ?? 0) - (a.lipsyncScore ?? 0))
    .slice(0, 5);

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-seeds-page">
      <h1 className="text-xl font-bold text-white/90 mb-4">Seed 库 · 最优回写候选</h1>
      <div className="space-y-2" data-testid="dh-seed-list">
        {top.map((b, i) => (
          <div key={b.id} className="flex items-center justify-between rounded-lg px-4 py-2 bg-[rgba(6,14,31,.6)] border border-[#00ff8822]">
            <span className="text-sm text-white/75">#{i + 1} · {b.id} · Seed {b.seed}</span>
            <span className="text-sm font-semibold text-[#00ff88]">{b.lipsyncScore?.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/35">E1 演进位：Seed-评分-提示词三维关联推荐（附历史证据链，不可解释不输出）</p>
    </div>
  );
}
