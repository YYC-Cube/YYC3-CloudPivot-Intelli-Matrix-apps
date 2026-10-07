/**
 * @file: StoryboardDesk.tsx
 * @description: 分镜台 · 镜号墙（E1 数据位：分镜产物接入后从样例切真连）
 * @author: YanYuCloudCube Team
 * @version: v0.1.0
 * @created: 2026-10-07
 * @status: active
 */

const SHOTS = [
  { no: "EP1-001", desc: "开场·城市天际线晨光", stage: "图像" },
  { no: "EP1-002", desc: "主角入画·侧颜特写", stage: "视频" },
  { no: "EP1-003", desc: "对话正反打·双人中景", stage: "分镜" },
  { no: "EP1-004", desc: "转场·时间流逝蒙太奇", stage: "分镜" },
  { no: "EP1-005", desc: "高潮·群像合围", stage: "小说" },
  { no: "EP1-006", desc: "落幅·字幕卡", stage: "小说" },
];

export function StoryboardDesk() {
  return (
    <div className="p-6 max-w-[1080px] mx-auto" data-testid="cd-storyboard-page">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <h1 className="text-xl font-bold text-white/90">分镜台</h1>
        <span className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,221,0,.15)", color: "#ffdd00" }}>样例模式</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3" data-testid="cd-shot-wall">
        {SHOTS.map((s) => (
          <div key={s.no} data-testid={`cd-shot-${s.no}`}
            className="rounded-xl p-4 border border-[#aa55ff33] bg-[rgba(6,14,31,.6)]">
            <div className="text-sm font-semibold text-white/85">{s.no}</div>
            <div className="mt-1 text-xs text-white/55">{s.desc}</div>
            <div className="mt-2 text-xs" style={{ color: "#aa55ff" }}>当前阶段: {s.stage}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
