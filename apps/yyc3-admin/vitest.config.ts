import { defineConfig } from "vitest/config";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    // P3：React 单实例去重（包内原子与应用同副本，消除双实例 hook 崩溃）
    dedupe: ["react", "react-dom"],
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
      // 门槛（2026-10-07 覆盖率 80% 专项测数）：实测 61.99/65.08/48.58/61.20（3,680/3,680 全绿，
      // 含演进会话 RBAC 引擎与其测试），向下取整锁防回归底线；80% 收窄待后续补测轮。
      thresholds: {
        lines: 61,
        functions: 65,
        branches: 48,
        statements: 61,
      },
    },
  },
});
