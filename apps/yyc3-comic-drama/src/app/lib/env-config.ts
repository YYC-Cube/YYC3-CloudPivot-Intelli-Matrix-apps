/**
 * @file: env-config.ts
 * @description: 应用环境配置壳 —— 逻辑源自 @yyc3/shared 工厂（P3 裁决：IDB_NAME+品牌名注入。
 *               ⚠ IDB 沿用历史值 yyc3_ai_family（复制遗留，数据不可逆原样保留，M1 评估迁移））
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-04-08
 * @updated: 2026-11-07
 * @status: active
 * @tags: [lib]
 */

import { createEnvConfig } from "@yyc3/shared/lib/env-config";

const api = createEnvConfig({
  idbName: "yyc3_ai_family",
  systemName: "YYC³ Comic Drama",
  systemVersion: "1.0.0",
});

export const env = api.env;
export const getEnvConfig = api.getEnvConfig;
export const setEnvConfig = api.setEnvConfig;
export const resetEnvConfig = api.resetEnvConfig;
export const exportEnvConfig = api.exportEnvConfig;
export const importEnvConfig = api.importEnvConfig;
export const onEnvConfigChange = api.onEnvConfigChange;

export type { EnvConfig } from "@yyc3/shared/lib/env-config";
