/**
 * @file: api-config.ts
 * @description: 应用 API 端点配置壳 —— 逻辑源自 @yyc3/shared 工厂（P3 裁决：STORAGE_KEY 注入 + 广播/错误通道 DI）
 * @author: YanYuCloudCube Team
 * @version: v2.1.0
 * @created: 2026-02-26
 * @updated: 2026-11-07
 * @status: active
 * @tags: [lib],[api],[config]
 */

import { createApiConfig } from "@yyc3/shared/lib/api-config";
import { getSharedChannel } from "./broadcast-channel";
import { captureError } from "./error-handler";

const api = createApiConfig({
  storageKey: "yyc3:admin:api_endpoints",
  getSharedChannel,
  captureError,
});

export const getAPIConfig = api.getAPIConfig;
export const setAPIConfig = api.setAPIConfig;
export const setAPIConfigWithValidation = api.setAPIConfigWithValidation;
export const validateConfigUpdates = api.validateConfigUpdates;
export const resetAPIConfig = api.resetAPIConfig;
export const onAPIConfigChange = api.onAPIConfigChange;
export { ENDPOINT_META } from "@yyc3/shared/lib/api-config";

export { DEFAULT_WS_ENDPOINT } from "@yyc3/shared/lib/api-config";
export type { APIEndpoints } from "@yyc3/shared/lib/api-config";
export type { ConfigValidationResult, ConfigValidationError } from "@yyc3/shared/lib/api-config";
export type { SetAPIConfigOptions, SetAPIConfigResult } from "@yyc3/shared/lib/api-config";
export {
  validateAPIConfig,
  validatePartialAPIConfig,
  formatValidationErrors,
} from "@yyc3/shared/lib/api-config";
