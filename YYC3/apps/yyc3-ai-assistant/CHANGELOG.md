<!--
@file: CHANGELOG.md
@description: yyc3-ai-assistant 变更日志
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [ai-assistant], [changelog]
@trace_id: YYC3-ai-assistant-changelog-20261006-001
-->

# 变更日志 · yyc3-ai-assistant

## [1.0.0] — 2026-10-06 · 独立运营首发（拆分工程第 7 个 · 收官应用）

### 🎉 里程碑

**yyc3-ai-assistant 从 YYC³ CloudPivot Intelli-Matrix v3.4.1 拆分为独立运营应用**——全局 AI 浮窗的正身化。

### ✨ 新增（正身化三页）

- `modules/assistant/ChatMainPage.tsx` —— 对话主界面（SDKChatPanel 全屏形态 + 模型状态提示）
- `modules/assistant/CommandCenterPage.tsx` —— 命令中心（10 命令四分类，路由联动）
- `modules/assistant/PromptLibraryPage.tsx` —— Prompt 库（5 预设 + 自定义 CRUD，localStorage 持久化）
- `modules/assistant/ai-assistant-config.ts` —— 浮窗与正身页共享配置源

### ✨ 品牌与身份

- `yyc3-ai-assistant` v1.0.0 · appId `com.yyc3.app.ai-assistant` · 端口 3226/3626 · `yyc3:ai-assistant:*`（41 文件）
- 品牌资产/社区四件套/README（注册商标声明）

### 🔧 适配

- SDKChatPanel/UnifiedModelSelector 从 monitor 域归位本域（modules/chat/）
- 浮窗保留为全局轻量唤起（⌘J）：预设正身化（通用问答/代码助手/翻译/写作/数据分析），"浮窗是快捷方式，本页是正身"
- AI 底座全家桶保留：provider-slice/inference-engine/connection-test-engine/zhipu-ai-service/useBigModelSDK/ai-service-manager
- coverage 口径 = AI 运行面（范式 23）

### ➖ 裁剪

- monitor/ops/ai-family/business/dev/admin(非最小集) 六域 + family/hotel 死代码 lib 13 件 + 测试白名单外全删

### 🔒 安全

- apiKey 本地存储遮蔽显示；env 密钥清除

