import { defineConfig } from "vitest/config";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // P3：ui 原子唯一事实源 = @yyc3/ui（先于 @ 别名匹配）
      "@/components/ui": path.resolve(__dirname, "../../packages/ui/src"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: false,
    include: ["src/app/__tests__/**/*.test.{ts,tsx}"],
    testTimeout: 10000,

    environment: "jsdom",

    setupFiles: ["src/app/__tests__/setup.ts"],

    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "lcov", "json-summary"],
      reportsDirectory: "./coverage",
      include: [
        "src/app/lib/**/*.ts",
        "src/app/hooks/**/*.ts",
        "src/app/components/**/*.tsx",
        "src/app/types/**/*.ts",
      ],
      exclude: [
        "src/app/components/ui/**",
        "src/app/components/figma/**",
        "src/app/docs/**",
        "src/app/__tests__/**",
      ],
      // 门槛（2026-10-07 覆盖率 80% 专项）：实测 80.66/81.41/79.24/64.72，向下取整锁底线。
      // lines 达成 80% 目标（死代码 -2,125 行 + cte/inference/fs-full/ai-family-sync 四套件）。
      // 注：全量覆盖运行偶发单 worker OOM（StorageSyncStatus fork 超时），实测值已含该损耗。
      thresholds: {
        lines: 80,
        functions: 79,
        branches: 64,
        statements: 78,
      },
    },
  },
});
