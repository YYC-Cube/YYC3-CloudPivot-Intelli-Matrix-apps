/**
 * zh-dict.ts — Token-Console 移植件 i18n 垫片
 * =========================================================
 * 移植组件原文案走 useI18n/t(key, params)；gateway 家族约定为硬编码中文，
 * 故以语言包直查垫片保持文案 1:1（设计完全复用，去 i18n 管线）。
 * 支持 {n} 插值；缺失键回退键名（开发期可见，不抛错）。
 */
import zhCN from "./tc-zh";

type Dict = Record<string, unknown>;

function walk(dict: Dict, key: string): string | undefined {
  let cur: unknown = dict;
  for (const seg of key.split(".")) {
    if (cur && typeof cur === "object" && seg in (cur as Dict)) {
      cur = (cur as Dict)[seg];
    } else {
      return undefined;
    }
  }
  return typeof cur === "string" ? cur : undefined;
}

function interpolate(tpl: string, params?: Record<string, string | number>): string {
  if (!params) return tpl;
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m
  );
}

/** 翻译垫片：与 Token-Console useI18n 的 t() 调用形态兼容 */
export const zhT = (key: string, params?: Record<string, string | number>): string => {
  const hit = walk(zhCN as unknown as Dict, key);
  return interpolate(hit ?? key, params);
};
