/**
 * env-config.ts — Token-Console 移植件 · 环境变量读取
 * 原件读 VITE_ 环境层；gateway 家族默认值兜底（缺失回落不报错）。
 */
const DEFAULTS: Record<string, string> = {
  OLLAMA_BASE_URL: "http://localhost:11434",
  OLLAMA_PROXY_PATH: "/ollama-proxy",
};

export function env(key: string): string {
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  const raw = meta.env?.[`VITE_${key}`];
  return raw ?? DEFAULTS[key] ?? "";
}
