/**
 * @file: provider-registry.ts
 * @description: 提供商声明式接入注册表 —— 回移自 YYC3-AI-API-Token-Console（Phase 3/Task 3.3，ragflow 思想重实现）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[provider-registry],[archive-backport]
 *
 * @details:
 * - 溯源：YYC3-AI-API-Token-Console @81268f2 `src/app/config/providers/`（该项目后期归档，
 *   本文件为其"AI 智能/模型管理"板块数据层的归档前置回移件）
 * - 新增提供商流程：编辑 config/builtin-providers.json → 校验/查询自动生效，零代码改动
 * - 字段与家族 ModelProviderDef（store/slices/provider-slice.ts）1:1 对齐，另含 protocol 五协议
 */

import rawProviders from "../config/builtin-providers.json";
import type { ModelProviderDef } from "../types";

export type ProviderProtocol = "chat" | "image" | "tts" | "video" | "score";

/** 注册表条目 = 家族 ModelProviderDef + protocol 协议族标注 */
export interface RegistryProvider extends ModelProviderDef {
  protocol?: ProviderProtocol;
}

export const REGISTRY_PROVIDERS: RegistryProvider[] = (
  rawProviders as RegistryProvider[]
).map((p) => ({ ...p, models: [...p.models] }));

/** 按 id 查询（含 yyc3-gateway 自有条目） */
export function findRegistryProvider(id: string): RegistryProvider | undefined {
  return REGISTRY_PROVIDERS.find((p) => p.id === id);
}

/** 按协议族筛选（chat/image/tts/video/score） */
export function providersByProtocol(protocol: ProviderProtocol): RegistryProvider[] {
  return REGISTRY_PROVIDERS.filter((p) => (p.protocol ?? "chat") === protocol);
}

/** 目录统计（/models 页目录卡数据源） */
export function registryStats(): { total: number; local: number; remote: number; byProtocol: Record<ProviderProtocol, number> } {
  const byProtocol: Record<ProviderProtocol, number> = { chat: 0, image: 0, tts: 0, video: 0, score: 0 };
  let local = 0;
  for (const p of REGISTRY_PROVIDERS) {
    byProtocol[p.protocol ?? "chat"] += 1;
    if (p.isLocal) { local += 1; }
  }
  return { total: REGISTRY_PROVIDERS.length, local, remote: REGISTRY_PROVIDERS.length - local, byProtocol };
}
