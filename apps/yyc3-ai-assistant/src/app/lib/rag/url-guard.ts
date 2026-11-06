/**
 * @file: url-guard.ts
 * @description: YYC³ AI Assistant · RAG 云端 embedding URL 安全闸 —— 仅放行 http/https 公网地址（拒绝环回/私网/保留地址，防 SSRF）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ai-assistant], [rag], [security]
 * @trace_id: YYC3-assistant-rag-embed-guard-20261007-001
 *
 * @brief: RAG 云端 embedding 提供方接入闸门（与 dev MCP 闸同构）：
 *         scheme 仅 http/https；拒绝 localhost（含伪装标签）、环回、私网、链路本地、
 *         CGNAT、本网段与保留地址；.local 保留后缀一律拒绝。
 */

// ============================================================
//  拒绝清单
// ============================================================

function ipv4ToInt(host: string): number | null {
  const parts = host.split(".");
  if (parts.length !== 4) { return null; }
  let out = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) { return null; }
    const n = Number(p);
    if (n > 255) { return null; }
    out = out * 256 + n;
  }
  return out;
}

function inCidr(ip: number, base: number, bits: number): boolean {
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ip & mask) === (base & mask);
}

/** IPv4 是否命中拒绝网段（int 核心，供映射地址复用） */
function isBlockedIpv4Int(ip: number): boolean {
  return (
    inCidr(ip, 0x00000000, 8) || // 0.0.0.0/8 本网络
    inCidr(ip, 0x7f000000, 8) || // 127.0.0.0/8 环回
    inCidr(ip, 0x0a000000, 8) || // 10.0.0.0/8 私网
    inCidr(ip, 0xac100000, 12) || // 172.16.0.0/12 私网
    inCidr(ip, 0xc0a80000, 16) || // 192.168.0.0/16 私网
    inCidr(ip, 0xa9fe0000, 16) || // 169.254.0.0/16 链路本地
    inCidr(ip, 0x64400000, 10) // 100.64.0.0/10 CGNAT
  );
}

function isBlockedIpv4(host: string): boolean {
  const ip = ipv4ToInt(host);
  return ip !== null && isBlockedIpv4Int(ip);
}

/** IPv6 字面量是否命中环回/链路本地/私网（常规前缀判定，含括号剥离） */
function isBlockedIpv6(rawHost: string): boolean {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "::" || host === "::1") { return true; }
  if (host.startsWith("fe80")) { return true; } // 链路本地
  if (host.startsWith("fc") || host.startsWith("fd")) { return true; } // 唯一本地 fc00::/7
  if (host.startsWith("::ffff:")) {
    // IPv4 映射地址：点分十进制或十六进制（Node 会归一化为 ::ffff:7f00:1 形态）均判定
    const embedded = host.slice(7);
    if (embedded.includes(".")) { return isBlockedIpv4(embedded); }
    const groups = embedded.split(":").filter(Boolean);
    if (groups.length >= 2) {
      const lo = parseInt(groups[groups.length - 1], 16);
      const hi = parseInt(groups[groups.length - 2], 16);
      if (Number.isFinite(lo) && Number.isFinite(hi)) {
        return isBlockedIpv4Int(((hi & 0xffff) * 65536 + (lo & 0xffff)) >>> 0);
      }
    }
    return false;
  }
  return false;
}

/**
 * 校验云端服务 URL：非法时抛错（含原因），合法返回规范化 URL。
 * 规则：仅 http/https；拒绝含 localhost 标签的主机名、环回/私网/链路本地/CGNAT/保留地址与 .local 后缀。
 */
export function assertPublicHttpUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`URL 无法解析: ${raw}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`协议不允许: ${url.protocol}（仅 http/https）`);
  }
  const host = url.hostname.toLowerCase();
  if (!host) { throw new Error("主机名为空"); }
  if (host.split(".").includes("localhost") || host.endsWith(".local")) {
    // 任何含 localhost 标签的主机名（含 localhost.example 等伪装形态）一律拒绝
    throw new Error(`主机被安全闸拒绝（环回/保留后缀）: ${host}`);
  }
  if (host.includes(":") || (host.startsWith("[") && host.endsWith("]"))) {
    if (isBlockedIpv6(host)) { throw new Error(`IPv6 地址被安全闸拒绝: ${host}`); }
  } else {
    const ip = ipv4ToInt(host);
    if (ip !== null && isBlockedIpv4(host)) { throw new Error(`IP 地址被安全闸拒绝（私网/保留）: ${host}`); }
  }
  return url;
}

/** 便捷判定（不抛错） */
export function isPublicHttpUrl(raw: string): boolean {
  try {
    assertPublicHttpUrl(raw);
    return true;
  } catch {
    return false;
  }
}
