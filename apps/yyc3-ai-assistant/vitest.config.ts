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
      // 口径（范式 23）：分母 = AI Assistant 运行面（assistant/chat/ai 模块 + AI 底座闭包 lib/hooks）
      include: [
        "src/app/modules/assistant/**/*.ts",
        "src/app/modules/assistant/**/*.tsx",
        "src/app/modules/chat/**/*.tsx",
        "src/app/modules/ai/**/*.tsx",
        "src/app/hooks/useBigModelSDK.ts",
        "src/app/hooks/useModelProvider.ts",
        "src/app/hooks/useAIDiagnostics.ts",
        "src/app/lib/inference-engine.ts",
        "src/app/lib/connection-test-engine.ts",
        "src/app/lib/ai-service-manager.ts",
        "src/app/lib/ollama-url.ts",
        "src/app/lib/api-config.ts",
      ],
      exclude: [
        "src/app/components/ui/**",
        "src/app/components/figma/**",
        "src/app/docs/**",
        "src/app/__tests__/**",
      ],
      // 门槛（2026-10-07 覆盖率 80% 专项）：实测 80.84/75.06/78.79/66.42，向下取整锁底线。
      // lines 达成 80% 目标；statements/functions/branches 尾程见专项报告 §五。
      thresholds: {
        lines: 80,
        functions: 74,
        branches: 65,
        statements: 78,
      },
    },
  },
});
