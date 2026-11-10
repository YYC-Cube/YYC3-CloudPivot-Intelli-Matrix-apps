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
      // 门槛（2026-10-07 覆盖率 80% 专项五轮收官）：实测 79.34/61.80/62.88/75.55，
      // 向下取整锁底线。五轮累计 25.85→79.34（+53.5pp，711/711 全绿）。
      // 六轮尾程（lcov 定位）：useAudioEngine 深层 WebAudio 分支 ~35 行（事件监听/
      // demo 模式/增益渐变，需扩展 AudioContext mock）→ 达 80 差 17 行。
      thresholds: {
        lines: 79,
        functions: 61,
        branches: 62,
        statements: 75,
      },
      // 注：modules/ai-family 中非音乐子页组件已在 80% 专项中按运行时闭包清除
      // （AudioVisualizer/FamilyAnnouncer/useAIFamilyNav/ThemeSwitcher/LazyWrap），分母即真实运行面。
    },
  },
});
