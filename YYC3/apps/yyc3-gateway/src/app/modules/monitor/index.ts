/**
 * @file: index.ts
 * @description: Monitor 模块 barrel · gateway 裁剪后仅保留观测页与模型选型器
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-07-25
 * @updated: 2026-10-07
 * @status: active
 * @tags: [module],[monitor],[barrel]
 */

// 观测（gateway /prometheus 路由沿用）
export { PrometheusPage } from './PrometheusPage';

// 模型选型器（gateway /playground 复用）
export { UnifiedModelSelector } from './UnifiedModelSelector';
