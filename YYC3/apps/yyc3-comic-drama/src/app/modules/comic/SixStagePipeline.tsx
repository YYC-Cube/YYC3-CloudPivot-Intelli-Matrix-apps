/**
 * @file: SixStagePipeline.tsx
 * @description: 六阶段流水线 · 小说→分镜→图像→视频→成片→运营（在产/排队/完成三态）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 */

import { CD_STAGES, CD_STAGE_PROGRESS } from "./pipeline-data";

export function SixStagePipeline() {
  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="cd-pipeline-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">六阶段流水线</h1>
        <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>
          样例模式 · 编排 SSE 接入为 E2
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {CD_STAGES.map((s) => {
          const p = CD_STAGE_PROGRESS.find((x) => x.stage === s);
          return (
            <div key={s} data-testid={`cd-stage-${s}`}
              className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
              <div className="text-sm font-semibold text-white/85">{s}</div>
              <div className="mt-2 text-xs text-white/50 space-y-1">
                <div>在产 <span className="text-[#00ff88] font-bold">{p?.wip ?? 0}</span></div>
                <div>排队 {p?.queued ?? 0}</div>
                <div>完成 {p?.done ?? 0}</div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-white/35">门禁闸门：阶段跳转须 G 门禁绿灯（红弧不可跳段）——返工率 70% 痛点的工业化对冲。</p>
    </div>
  );
}
