/**
 * api-config.ts — Token-Console 移植件 · 网关配置读取
 * 原件读本地存储的网关管理配置；gateway 家族以 0379-World 生产常量为真源。
 */
export interface GatewayConsoleConfig {
  gatewayBase: string;
  gatewayAdminKey: string;
}

export function getGatewayConfig(): GatewayConsoleConfig {
  let adminKey = "";
  try {
    adminKey = localStorage.getItem("yyc3.gateway.adminKey") ?? "";
  } catch {
    adminKey = "";
  }
  return {
    gatewayBase: "https://api.0379.world",
    gatewayAdminKey: adminKey,
  };
}
