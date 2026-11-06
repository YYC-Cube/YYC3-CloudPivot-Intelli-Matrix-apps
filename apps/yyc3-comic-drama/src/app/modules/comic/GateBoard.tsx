/**
 * @file: GateBoard.tsx
 * @description: 门禁看板 · G0-G5 状态与绿灯率（远端 README 徽章口径一致）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 */

import { CD_GATES } from "./pipeline-data";

export function GateBoard() {
  const pass = CD_GATES.filter((g) => g.pass).length;
  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="cd-gates-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">门禁看板</h1>
        <span data-testid="cd-gate-rate" className="px-3 py-1 rounded-full text-xs"
          style={{ background: "rgba(0,255,136,.12)", color: "#00ff88" }}>
          绿灯率 {pass}/{CD_GATES.length}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3" data-testid="cd-gate-list">
        {CD_GATES.map((g) => (
          <div key={g.id} data-testid={`cd-gate-${g.id}`}
            className="rounded-xl p-4 border bg-[rgba(6,14,31,.6)]"
            style={{ borderColor: g.pass ? "#00ff8844" : "#ffdd0044" }}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white/85">{g.id}</span>
              <span className="text-xs px-2 py-0.5 rounded-full"
                style={{ color: g.pass ? "#00ff88" : "#ffdd00", background: g.pass ? "#00ff881a" : "#ffdd001a" }}>
                {g.pass ? "绿灯" : "进行中"}
              </span>
            </div>
            <div className="mt-1 text-xs text-white/50">{g.label}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/35">E3 演进位：门禁状态变更 → 浮窗提醒 → 处置工单（family-automation-engine 触发器范式承接）</p>
    </div>
  );
}
