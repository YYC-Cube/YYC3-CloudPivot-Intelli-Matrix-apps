/**
 * @file: ReviewStudio.tsx
 * @description: 人工精评工作台 · 五档制精评 + 失败批次处置（E2 闭环 UI 演进位）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";
import { fetchDhManifest, type DhManifest } from "../../lib/manifest-bridge";

const GRADES = ["S", "A", "B", "C", "D"];

export function ReviewStudio() {
  const [manifest, setManifest] = useState<DhManifest | null>(null);
  const [grade, setGrade] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDhManifest().then((m) => { if (alive) { setManifest(m); } });
    return () => { alive = false; };
  }, []);

  const pending = (manifest?.batches ?? []).filter((b) => b.station === "review" && !b.failed);

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-review-page">
      <h1 className="text-xl font-bold text-white/90 mb-4">人工精评工作台</h1>
      <div className="rounded-xl p-4 border border-[#ffdd0033] bg-[rgba(6,14,31,.6)]">
        <div className="text-xs text-white/50">待精评批次（review 站）</div>
        <div className="mt-2 space-y-2" data-testid="dh-review-list">
          {pending.map((b) => (
            <div key={b.id} className="flex items-center justify-between">
              <span className="text-sm text-white/75">{b.id} · {b.prompt}</span>
              <span className="text-xs text-white/40">Seed {b.seed}</span>
            </div>
          ))}
          {pending.length === 0 && <div className="text-sm text-white/40">当前无待精评批次</div>}
        </div>
      </div>
      <div className="mt-4 rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
        <div className="text-xs text-white/50 mb-2">五档制快评（口径规范内）</div>
        <div className="flex gap-2" data-testid="dh-review-grades">
          {GRADES.map((g) => (
            <button key={g} onClick={() => setGrade(g)}
              className="px-4 py-1.5 rounded-full text-sm border"
              style={{
                borderColor: grade === g ? "#00ff88" : "rgba(0,212,255,.25)",
                color: grade === g ? "#00ff88" : "rgba(224,240,255,.65)",
              }}>
              {g}
            </button>
          ))}
        </div>
        {grade && <div className="mt-2 text-xs text-white/45" data-testid="dh-review-selected">已选 {grade} 档 · 回写状态机随 E2 接通</div>}
      </div>
      <p className="mt-4 text-xs text-white/35">E2 演进位：双帧对比 / 逐镜打分 / 报告自动生成（report_batchXX 范式）</p>
    </div>
  );
}
