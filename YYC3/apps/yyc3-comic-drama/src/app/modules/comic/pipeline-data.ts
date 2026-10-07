/**
 * @file: pipeline-data.ts
 * @description: 漫剧工场样例数据源 · 三级降级链的样例层（远端编排 SSE 真连位 E2 接通）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [comic-drama],[data],[sample]
 */

/** 八位拟人 Agent（人格名与远端编排层正名一致——知遇·伯乐 为远端正名） */
export const CD_AGENTS = [
  { id: "yanqi", name: "言启·千行", role: "意图路由", slot: "06:00" },
  { id: "yushu", name: "语枢·万物", role: "数据分析", slot: "07:30" },
  { id: "yujian", name: "预见·先知", role: "趋势预测", slot: "09:00" },
  { id: "zhiyu", name: "知遇·伯乐", role: "个性推荐", slot: "10:30" },
  { id: "yuanqi", name: "元启·天枢", role: "决策中枢", slot: "12:00" },
  { id: "zhiyun", name: "智云·守护", role: "安全审计", slot: "13:30" },
  { id: "gewu", name: "格物·宗师", role: "质量校验", slot: "15:00" },
  { id: "chuangxiang", name: "创想·灵韵", role: "创意润色", slot: "16:30" },
] as const;

/** 六阶段 */
export const CD_STAGES = ["小说", "分镜", "图像", "视频", "成片", "运营"] as const;
export type CdStage = (typeof CD_STAGES)[number];

/** 门禁 G0-G5 */
export const CD_GATES = [
  { id: "G0", label: "立项评审", pass: true },
  { id: "G1", label: "剧本门禁", pass: true },
  { id: "G2", label: "分镜门禁", pass: true },
  { id: "G3", label: "视听门禁", pass: true },
  { id: "G4", label: "合成交付", pass: true },
  { id: "G5", label: "运营闭环", pass: false },
] as const;

/** 北极星 */
export const CD_NORTHSTAR = {
  deadlineDays: 90,
  episodesTarget: 3,
  episodesDone: 0,
  costPerEpisodeCeiling: 2,
  costPerEpisodeNow: 1.6,
  consistencyFloor: 80,
  consistencyNow: 83,
  feasibilityScore: 88.4,
} as const;

/** 六阶段样例进度（在产/排队/完成） */
export const CD_STAGE_PROGRESS: Array<{ stage: CdStage; wip: number; queued: number; done: number }> = [
  { stage: "小说", wip: 0, queued: 0, done: 3 },
  { stage: "分镜", wip: 2, queued: 1, done: 2 },
  { stage: "图像", wip: 3, queued: 2, done: 1 },
  { stage: "视频", wip: 1, queued: 2, done: 0 },
  { stage: "成片", wip: 0, queued: 1, done: 0 },
  { stage: "运营", wip: 0, queued: 0, done: 0 },
];
