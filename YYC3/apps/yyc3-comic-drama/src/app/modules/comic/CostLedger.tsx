/**
 * @file: CostLedger.tsx
 * @description: 成本台账 · 单集 ≤2 元红线（80% 黄线预警）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { CD_NORTHSTAR } from "./pipeline-data";

export function CostLedger() {
  const now = CD_NORTHSTAR.costPerEpisodeNow;
  const ceiling = CD_NORTHSTAR.costPerEpisodeCeiling;
  const pct = Math.round((now / ceiling) * 100);
  const warn = pct >= 80;
  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="cd-cost-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">成本台账</h1>
        {warn && <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>黄线预警 · ≥80%</span>}
      </div>
      <div className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
        <div className="text-xs text-white/50">单集成本 / 红线 ≤{ceiling} 元</div>
        <div className="mt-1 text-3xl font-bold text-[#00d4ff]" data-testid="cd-cost-now">¥{now.toFixed(2)}</div>
        <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: warn ? "#ffdd00" : "#00ff88" }} data-testid="cd-cost-bar" />
        </div>
        <div className="mt-1 text-[10px] text-white/35">生成调用 + 算力时长折算（样例口径）</div>
      </div>
    </div>
  );
}
