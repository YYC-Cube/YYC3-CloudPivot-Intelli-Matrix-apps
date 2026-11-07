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
      // 口径修订（2026-10-06，music 应用）：覆盖率分母 = 本应用真实运行面
      // （音乐域模块 + 音乐闭包 lib/hooks + 共享底座），非基线全域 ——
      // 继承全域会把 60+ 个其他域的未测 lib 计入分母导致失真（9%）。
      include: [
        "src/app/modules/ai-family/**/*.ts",
        "src/app/modules/ai-family/**/*.tsx",
        "src/app/lib/MusicEventBus.ts",
        "src/app/lib/SmartPlaylistGenerator.ts",
        "src/app/lib/VoiceCommandParser.ts",
        "src/app/lib/dmusic-resources.ts",
        "src/app/lib/LyricsGenerator.ts",
        "src/app/lib/EmotionMusicBridge.ts",
        // family-data-accessor 实际位于 modules/ai-family/lib（原 lib 路径为拆分遗留死引用）
        "src/app/hooks/useResponsive.ts",
      ],
      exclude: [
        "src/app/components/ui/**",
        "src/app/components/figma/**",
        "src/app/docs/**",
        "src/app/__tests__/**",
      ],
      // 门槛（2026-10-07 覆盖率 80% 专项四轮收官）：实测 76.03/54.69/60.53/71.65，
      // 向下取整锁底线。四轮累计 25.85→76.03（+50.2pp，694/694 全绿）。
      // 五轮尾程（lcov 定位）：FamilyMusic 模态内部 61 行 + CreationStudio 上传流程 40 行
      // = 101 行 ≈ 4pp 直达 80。
      thresholds: {
        lines: 80,
        functions: 70,
        branches: 68,
        statements: 77,
      },
      // 注：modules/ai-family 中非音乐子页组件已在 80% 专项中按运行时闭包清除
      // （AudioVisualizer/FamilyAnnouncer/useAIFamilyNav/ThemeSwitcher/LazyWrap），分母即真实运行面。
    },
  },
});
