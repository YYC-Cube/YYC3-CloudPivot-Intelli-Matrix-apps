/**
 * @file: gateway-admin.ts
 * @description: YYC³ 网关（0379-World）管理面配置 —— 回移自 YYC3-AI-API-Token-Console lib/api-config.ts GATEWAY_DEFAULTS 块
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[admin],[archive-backport]
 *
 * @details:
 * - 默认走同源 /api/gw 服务端代理（deploy/server.mjs GW_HOST/GW_PORT；
 *   Token-Console 形态为 console-server.mjs :3100 注入 ADMIN key，浏览器零暴露）；
 * - 内网直连可改 http://<NAS>:8000/v1 + 真实 sk-admin 密钥；
 * - 凭据一律运行时输入/localStorage，源码与测试零凭据字面量。
 */

export const GATEWAY_DEFAULTS = {
  /** OpenAI 兼容 base（默认=本地反代同源路径） */
  gatewayBase: "/api/gw/v1",
  /** 管理面密钥：代理模式下填任意占位（服务端覆盖）；直连模式填真实 sk-admin */
  gatewayAdminKey: "proxy",
  /** OpenAI 兼容调用密钥（chat 用） */
  gatewayApiKey: "",
};

const GATEWAY_KEY = "yyc3:gateway:gateway_config";

let _gateway: typeof GATEWAY_DEFAULTS = (() => {
  try {
    const raw = localStorage.getItem(GATEWAY_KEY);
    if (raw) { return { ...GATEWAY_DEFAULTS, ...JSON.parse(raw) }; }
  } catch { /* ignore */ }
  return { ...GATEWAY_DEFAULTS };
})();

const _listeners: Array<(g: typeof GATEWAY_DEFAULTS) => void> = [];

export function getGatewayConfig(): typeof GATEWAY_DEFAULTS {
  return _gateway;
}

export function setGatewayConfig(updates: Partial<typeof GATEWAY_DEFAULTS>): typeof GATEWAY_DEFAULTS {
  _gateway = { ..._gateway, ...updates };
  try { localStorage.setItem(GATEWAY_KEY, JSON.stringify(_gateway)); } catch { /* ignore */ }
  for (const fn of _listeners) { try { fn(_gateway); } catch { /* ignore */ } }
  return _gateway;
}

export function onGatewayConfigChange(fn: (g: typeof GATEWAY_DEFAULTS) => void): () => void {
  _listeners.push(fn);
  return () => {
    const i = _listeners.indexOf(fn);
    if (i >= 0) { _listeners.splice(i, 1); }
  };
}
