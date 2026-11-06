/**
 * @file: NorthStarDashboard.tsx
 * @description: 北极星看板 · 90 天 3 集 · ≤2 元/集 · 一致性 ≥80%（口径与远端 README 徽章一致）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { CD_NORTHSTAR } from "./pipeline-data";

export function NorthStarDashboard() {
  const ns = CD_NORTHSTAR;
  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="cd-northstar-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">北极星看板</h1>
        <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>样例模式</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl p-4 border border-[#00ff8833] bg-[rgba(6,14,31,.6)]" data-testid="cd-ns-episodes">
          <div className="text-xs text-white/50">90 天样片里程碑</div>
          <div className="mt-1 text-2xl font-bold text-[#00ff88]">{ns.episodesDone} / {ns.episodesTarget} 集</div>
        </div>
        <div className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]" data-testid="cd-ns-cost">
          <div className="text-xs text-white/50">单集成本红线</div>
          <div className="mt-1 text-2xl font-bold text-[#00d4ff]">¥{ns.costPerEpisodeNow.toFixed(2)} / ≤{ns.costPerEpisodeCeiling} 元</div>
        </div>
        <div className="rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]" data-testid="cd-ns-consistency">
          <div className="text-xs text-white/50">一致性红线</div>
          <div className="mt-1 text-2xl font-bold text-[#aa55ff]">{ns.consistencyNow}% / ≥{ns.consistencyFloor}%</div>
        </div>
        <div className="rounded-xl p-4 border border-[#ffdd0033] bg-[rgba(6,14,31,.6)]" data-testid="cd-ns-feasibility">
          <div className="text-xs text-white/50">可行性论证（远端口径）</div>
          <div className="mt-1 text-2xl font-bold text-[#ffdd00]">{ns.feasibilityScore} / 100</div>
        </div>
      </div>
      <p className="mt-4 text-xs text-white/35">核心关联曲线（返工次数×成本）随 E3 量化闭环接入 —— 验证「门禁投入换成本下降」假设。</p>
    </div>
  );
}
