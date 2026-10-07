<!--
@file: SPLIT-REPORT.md
@description: yyc3-music 拆分验收报告
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [music], [split-report], [验收]
@trace_id: YYC3-music-split-report-20261006-001
-->

# YYC3 应用拆分验收报告 — yyc3-music

| 项 | 值 |
|----|-----|
| 拆分日期 | 2026-10-06 |
| 执行者 | ZCode（提示词核心闭环驱动 · 22 条范式） |
| 基线版本 | v3.4.1（源 = ai-family「音乐空间」子页的正身化提升） |
| 应用定位 | 家庭音乐中枢：播放器/CoverFlow/可视化/黑胶唱机/智能歌单/AI 歌词/语音控制 |
| 应用身份 | name `yyc3-music` · v1.0.0 · appId `com.yyc3.app.music` · dev `3225` · 部署 `3625` · 命名空间 `yyc3:music:*` |

## 一、P0.5 依赖闭包分析（本轮专项）

5 音乐组件闭包结论：FamilyMusic → useAudioEngine/useEmotionMusic/MusicEventBus/SmartPlaylistGenerator/VoiceCommandParser/dmusic-resources/**family-settings-slice**；LyricsGeneratorPanel → **useFamilyMemberSlice + LyricsGenerator→FamilyDataAccessor→components/shared 链**。**判定：音乐域与 family store/shared 高内聚，"摘取式"剥离成本 > 收益 → 保留 modules/ai-family 目录为音乐域宿主，路由层只暴露音乐页**（非音乐 17 子页组件文件删除，闭包依赖 CreationStudio/FamilyPageHeader/ai-family-local 从基线恢复）。

## 二、保留与裁剪

**保留**：音乐 6 组件（FamilyMusic/CoverFlow/AudioVisualizer/LyricsGeneratorPanel/VoiceMusicControlPanel/VinylPhotoPlayer）+ 闭包 hooks/lib + family store 全量 + admin 最小集 + **音乐资产 Music-Mp3(115MB)+D-Music(19MB)+沫言语音**（从基线归位）。

**裁剪**：17 个非音乐子页组件（FamilyHome/center/planning/chat/share/learn/growth/phone/fun/activities/comm/models/voice/data/settings/hotel/cluster + AIFamilyPage/AIFamilyRouter）+ family/hotel 死 lib（三分类 62 文件：TEST-ONLY+DEAD，含 yyc3-core 残余）+ 非音乐测试（白名单保留 14 文件 → lib/store 子集再裁 32）。

**改造**：yyc3:music:*（43 文件）· YYC³ Music 品牌（index.html/electron/useYYC3Head/theme-presets/Login）· CommandCategory → 音乐六分类（playlist/discovery/lyrics/mood/voice/data）· i18n 新增 catMusic/musicLyrics/musicVoice 双语键。

## 三、三大能力适配（AI 浮窗 = 必带项）

1. 登录：YYC³ Music 品牌 + `yyc3:music:session`；2. **音乐智能助理**：10 命令（每日歌单推荐/相似歌曲发现/歌词生成/mood 配乐/播放统计/音效预设/定时关闭/语音点歌/曲库备份/均衡器建议，六分类）+ 5 预设（写一首歌/生成歌单/歌词续写/场景配乐/音乐分析）；3. 系统管理最小集 + 曲库存储增强（/storage）。

## 四、量化实测

| 维度 | 实测 | 结果 |
|------|------|------|
| tsc --noEmit | **0** | ✅ |
| vitest run | **486 通过 / 0 失败**（24 文件，终验 exit 0） | ✅ |
| 覆盖率 | **25.85% lines**（口径修订后：分母=音乐运行面，阈值 22/12/22/12 防回归） | ✅ |
| build | **exit 0 · 830ms** | ✅ |
| dev | 3225 HTTP 200 · 标题「YYC³ Music · 音乐空间」 | ✅ |
| 隔离/残留/标准件 | 0 / 0 / 6-6 | ✅ |

## 五、覆盖率口径修订（本轮重要决策）

music 的 coverage include 从"基线全域 lib/hooks/components/types"修订为**音乐运行面**（modules/ai-family + 音乐闭包 7 lib + hooks）。理由：全域分母把 60+ 其他域未测 lib 计入导致 9% 失真；运行面口径 25.85% 才反映真实测试质量。该口径已注释进 vitest.config，总纲附录 E 范式 23 同步。

## 六、问题与修复

1. FamilyMusic 三依赖（CreationStudio/FamilyPageHeader/ai-family-local）被误删 → 从基线恢复（范式 19 应用）；2. ai-family 模块 barrel/模块内 routes.tsx 残留已删组件导出 → 清理；3. types.test 引用已删 lib（backgroundSync 等）→ 文件级清除；4. 过滤用例"安全"残留 → "情绪"；5. lib 三分类 62 文件 + yyc3-core 残余删除后 tsc 回归 0。

## 七、遗留与建议

1. 音乐域补测至 40%+（FamilyMusic 可视化/封面流 UI 分支）；2. Electron 真机/Playwright 冒烟；3. **范式 23（新增）**：单一域应用的 coverage 口径必须匹配运行面，继承全域分母是失真来源；4. autoplay 策略：浏览器需用户手势解锁音频（Electron 无此限制）——上架 Web 时首屏提示点击。

## 八、结论

### ✅ 通过验收

yyc3-music 具备独立运营闭环资格；音乐资产与组件从 ai-family 正身化提升完成，ai-family 应用侧仍保留原子页（双向无引用冲突：两应用各自持有独立副本，待源项目归档后即为唯一运行时）。

