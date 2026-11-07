/**
 * @file: ui-types.ts
 * @description: UI 组件公共类型壳 —— 全量类型源自 @yyc3/shared/types/ui-types（P3 拆分裁决：
 *               CommandCategory 为应用级命令面板类目，留本地定义）
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-04-20
 * @updated: 2026-11-07
 * @status: active
 * @tags: [types],[ui]
 */

export * from "@yyc3/shared/types/ui-types";

/** AI 助理系统命令类别（应用级） */
export type CommandCategory = "system" | "security" | "config" | "audit" | "data";
