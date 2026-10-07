/**
 * @file: ConsistencyLab.tsx
 * @description: 一致性实验室 · 北极星一致性 ≥80% 指标流（StoryDiffusion Consistent Self-Attention 口径位）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

import { CD_NORTHSTAR } from "./pipeline-data";

export function ConsistencyLab() {
  const now = CD_NORTHSTAR.consistencyNow;
  const floor = CD_NORTHSTAR.consistencyFloor;
  const ok = now >= floor;
  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="cd-consistency-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">一致性实验室</h1>
        <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>样例模式</span>
      </div>
      <div className="rounded-xl p-4 border bg-[rgba(6,14,31,.6)]"
        style={{ borderColor: ok ? "#00ff8844" : "#ff336644" }}>
        <div className="text-xs text-white/50">角色一致性（北极星红线 ≥{floor}%）</div>
        <div className="mt-1 text-3xl font-bold" style={{ color: ok ? "#00ff88" : "#ff3366" }} data-testid="cd-consistency-now">
          {now}%
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${now}%`, background: ok ? "#00ff88" : "#ff3366" }} />
        </div>
      </div>
      <p className="mt-4 text-xs text-white/35">口径：跨镜角色相似度（Consistent Self-Attention 类指标）· 按角色聚合热力随 E1 数据位接入。</p>
    </div>
  );
}
