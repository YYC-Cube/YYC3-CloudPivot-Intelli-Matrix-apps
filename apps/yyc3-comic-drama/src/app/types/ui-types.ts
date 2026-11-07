/**
 * @file: ui-types.ts
 * @description: UI 组件公共类型壳 —— 全量类型源自 @yyc3/shared（P3 拆分：CommandCategory 应用级留本地）
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-04-20
 * @updated: 2026-11-07
 * @status: active
 * @tags: [types],[ui]
 */

export * from "@yyc3/shared/types/ui-types";

/** AI 助理系统命令类别（应用级 · 漫剧域，与 ai-family 同源人格） */
export type CommandCategory = "family" | "plan" | "learn" | "fun" | "voice" | "data" | "cluster";
