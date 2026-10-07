<!--
@file: SPLIT-REPORT.md
@description: yyc3-ai-assistant 拆分验收报告（七应用收官）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-assistant], [split-report], [验收]
@trace_id: YYC3-ai-assistant-split-report-20261006-001
-->

# YYC3 应用拆分验收报告 — yyc3-ai-assistant（收官应用）

| 项 | 值 |
|----|-----|
| 拆分日期 | 2026-10-06 |
| 执行者 | ZCode（提示词核心闭环驱动 · 24 条范式全量应用） |
| 基线版本 | v3.4.1 |
| 应用定位 | **全局 AI 浮窗的正身化**——对话主界面/命令中心/Prompt 库/模型提供方/连接诊断 + 多模型本地底座 |
| 应用身份 | name `yyc3-ai-assistant` · v1.0.0 · appId `com.yyc3.app.ai-assistant` · dev `3226` · 部署 `3626` · `yyc3:ai-assistant:*` |

## 一、正身化设计（本轮核心决策）

原 AIAssistant.tsx（1000+ 行浮窗）**不删除不重写**：保留为 Layout 全局轻量唤起（⌘J 快捷助理）；
新建 `modules/assistant/` 三页承接其五 Tab 能力——ChatMainPage（对话正身 = SDKChatPanel 全屏，
真实 SDK 流式通道）+ CommandCenterPage（命令中心）+ PromptLibraryPage（Prompt 库 CRUD）；
共享配置抽离 `ai-assistant-config.ts`。SDKChatPanel/UnifiedModelSelector 从 monitor 域归位
modules/chat/。**"浮窗是快捷方式，本页是正身"** —— 七应用中唯一的双形态 AI 应用。

## 二、保留与裁剪

**保留**：modules/ai 全量（ModelProviderPanel/AIDiagnostics/AddModelModal/ProviderEditorModal）+
modules/chat（归位两件）+ modules/assistant（新建三页+配置）+ admin 最小集（SystemSettings 含
UnifiedModelManager 引用链）+ **AI 底座全家桶**（provider-slice/inference-engine/connection-test-engine/
zhipu-ai-service/useBigModelSDK/ai-service-manager/sdk-session-slice——附录 E 告诫执行）+ shared 全量。

**裁剪**：monitor/ops/ai-family/business/dev(除 ThemeCustomizer)/admin(增强项) + family/hotel 死 lib 13 件
+ follow-up/ide-settings slices + 测试白名单外 228 份（保留 12 文件）。

**改造**：3226/3626 · `yyc3:ai-assistant:*`（41 文件）· YYC³ AI Assistant 品牌全链路（index.html/
electron/useYYC3Head/theme-presets/Login/浮窗文案）· i18n 新增 catAIAssistant/assistantChat/
assistantCommands/assistantPrompts 双语键 · coverage 运行面口径（范式 23）。

## 三、量化实测

| 维度 | 实测 | 结果 |
|------|------|------|
| tsc --noEmit | **0** | ✅ |
| vitest run | **190 通过 / 0 失败**（12 文件，exit 0） | ✅ |
| 覆盖率 | **43.05% lines / 47.69% funcs**（运行面口径，七应用最高） | ✅ |
| build | **exit 0 · 674ms** | ✅ |
| dev | 3226 HTTP 200 · 标题「YYC³ AI Assistant · 智能助理」 | ✅ |
| 隔离/残留/标准件 | 0 / 0 / 6-6 | ✅ |

## 四、问题与修复

1. 浮窗 PROMPT_PRESETS 首次未正身化（仅改了测试）→ 补丁+写后即验（范式 17 兜底）；
2. zhipu→ai-family-hotel.types 与 SystemSettings→NetworkConfig 链式依赖 → 回移；
3. SDKChat/UnifiedModelSelector 测试路径 monitor→chat 修正；
4. global-store useAlerts → 范式 22 收敛。

## 五、遗留

Electron 真机 / Playwright 冒烟 / 会话历史跨设备同步（现为 sdk-session-slice 本地）。

## 六、结论

### ✅ 通过验收 —— 七应用拆分工程全部完成

