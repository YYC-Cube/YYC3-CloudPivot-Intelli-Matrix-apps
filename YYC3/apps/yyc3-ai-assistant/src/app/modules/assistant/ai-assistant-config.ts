/**
 * @file: ai-assistant-config.ts
 * @description: AI Assistant 共享配置 —— 命令集 / Prompt 预设（浮窗与命令中心/Prompt库复用）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [config]
 * @trace_id: YYC3-ai-assistant-config-20261006-001
 */

export interface AssistantCommand {
  id: string;
  icon: string;      // lucide 图标名（页面侧映射）
  label: string;
  desc: string;
  category: AssistantCommandCategory;
  action: string;
  color: string;
}

export type AssistantCommandCategory =
  | "session"
  | "model"
  | "connection"
  | "prompt";

export interface AssistantPromptPreset {
  id: string;
  name: string;
  prompt: string;
  category: string;
}

export const ASSISTANT_COMMANDS: AssistantCommand[] = [
  { id: "cmd-01", icon: "MessageSquare", label: "新会话", desc: "开启全新对话", category: "session", action: "清空上下文并开启新会话", color: "#00d4ff" },
  { id: "cmd-02", icon: "Cpu", label: "模型切换", desc: "切换当前对话模型", category: "model", action: "在已配置模型间切换当前对话模型", color: "#00ff88" },
  { id: "cmd-03", icon: "Eraser", label: "清空上下文", desc: "清除当前会话记忆", category: "session", action: "清空当前会话上下文并保留历史记录", color: "#ffdd00" },
  { id: "cmd-04", icon: "Download", label: "导出对话", desc: "导出会话为 Markdown", category: "session", action: "将当前会话导出为 Markdown 文件", color: "#aa55ff" },
  { id: "cmd-05", icon: "Plug", label: "连接自检", desc: "检测模型连通性", category: "connection", action: "对全部已配置模型执行连接自检", color: "#ff3366" },
  { id: "cmd-06", icon: "BookOpen", label: "打开 Prompt 库", desc: "浏览提示词预设", category: "prompt", action: "打开 Prompt 库选择预设", color: "#00d4ff" },
  { id: "cmd-07", icon: "Settings", label: "打开设置", desc: "配置模型与参数", category: "model", action: "打开设置页配置模型与采样参数", color: "#00ff88" },
  { id: "cmd-08", icon: "History", label: "会话历史", desc: "查看历史会话", category: "session", action: "查看并恢复历史会话", color: "#ffdd00" },
  { id: "cmd-09", icon: "Sparkles", label: "生成摘要", desc: "总结当前会话", category: "prompt", action: "为当前会话生成要点摘要", color: "#aa55ff" },
  { id: "cmd-10", icon: "Shield", label: "隐私模式", desc: "停用历史记录", category: "session", action: "切换隐私模式（不记录会话历史）", color: "#ff3366" },
];

export const ASSISTANT_PROMPTS: AssistantPromptPreset[] = [
  { id: "p1", name: "通用问答", prompt: "你是 YYC³ AI Assistant。请准确、简洁地回答问题，不确定时明确说明。中文交流。", category: "通用" },
  { id: "p2", name: "代码助手", prompt: "你是编程助手。请给出可运行的代码与简要解释，遵循 TypeScript 严格模式最佳实践。", category: "开发" },
  { id: "p3", name: "翻译", prompt: "你是专业译者。请在中英互译时保持术语一致与语域匹配，并给出备选译法。", category: "通用" },
  { id: "p4", name: "写作", prompt: "你是写作助手。请按要求起草或润色文稿，保持结构清晰与语气一致。", category: "创作" },
  { id: "p5", name: "数据分析", prompt: "你是数据分析顾问。请基于给定数据给出结论、方法与局限性说明。", category: "分析" },
];

export const ASSISTANT_COMMAND_CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "all", label: "全部" },
  { key: "session", label: "会话" },
  { key: "model", label: "模型" },
  { key: "connection", label: "连接" },
  { key: "prompt", label: "提示词" },
];
