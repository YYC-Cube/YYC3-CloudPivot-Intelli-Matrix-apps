/**
 * @file: apply-custom-theme.ts
 * @description: 自定义主题应用器 — 启动/保存时读取 ui-prefs-slice.customTheme 并写入 :root CSS 变量
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-08
 * @status: active
 * @tags: [theme],[css-vars]
 *
 * @details:
 * - ThemeCustomizer 保存的 {colors, typography, radius} 映射到 theme.css 的语义变量
 * - colors 键为 camelCase（primaryForeground/chart1/sidebarPrimary）→ kebab-case 变量名
 * - 未持久化的维度（shadow/branding.backgroundUrl/lightness）暂不落地，保持默认
 */

import { useUIPrefsSlice } from "../../../store/slices/ui-prefs-slice";

function toCSSVarName(key: string): string {
  return `--${key
    .replace(/([a-z])(\d)/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()}`;
}

export function applyCustomTheme(): void {
  if (typeof document === "undefined") { return; }
  const theme = useUIPrefsSlice.getState().customTheme;
  if (!theme) { return; }
  const root = document.documentElement.style;

  const colors = theme.colors as Record<string, unknown> | undefined;
  if (colors && typeof colors === "object") {
    for (const [key, value] of Object.entries(colors)) {
      if (typeof value === "string" && value) {
        root.setProperty(toCSSVarName(key), value);
      }
    }
  }

  const typography = theme.typography as { sansSerif?: string; mono?: string } | undefined;
  if (typography?.sansSerif) { root.setProperty("--font-family-body", typography.sansSerif); }
  if (typography?.mono) { root.setProperty("--font-family-mono", typography.mono); }

  const radius = Number(theme.radius);
  if (Number.isFinite(radius) && radius > 0) {
    root.setProperty("--radius-sm", `${(radius * 0.5).toFixed(3)}rem`);
    root.setProperty("--radius-md", `${radius.toFixed(3)}rem`);
    root.setProperty("--radius-lg", `${(radius * 1.5).toFixed(3)}rem`);
    root.setProperty("--radius-xl", `${(radius * 2).toFixed(3)}rem`);
  }
}
