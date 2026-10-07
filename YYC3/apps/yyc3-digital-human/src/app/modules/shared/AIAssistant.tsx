/**
 * @file: AIAssistant.tsx
 * @description: AIAssistant.tsx
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-04-08
 * @updated: 2026-04-08
 * @status: active
 * @tags: [component]
 */

import {
  Activity,
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Command,
  Copy,
  Cpu,
  Database,
  Eye,
  Gauge,
  GripVertical,
  HardDrive,
  Key,
  Layers,
  Loader2,
  Maximize2,
  MemoryStick,
  MessageSquare,
  Minimize2,
  Network,
  Play,
  Radio,
  RotateCcw,
  Send,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Thermometer,
  Trash2,
  Wifi,
  X,
  XCircle,
  Zap,
  Music2,
  Disc3,
  FileMusic,
  Heart,
  BarChart3,
  Clock,
  Mic,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCopyFeedback } from "../../hooks/useCopyFeedback";
import { useSettingsStore } from "../../hooks/useSettingsStore";
import { useWebSocketData } from "../../hooks/useWebSocketData";
import { runFullSystemDiagnostic, testAIConnection, type AIConnectionConfig, type SystemDiagnosticResult } from "../../lib/connection-test-engine";
import { useNodeSlice } from "../../store/slices/node-slice";
import { useProviderSlice } from "../../store/slices/provider-slice";
import { useUIPrefsSlice } from "../../store/slices/ui-prefs-slice";
import type { ChatMessage, CommandCategory } from "../../types";
import { YYC3LogoSvg } from "./YYC3LogoSvg";

// ============================================================
// Types (local to AIAssistant)
// ============================================================

interface SystemCommand {
  id: string;
  icon: typeof Zap;
  label: string;
  desc: string;
  category: CommandCategory;
  action: string;
  color: string;
}

interface PromptPreset {
  id: string;
  name: string;
  prompt: string;
  category: string;
}

// ============================================================
// Constants
// ============================================================

const INITIAL_TIMESTAMP = Date.now();

let messageIdCounter = 0;
const generateMessageId = (suffix: string = ""): string => {
  messageIdCounter += 1;
  return `msg-${messageIdCounter}${suffix}`;
};

const getCurrentTimestamp = (): number => Date.now();

const SYSTEM_COMMANDS: SystemCommand[] = [
  { id: "cmd-01", icon: BarChart3, label: "批次状态总览", desc: "查看全部批次实时状态", category: "playlist", action: "查看当前产线全部批次的站点分布、口型评分与失败清单", color: "#00d4ff" },
  { id: "cmd-02", icon: Mic, label: "口型评分解读", desc: "解读 SyncNet 评分分布", category: "lyrics", action: "对近期批次口型评分执行分布解读与低分根因提示", color: "#aa55ff" },
  { id: "cmd-03", icon: Disc3, label: "Seed 推荐", desc: "推荐最优候选 Seed", category: "discovery", action: "基于历史评分×Seed×提示词关联给出候选 Seed 短名单", color: "#00ff88" },
  { id: "cmd-04", icon: Clock, label: "生成排期", desc: "规划下批生成排期", category: "playlist", action: "按显存余量与队列深度给出下一批生成的排期建议", color: "#ffdd00" },
  { id: "cmd-05", icon: Heart, label: "失败批次根因", desc: "分析失败批次根因", category: "mood", action: "对失败批次执行根因分类（显存溢出/提示词漂移/参考帧质量）", color: "#ff3366" },
  { id: "cmd-06", icon: FileMusic, label: "提示词模板优化", desc: "优化提示词模板", category: "lyrics", action: "基于高分批次共性给出提示词模板优化建议", color: "#00d4ff" },
  { id: "cmd-07", icon: Sliders, label: "显存预估", desc: "预估批次显存占用", category: "voice", action: "按批次规模预估 M4 MPS 显存占用与是否需要拆批", color: "#00ff88" },
  { id: "cmd-08", icon: HardDrive, label: "成片导出", desc: "导出批次成片", category: "data", action: "汇总到站成片清单并导出交付包", color: "#ffdd00" },
  { id: "cmd-09", icon: Heart, label: "精评任务清单", desc: "摘要待精评批次", category: "mood", action: "摘要 review 站待精评批次与建议优先级", color: "#aa55ff" },
  { id: "cmd-10", icon: Sliders, label: "引擎巡检", desc: "巡检推理引擎健康", category: "voice", action: "对 MPS 推理进程/显存/队列执行一轮巡检并输出结果", color: "#ff3366" },
];

const PROMPT_PRESETS: PromptPreset[] = [
  { id: "p1", name: "晨间产线简报", prompt: "你是 YYC³ Digital Human 的晨间产线值守助理。请汇总隔夜批次进度、口型均分、失败清单与显存水位，生成一份简洁的中文晨间简报。", category: "产线" },
  { id: "p2", name: "批次复盘", prompt: "你是批次复盘专家。请针对近期批次按时间线梳理生成-评分-精评-回写过程，识别低分共性与返工风险，给出参数优化建议。", category: "批次" },
  { id: "p3", name: "提示词工作坊", prompt: "你是提示词教练。请针对指定数字人形象与场景，产出三版提示词模板并说明差异（镜头/情绪/口型清晰度导向）。", category: "精评" },
  { id: "p4", name: "产能周报", prompt: "你是产能分析师。请汇总本周批次吞吐、口型均分趋势、精评通过率与单镜均耗时，生成结构化中文周报。", category: "数据" },
  { id: "p5", name: "一致性诊断", prompt: "你是数字人一致性诊断专家。请针对候选成片给出形象一致性与口型贴合度的抽检结论与改进项。", category: "评分" },
];

// Simulated AI responses（digital-human 域 Mock 词表，总纲 §5.2）
function generateMockResponse(userMsg: string): string {
  const lower = userMsg.toLowerCase();

  if (lower.includes("批次") || lower.includes("状态") || lower.includes("总览")) {
    return `## 产线状态报告\n\n**时间**: ${new Date().toLocaleString("zh-CN")}\n\n| 站点 | 批次 | 状态 |\n|------|------|------|\n| 批量生成 | 2 | 🟢 运行中 |\n| 口型评分 | 3 | 🟢 排队 1 |\n| 人工精评 | 2 | 🟡 待精评 |\n| Seed 回写 | 1 | 🟢 完成 |\n\n**建议**: 失败批次 batch-010（参考帧质量类）建议重制参考帧后重提。`;
  }

  if (lower.includes("口型") || lower.includes("评分")) {
    return `## 口型评分解读\n\n**均分**: 0.84（SyncNet 离线口径）\n**分布**: ≥0.85 占 62% · 0.75-0.85 占 30% · <0.75 占 8%\n\n**低分根因提示**: <0.75 批次集中在长句尾音段，建议拆句并提高 Mel 帧率。\n\n**口径提醒**: 本评分为离线质量闸，与 MuseTalk 类实时口型预览口径分层，不混用。`;
  }

  if (lower.includes("seed") || lower.includes("推荐")) {
    return `## Seed 推荐候选\n\n| 候选 | 历史均分 | 出场次数 |\n|------|---------|---------|\n| 42137 | 0.91 | 6 |\n| 42411 | 0.88 | 4 |\n| 42000 | 0.86 | 5 |\n\n**证据链**: 候选均来自"特写口播"类高分批次；42137 在晨光环境下 6/6 ≥0.85。`;
  }

  if (lower.includes("显存") || lower.includes("引擎") || lower.includes("巡检")) {
    return `## 引擎巡检报告\n\n**设备**: M4 Max 128GB (MPS)\n**显存**: 74/128 GB（58%）🟢\n**队列**: 2 批待跑\n\n| 进程 | GPU |\n|------|-----|\n| batch_ref2va_nf4 [8101] | 86% |\n| score_lipsync [8102] | 31% |\n\n**预估**: 下批 12 镜约需 +18GB，当前余量充足，无需拆批。`;
  }

  if (lower.includes("失败") || lower.includes("根因")) {
    return `## 失败批次根因分析\n\n**对象**: batch-010（方言配音·老大爷）\n**分类**: 参考帧质量类（置信 0.82）\n\n**依据**: 生成日志显示参考帧面部关键点置信度 0.61（阈值 0.75）；非显存溢出（峰值 96GB<128GB）。\n\n**处置建议**: 重制参考帧（正面+均匀光照）后重提，Seed 沿用 42137。`;
  }

  if (lower.includes("提示词") || lower.includes("模板")) {
    return `## 提示词模板优化建议\n\n基于近 30 天高分批次（≥0.85）共性：\n\n1. **镜头词前置**: "特写口型镜头"开头批次均分 +0.04\n2. **光照明确**: 含"均匀光照"批次失败率 -37%\n3. **语速标注**: 标注"语速适中"口型评分 +0.03\n\n已生成候选模板 2 条，可在提示词工坊一键保存。`;
  }

  if (lower.includes("导出") || lower.includes("成片")) {
    return `## 成片导出清单\n\n**到站成片**: 2 批（batch-007 · batch-011）\n\n| 批次 | 时长 | 格式 |\n|------|------|------|\n| batch-007 | 48s | MP4 H.264 |\n| batch-011 | 35s | MP4 H.264 |\n\n交付包已就绪，可在成片导出位下载（E4 接家族分发至 comic-drama）。`;
  }

  return `收到您的请求："${userMsg}"\n\n我正在分析产线当前状态...\n\n**产线概览**:\n- 今日 5/12 批交付，产线运行正常\n- 口型均分 0.84，失败 1 批（已分类）\n- 显存 58%，队列 2\n\n请问需要我执行具体操作还是查看更多详情？您可以输入具体命令或使用左侧的快捷操作按钮。`;
}

// ============================================================
// Component
// ============================================================

interface AIAssistantProps {
  isMobile: boolean;
}

export function AIAssistant({ isMobile }: AIAssistantProps) {
  // Panel state
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "commands" | "prompts" | "settings" | "overview">("chat");

  // Drag state (position persisted via useUIPrefsSlice)
  const position = useUIPrefsSlice((s) => s.aiFloatPosition);
  const setAIFloatPosition = useUIPrefsSlice((s) => s.setAIFloatPosition);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; startPosX: number; startPosY: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Connection test state
  const [connTestStatus, setConnTestStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [connTestResult, setConnTestResult] = useState<string>("");
  const [connTestTime, setConnTestTime] = useState<number>(0);
  const [connTestSteps, setConnTestSteps] = useState<Array<{ label: string; status: string; detail: string; latencyMs?: number }>>([]);

  // Data hooks for overview tab
  const { nodes } = useNodeSlice();
  const wsData = useWebSocketData();

  // 从 provider-slice 获取动态模型列表
  const { configuredModels: _configuredModels, ollamaModels, ollamaLoading, fetchOllamaModels } = useProviderSlice();

  const availableModels = useMemo(() => {
    const models: Array<{ id: string; name: string; provider: string; isLocal: boolean }> = [];
    _configuredModels.forEach((cm) => {
      models.push({
        id: cm.id,
        name: `${cm.model} (${cm.providerLabel})`,
        provider: cm.providerLabel,
        isLocal: cm.providerId === "ollama",
      });
    });
    const configuredOllamaNames = new Set(
      _configuredModels.filter((cm) => cm.providerId === "ollama").map((cm) => cm.model)
    );
    ollamaModels.forEach((om) => {
      if (!configuredOllamaNames.has(om.name)) {
        models.push({
          id: `ollama-live-${om.name}`,
          name: om.name,
          provider: "Ollama (本地)",
          isLocal: true,
        });
      }
    });
    return models.sort((a, b) => (a.isLocal === b.isLocal ? 0 : a.isLocal ? -1 : 1));
  }, [_configuredModels, ollamaModels]);

  // ★ 从 useSettingsStore 获取全局 AI 配置 (设置页 = 唯一数据源)
  const { values: settingsValues, updateValue: updateSettingsValue } = useSettingsStore();

  // 派生自全局设置 — 修改即时同步到 Settings 页
  const apiKey = settingsValues.aiApiKey;
  const setApiKey = useCallback((v: string) => updateSettingsValue("aiApiKey", v), [updateSettingsValue]);
  const selectedModel = settingsValues.aiModel;
  const setSelectedModel = useCallback((v: string) => updateSettingsValue("aiModel", v), [updateSettingsValue]);
  const temperature = parseFloat(settingsValues.aiTemperature) || 0.7;
  const setTemperature = useCallback((v: number) => updateSettingsValue("aiTemperature", String(v)), [updateSettingsValue]);
  const topP = parseFloat(settingsValues.aiTopP) || 0.9;
  const setTopP = useCallback((v: number) => updateSettingsValue("aiTopP", String(v)), [updateSettingsValue]);
  const maxTokens = parseInt(settingsValues.aiMaxTokens) || 2048;
  const setMaxTokens = useCallback((v: number) => updateSettingsValue("aiMaxTokens", String(v)), [updateSettingsValue]);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "你好！我是 YYC³ Digital Human 工友助理。\n\n我可以帮你：\n- 🏭 产线时钟与批次状态总览\n- 👄 口型评分解读与一致性诊断\n- 🌱 Seed 推荐与生成排期\n- 🖥️ 显存预估与引擎巡检\n\n请输入指令或点击右侧快捷命令开始操作。",
      timestamp: INITIAL_TIMESTAMP,
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // AI Settings (只保留本地 UI 状态)
  const [showApiKey, setShowApiKey] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState(PROMPT_PRESETS[4].prompt);

  // Command filter
  const [cmdFilter, setCmdFilter] = useState<string>("all");
  const [copiedId, copyToClipboard] = useCopyFeedback<string>();

  // 自动选中第一个可用模型
  useEffect(() => {
    if (!selectedModel && availableModels.length > 0) {
      setSelectedModel(availableModels[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableModels, selectedModel]);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Send message
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) { return; }

    const userMsg: ChatMessage = {
      id: generateMessageId(),
      role: "user",
      content: content.trim(),
      timestamp: getCurrentTimestamp(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    // Simulate AI response delay
    await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));

    const response = generateMockResponse(content);
    const assistantMsg: ChatMessage = {
      id: generateMessageId("-resp"),
      role: "assistant",
      content: response,
      timestamp: getCurrentTimestamp(),
    };

    setMessages(prev => [...prev, assistantMsg]);
    setIsTyping(false);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const executeCommand = (cmd: SystemCommand) => {
    setActiveTab("chat");
    sendMessage(cmd.action);
  };

  const applyPreset = (preset: PromptPreset) => {
    setSystemPrompt(preset.prompt);
    setActiveTab("chat");
    const sysMsg: ChatMessage = {
      id: generateMessageId("-sys"),
      role: "system",
      content: `✅ 已切换系统角色为「${preset.name}」`,
      timestamp: getCurrentTimestamp(),
    };
    setMessages(prev => [...prev, sysMsg]);
  };

  const clearChat = () => {
    setMessages([{
      id: "welcome-new",
      role: "assistant",
      content: "对话已清空。请输入新的指令开始操作。",
      timestamp: getCurrentTimestamp(),
    }]);
  };

  // ========== DRAG HANDLERS ==========
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if (isMobile || isMaximized) { return; }
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPosX: position.x,
      startPosY: position.y,
    };
  }, [isMobile, isMaximized, position.x, position.y]);

  useEffect(() => {
    if (!isDragging || !dragRef.current) { return; }
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragRef.current) { return; }
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      let newX = dragRef.current.startPosX + dx;
      let newY = dragRef.current.startPosY + dy;

      const panelW = 480;
      const panelH = 640;
      const padding = 12;
      newX = Math.max(padding, Math.min(newX, window.innerWidth - panelW - padding));
      newY = Math.max(padding, Math.min(newY, window.innerHeight - panelH - padding));

      setAIFloatPosition({ x: newX, y: newY });
    };
    const handleMouseUp = () => {
      setIsDragging(false);
      dragRef.current = null;
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, setAIFloatPosition]);

  // ========== ONE-CLICK FULL SYSTEM DIAGNOSTIC ==========
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResult, setDiagResult] = useState<SystemDiagnosticResult | null>(null);

  const runDiagnostic = useCallback(async () => {
    setDiagRunning(true);
    setDiagResult(null);
    try {
      const model = availableModels.find(m => m.id === selectedModel);
      const aiConfigs: AIConnectionConfig[] = model ? [{
        providerId: model.provider || "unknown",
        providerLabel: model.provider || "Unknown",
        baseUrl: model.isLocal
          ? (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:11434` : "http://localhost:11434")
          : "",
        authType: "bearer",
        apiKey: apiKey || "",
        modelId: model.id,
        modelName: model.name,
        isLocal: model.isLocal,
      }] : [];
      const result = await runFullSystemDiagnostic({ aiConfigs, testWs: true });
      setDiagResult(result);
    } catch (err: unknown) {
      console.error("[AIAssistant] Diagnostic error:", err);
    } finally {
      setDiagRunning(false);
    }
  }, [selectedModel, availableModels, apiKey]);

  // Also upgrade single-model testConnection to use engine
  const testConnection = useCallback(async () => {
    const model = availableModels.find(m => m.id === selectedModel);
    if (!model) { return; }
    setConnTestStatus("testing");
    setConnTestResult("");
    setConnTestTime(0);
    setConnTestSteps([]);
    const t0 = Date.now();
    try {
      const config: AIConnectionConfig = {
        providerId: model.provider || "unknown",
        providerLabel: model.provider || "Unknown",
        baseUrl: model.isLocal
          ? (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:11434` : "http://localhost:11434")
          : "",
        authType: "bearer",
        apiKey: apiKey || "",
        modelId: model.id,
        modelName: model.name,
        isLocal: model.isLocal,
      };
      const result = await testAIConnection(config);
      setConnTestStatus(result.overallStatus === "pass" ? "success" : "error");
      setConnTestSteps(result.steps.map(s => ({ label: s.label, status: s.status, detail: s.detail, latencyMs: s.latencyMs })));
      setConnTestResult(result.steps.map(s => `[${s.status === "pass" ? "✅" : s.status === "warn" ? "⚠️" : "❌"}] ${s.label}: ${s.detail}`).join(" | "));
      setConnTestTime(result.totalLatencyMs || (Date.now() - t0));
    } catch (err: unknown) {
      setConnTestStatus("error");
      const msg = err instanceof Error ? err.message : String(err);
      setConnTestResult(msg.includes("timeout") ? "连接超时，请检查网络或服务地址" : msg);
      setConnTestTime(Date.now() - t0);
    }
  }, [selectedModel, availableModels, apiKey]);

  const cmdCategories = [
    { key: "all", label: "全部" },
    { key: "playlist", label: "产线" },
    { key: "discovery", label: "批次" },
    { key: "lyrics", label: "评分" },
    { key: "mood", label: "精评" },
    { key: "voice", label: "引擎" },
    { key: "data", label: "数据" },
  ];

  const filteredCommands = cmdFilter === "all"
    ? SYSTEM_COMMANDS
    : SYSTEM_COMMANDS.filter(c => c.category === cmdFilter);

  // Panel positioning: drag position > default fixed
  const panelStyle: React.CSSProperties | undefined = !isMobile && !isMaximized && position.x >= 0 && position.y >= 0
    ? { left: position.x, top: position.y, right: "auto", bottom: "auto" }
    : undefined;
  const panelBaseClass = isMaximized
    ? "fixed inset-4 md:inset-8 z-[60]"
    : isMobile
      ? "fixed inset-0 z-[60]"
      : "fixed bottom-20 right-4 w-[480px] h-[640px] z-[60]";

  // ========== FLOATING BUTTON ==========
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        data-testid="ai-assistant-float-btn"
        className="fixed z-[60] group"
        style={{
          bottom: isMobile ? 80 : 24,
          right: isMobile ? 16 : 24,
        }}
      >
        <div className="relative rounded-2xl bg-gradient-to-br from-[#00d4ff] to-[#7b2ff7] flex items-center justify-center shadow-[0_0_30px_rgba(0,180,255,0.4)] hover:shadow-[0_0_40px_rgba(0,180,255,0.6)] transition-all hover:scale-105 active:scale-95"
          style={{ width: isMobile ? 48 : 56, height: isMobile ? 48 : 56 }}
        >
          <YYC3LogoSvg size={isMobile ? 24 : 28} showText={false} className="rounded-md" />
          {/* Pulse ring */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#00d4ff] to-[#7b2ff7] animate-ping opacity-20" />
          {/* Badge */}
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#00ff88] flex items-center justify-center shadow-[0_0_8px_rgba(0,255,136,0.5)]">
            <Sparkles className="w-3 h-3 text-[#060e1f]" />
          </div>
        </div>
        {/* Tooltip */}
        <div className="absolute bottom-full right-0 mb-2 px-3 py-1.5 rounded-lg bg-[rgba(8,25,55,0.95)] border border-[rgba(0,180,255,0.2)] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
          <span className="text-[#00d4ff]" style={{ fontSize: "0.72rem" }}>DH 工友 (⌘J)</span>
        </div>
      </button>
    );
  }

  // ========== MAIN PANEL ==========
  return (
    <div className={panelBaseClass} style={panelStyle} ref={panelRef}>
      <div className="w-full h-full rounded-2xl bg-[rgba(8,25,55,0.95)] backdrop-blur-2xl border border-[rgba(0,180,255,0.2)] shadow-[0_0_60px_rgba(0,180,255,0.12)] flex flex-col overflow-hidden">

        {/* ========= Header (Drag Handle) ========= */}
        <div
          className={`shrink-0 flex items-center justify-between px-4 py-3 border-b border-[rgba(0,180,255,0.12)] bg-[rgba(0,40,80,0.2)] ${!isMobile && !isMaximized ? "cursor-grab active:cursor-grabbing select-none" : ""}`}
          onMouseDown={handleDragStart}
        >
          <div className="flex items-center gap-3">
            {!isMobile && !isMaximized && (
              <GripVertical className="w-3.5 h-3.5 text-[rgba(0,212,255,0.25)] shrink-0" />
            )}
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00d4ff] to-[#7b2ff7] flex items-center justify-center shadow-[0_0_15px_rgba(0,180,255,0.3)] overflow-hidden">
              <YYC3LogoSvg size={20} showText={false} className="rounded" />
            </div>
            <div>
              <h3 className="text-[#e0f0ff]" style={{ fontSize: "0.9rem" }}>DH 工友</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
                <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.62rem" }}>
                  {availableModels.find(m => m.id === selectedModel)?.name ?? (ollamaLoading ? "模型加载中..." : "未选择模型")}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={clearChat}
              className="p-1.5 rounded-lg hover:bg-[rgba(0,212,255,0.1)] transition-all"
              title="清空对话"
            >
              <Trash2 className="w-4 h-4 text-[rgba(0,212,255,0.4)]" />
            </button>
            {!isMobile && (
              <button
                onClick={() => setIsMaximized(!isMaximized)}
                data-testid="ai-assistant-maximize-btn"
                className="p-1.5 rounded-lg hover:bg-[rgba(0,212,255,0.1)] transition-all"
                title={isMaximized ? "还原" : "最大化"}
              >
                {isMaximized
                  ? <Minimize2 className="w-4 h-4 text-[rgba(0,212,255,0.4)]" />
                  : <Maximize2 className="w-4 h-4 text-[rgba(0,212,255,0.4)]" />}
              </button>
            )}
            <button
              onClick={() => { setIsOpen(false); setIsMaximized(false); }}
              data-testid="ai-assistant-close-btn"
              className="p-1.5 rounded-lg hover:bg-[rgba(255,51,102,0.1)] transition-all"
            >
              <X className="w-4 h-4 text-[rgba(0,212,255,0.5)]" />
            </button>
          </div>
        </div>

        {/* ========= Tab Bar ========= */}
        <div className="shrink-0 flex items-center gap-0.5 px-3 py-2 border-b border-[rgba(0,180,255,0.08)] bg-[rgba(0,40,80,0.1)]">
          {([
            { key: "chat" as const, icon: MessageSquare, label: "对话" },
            { key: "overview" as const, icon: Eye, label: "速览" },
            { key: "commands" as const, icon: Command, label: "命令" },
            { key: "prompts" as const, icon: BookOpen, label: "提示词" },
            { key: "settings" as const, icon: Sliders, label: "配置" },
          ]).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${activeTab === tab.key
                ? "bg-[rgba(0,212,255,0.12)] text-[#00d4ff] border border-[rgba(0,212,255,0.25)]"
                : "text-[rgba(0,212,255,0.4)] hover:text-[#00d4ff] border border-transparent"
                }`}
              style={{ fontSize: "0.72rem" }}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* ========= Content ========= */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* === Chat Tab === */}
          {activeTab === "chat" && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-auto p-3 space-y-3">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] relative group ${msg.role === "user"
                      ? "bg-[rgba(0,212,255,0.12)] border border-[rgba(0,212,255,0.2)] rounded-2xl rounded-br-sm"
                      : msg.role === "system"
                        ? "bg-[rgba(255,221,0,0.08)] border border-[rgba(255,221,0,0.15)] rounded-2xl"
                        : "bg-[rgba(0,40,80,0.3)] border border-[rgba(0,180,255,0.1)] rounded-2xl rounded-bl-sm"
                      } px-3.5 py-2.5`}>
                      <div
                        className={`whitespace-pre-wrap ${msg.role === "user" ? "text-[#e0f0ff]" : msg.role === "system" ? "text-[#ffdd00]" : "text-[#c0dcf0]"
                          }`}
                        style={{ fontSize: "0.78rem", lineHeight: "1.6" }}
                      >
                        {msg.content}
                      </div>
                      {/* Copy button */}
                      {msg.role === "assistant" && (
                        <button
                          onClick={() => copyToClipboard(msg.content, msg.id)}
                          className="absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-[rgba(0,212,255,0.1)] transition-all"
                        >
                          {copiedId === msg.id
                            ? <Check className="w-3 h-3 text-[#00ff88]" />
                            : <Copy className="w-3 h-3 text-[rgba(0,212,255,0.3)]" />}
                        </button>
                      )}
                      <div className="text-[rgba(0,212,255,0.2)] mt-1" style={{ fontSize: "0.58rem" }}>
                        {new Date(msg.timestamp).toLocaleTimeString("zh-CN")}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-[rgba(0,40,80,0.3)] border border-[rgba(0,180,255,0.1)] rounded-2xl rounded-bl-sm px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-[#00d4ff] animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 rounded-full bg-[#00d4ff] animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 rounded-full bg-[#00d4ff] animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div className="shrink-0 p-3 border-t border-[rgba(0,180,255,0.1)]">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="输入指令... (Enter 发送, Shift+Enter 换行)"
                    rows={1}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[rgba(0,40,80,0.4)] border border-[rgba(0,180,255,0.15)] text-[#e0f0ff] placeholder-[rgba(0,212,255,0.25)] focus:outline-none focus:border-[rgba(0,212,255,0.4)] resize-none"
                    style={{ fontSize: "0.8rem", maxHeight: "100px" }}
                  />
                  <button
                    onClick={() => sendMessage(inputValue)}
                    disabled={!inputValue.trim() || isTyping}
                    data-testid="ai-assistant-send-btn"
                    className="p-2.5 rounded-xl bg-gradient-to-r from-[#00d4ff] to-[#0066ff] text-white hover:shadow-[0_0_15px_rgba(0,180,255,0.3)] transition-all disabled:opacity-30 disabled:cursor-not-allowed min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* === Commands Tab === */}
          {activeTab === "commands" && (
            <div className="flex-1 overflow-auto p-3">
              <div className="flex items-center gap-1 mb-3 flex-wrap">
                {cmdCategories.map(cat => (
                  <button
                    key={cat.key}
                    onClick={() => setCmdFilter(cat.key)}
                    data-testid={`cmd-cat-${cat.key}`}
                    className={`px-2.5 py-1 rounded-lg transition-all ${cmdFilter === cat.key
                      ? "bg-[rgba(0,212,255,0.12)] text-[#00d4ff] border border-[rgba(0,212,255,0.25)]"
                      : "text-[rgba(0,212,255,0.4)] hover:text-[#00d4ff] border border-transparent"
                      }`}
                    style={{ fontSize: "0.68rem" }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredCommands.map(cmd => {
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.id}
                      onClick={() => executeCommand(cmd)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)] hover:border-[rgba(0,180,255,0.25)] hover:bg-[rgba(0,40,80,0.3)] transition-all text-left group"
                    >
                      <div className="p-2 rounded-lg shrink-0" style={{ backgroundColor: `${cmd.color}12` }}>
                        <Icon className="w-4 h-4" style={{ color: cmd.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[#e0f0ff] group-hover:text-[#00d4ff] transition-colors" style={{ fontSize: "0.8rem" }}>
                          {cmd.label}
                        </p>
                        <p className="text-[rgba(0,212,255,0.35)] truncate" style={{ fontSize: "0.68rem" }}>
                          {cmd.desc}
                        </p>
                      </div>
                      <Play className="w-4 h-4 text-[rgba(0,212,255,0.2)] group-hover:text-[#00d4ff] transition-colors shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* === Prompts Tab === */}
          {activeTab === "prompts" && (
            <div className="flex-1 overflow-auto p-3">
              <h4 className="text-[#e0f0ff] mb-3" style={{ fontSize: "0.82rem" }}>
                系统提示词预设
              </h4>
              <div className="space-y-2 mb-4">
                {PROMPT_PRESETS.map(preset => (
                  <div
                    key={preset.id}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${systemPrompt === preset.prompt
                      ? "bg-[rgba(0,212,255,0.1)] border-[rgba(0,212,255,0.3)]"
                      : "bg-[rgba(0,40,80,0.15)] border-[rgba(0,180,255,0.08)] hover:border-[rgba(0,180,255,0.2)]"
                      }`}
                    onClick={() => applyPreset(preset)}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[#e0f0ff]" style={{ fontSize: "0.8rem" }}>{preset.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[rgba(0,212,255,0.06)] text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.58rem" }}>
                          {preset.category}
                        </span>
                      </div>
                      {systemPrompt === preset.prompt && (
                        <Check className="w-4 h-4 text-[#00ff88]" />
                      )}
                    </div>
                    <p className="text-[rgba(0,212,255,0.35)]" style={{ fontSize: "0.68rem", lineHeight: 1.5 }}>
                      {preset.prompt.slice(0, 80)}...
                    </p>
                  </div>
                ))}
              </div>

              {/* Custom prompt editor */}
              <h4 className="text-[#e0f0ff] mb-2" style={{ fontSize: "0.82rem" }}>
                自定义系统提示词
              </h4>
              <textarea
                value={systemPrompt}
                onChange={e => setSystemPrompt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[rgba(0,40,80,0.4)] border border-[rgba(0,180,255,0.15)] text-[#e0f0ff] placeholder-[rgba(0,212,255,0.25)] focus:outline-none focus:border-[rgba(0,212,255,0.4)] resize-none"
                style={{ fontSize: "0.75rem", lineHeight: 1.6 }}
                rows={5}
                placeholder="输入自定义系统提示词..."
              />
              <p className="text-[rgba(0,212,255,0.25)] mt-1" style={{ fontSize: "0.62rem" }}>
                字数: {systemPrompt.length} | 建议控制在 500 字以内以获得最佳效果
              </p>
            </div>
          )}

          {/* === Overview Tab (速览) === */}
          {activeTab === "overview" && (
            <div className="flex-1 overflow-auto p-3 space-y-4">
              {/* System Real-time Metrics */}
              <div>
                <h4 className="text-[#e0f0ff] mb-2 flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                  <Radio className="w-4 h-4 text-[#00d4ff]" />
                  系统实时指标
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "QPS", value: wsData.liveQPS?.toLocaleString() ?? "--", icon: Radio, color: "#00d4ff", unit: "" },
                    { label: "延迟", value: wsData.liveLatency?.toFixed(1) ?? "--", icon: Activity, color: "#aa55ff", unit: "ms" },
                    { label: "活跃节点", value: String(nodes.filter(n => n.status === "active").length), icon: Server, color: "#00ff88", unit: `/${nodes.length}` },
                    { label: "连接状态", value: wsData.connectionState, icon: Wifi, color: wsData.connectionState === "connected" ? "#00ff88" : "#ff6600", unit: "" },
                  ].map((metric) => (
                    <div key={metric.label} className="p-2.5 rounded-xl bg-[rgba(0,40,80,0.35)] border border-[rgba(0,180,255,0.08)]">
                      <div className="flex items-center gap-1.5 mb-1">
                        <metric.icon className="w-3 h-3" style={{ color: metric.color }} />
                        <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.58rem" }}>{metric.label}</span>
                      </div>
                      <span className="font-medium" style={{ fontSize: "0.88rem", color: metric.color, fontFamily: "'Orbitron', sans-serif" }}>
                        {metric.value}{metric.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Node Quick Status */}
              <div>
                <h4 className="text-[#e0f0ff] mb-2 flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                  <Server className="w-4 h-4 text-[#00ff88]" />
                  节点速览
                  <span className="text-[rgba(0,212,255,0.25)] text-[0.58rem]">({nodes.length} 节点)</span>
                </h4>
                {nodes.length > 0 ? (
                  <div className="space-y-1.5 max-h-[200px] overflow-auto pr-1">
                    {nodes.slice(0, 8).map((node) => {
                      const statusColor = node.status === "active" ? "#00ff88" : node.status === "warning" ? "#ffdd00" : "rgba(0,212,255,0.3)";
                      const gpuColor = node.gpu >= 90 ? "#ff3366" : node.gpu >= 70 ? "#ffdd00" : "#00d4ff";
                      const tempColor = node.temp >= 75 ? "#ff3366" : node.temp >= 60 ? "#ffdd00" : "#00ff88";
                      return (
                        <div key={node.id} className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[rgba(0,40,80,0.25)] border border-[rgba(0,180,255,0.06)] hover:border-[rgba(0,180,255,0.15)] transition-all">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: statusColor, boxShadow: `0 0 6px ${statusColor}40` }} />
                          <span className="text-[#e0f0ff] truncate flex-1" style={{ fontSize: "0.68rem" }}>{node.id}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="flex items-center gap-0.5" title={`GPU ${node.gpu}%`} style={{ fontSize: "0.55rem", color: gpuColor }}>
                              <Cpu className="w-3 h-3" />{node.gpu}%
                            </span>
                            <span className="flex items-center gap-0.5" title={`内存 ${node.mem}%`} style={{ fontSize: "0.55rem", color: node.mem > 80 ? "#ffdd00" : "rgba(0,212,255,0.5)" }}>
                              <MemoryStick className="w-3 h-3" />{node.mem}%
                            </span>
                            <span className="flex items-center gap-0.5" title={`${node.temp}°C`} style={{ fontSize: "0.55rem", color: tempColor }}>
                              <Thermometer className="w-3 h-3" />{node.temp}°
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {nodes.length > 8 && (
                      <p className="text-center text-[rgba(0,212,255,0.25)] py-1" style={{ fontSize: "0.6rem" }}>
                        还有 {nodes.length - 8} 个节点...
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <Gauge className="w-8 h-8 mx-auto mb-2 text-[rgba(0,212,255,0.15)]" />
                    <p className="text-[rgba(0,212,255,0.3)]" style={{ fontSize: "0.72rem" }}>暂无节点数据</p>
                    <p className="text-[rgba(0,212,255,0.18)]" style={{ fontSize: "0.58rem" }}>节点数据将通过 WebSocket 实时同步</p>
                  </div>
                )}
              </div>

              {/* One-Click Full System Diagnostic */}
              <div>
                <h4 className="text-[#e0f0ff] mb-2 flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                  <ShieldCheck className="w-4 h-4 text-[#00d4ff]" />
                  一键全系统检测
                </h4>
                <button
                  onClick={runDiagnostic}
                  disabled={diagRunning}
                  className="w-full px-3 py-2.5 rounded-xl border transition-all flex items-center justify-center gap-2"
                  style={{
                    background: diagRunning ? "rgba(255,221,0,0.1)" : "rgba(0,212,255,0.08)",
                    borderColor: diagRunning ? "rgba(255,221,0,0.3)" : "rgba(0,180,255,0.15)",
                    color: diagRunning ? "#ffdd00" : "#00d4ff",
                    fontSize: "0.75rem",
                    cursor: diagRunning ? "wait" : "pointer",
                  }}
                >
                  {diagRunning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> 正在检测 AI / WebSocket / 网络...
                    </>
                  ) : (
                    <>
                      <Activity className="w-3.5 h-3.5" /> 执行全系统连接诊断
                    </>
                  )}
                </button>

                {/* Diagnostic Results */}
                {diagResult && (
                  <div className="mt-2 space-y-2">
                    {/* Health Score Bar */}
                    <div className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.35)] border border-[rgba(0,180,255,0.08)]">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[rgba(0,212,255,0.6)]" style={{ fontSize: "0.65rem" }}>系统健康评分</span>
                        <span className="font-medium" style={{
                          fontSize: "0.9rem",
                          color: diagResult.healthScore >= 80 ? "#00ff88" : diagResult.healthScore >= 50 ? "#ffdd00" : "#ff3366",
                          fontFamily: "'Orbitron', sans-serif",
                        }}>
                          {diagResult.healthScore}/100
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[rgba(0,40,80,0.6)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${diagResult.healthScore}%`,
                            background: `linear-gradient(90deg, ${diagResult.healthScore >= 60 ? "#00ff88" : "#ff3366"}, ${diagResult.healthScore >= 80 ? "#00d4ff" : "#ffdd00"})`,
                            boxShadow: `0 0 8px ${diagResult.healthScore >= 80 ? "#00ff8840" : "#ff336630"}`,
                          }}
                        />
                      </div>
                      <div className="flex gap-3 mt-1.5">
                        <span className="text-[#00ff88]" style={{ fontSize: "0.55rem" }}>✅ {diagResult.summary.passed} 通过</span>
                        <span className="text-[#ffdd00]" style={{ fontSize: "0.55rem" }}>⚠️ {diagResult.summary.warned} 警告</span>
                        <span className="text-[#ff3366]" style={{ fontSize: "0.55rem" }}>❌ {diagResult.summary.failed} 失败</span>
                      </div>
                    </div>

                    {/* Test Details */}
                    {diagResult.tests.map((test) => (
                      <div key={test.id} className="px-3 py-2 rounded-lg bg-[rgba(0,40,80,0.25)] border border-[rgba(0,180,255,0.06)]">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[#e0f0ff] flex items-center gap-1.5" style={{ fontSize: "0.68rem" }}>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: test.color }} />
                            {test.name}
                          </span>
                          <span className="font-mono text-xs px-1.5 py-0.5 rounded" style={{
                            color: test.overallStatus === "pass" ? "#00ff88" : test.overallStatus === "warn" ? "#ffdd00" : "#ff3366",
                            background: `${test.overallStatus === "pass" ? "rgba(0,255,136,0.1)" : test.overallStatus === "warn" ? "rgba(255,221,0,0.1)" : "rgba(255,51,102,0.1)"}`,
                          }}>
                            {test.totalLatencyMs}ms · {test.overallStatus === "pass" ? "通过" : test.overallStatus === "warn" ? "警告" : "失败"}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          {test.steps.map((step, i) => (
                            <div key={i} className="flex items-start gap-1.5">
                              <span style={{ fontSize: "0.55rem", color: step.status === "pass" ? "#00ff88" : step.status === "warn" ? "#ffdd00" : step.status === "fail" ? "#ff3366" : "rgba(0,212,255,0.3)" }}>
                                {step.status === "pass" ? "✓" : step.status === "warn" ? "!" : step.status === "fail" ? "×" : "·"}
                              </span>
                              <span className="text-[rgba(0,212,255,0.45)]" style={{ fontSize: "0.58rem", flex: 1 }}>{step.label}</span>
                              {step.latencyMs !== null && (
                                <span className="shrink-0 font-mono" style={{ fontSize: "0.52rem", color: "rgba(0,212,255,0.25)" }}>{step.latencyMs}ms</span>
                              )}
                            </div>
                          ))}
                        </div>
                        {test.suggestion && (
                          <p className="mt-1 pt-1 border-t border-[rgba(0,180,255,0.06)] text-[#ffdd00]" style={{ fontSize: "0.58rem", lineHeight: 1.4 }}>
                            💡 {test.suggestion}
                          </p>
                        )}
                      </div>
                    ))}

                    {/* Top Issues Summary */}
                    {diagResult.topIssues.length > 0 && (
                      <div className="px-3 py-2 rounded-lg bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.12)]">
                        <p className="text-[#ffaa00] mb-1 flex items-center gap-1" style={{ fontSize: "0.65rem" }}>
                          <AlertTriangle className="w-3 h-3" /> 待处理问题
                        </p>
                        <ul className="space-y-0.5">
                          {diagResult.topIssues.map((issue, i) => (
                            <li key={i} className="text-[rgba(255,170,0,0.7)]" style={{ fontSize: "0.58rem", lineHeight: 1.3 }}>• {issue}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div>
                <h4 className="text-[#e0f0ff] mb-2 flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                  <Zap className="w-4 h-4 text-[#ffdd00]" />
                  快捷操作
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {SYSTEM_COMMANDS.slice(0, 4).map(cmd => (
                    <button
                      key={cmd.id}
                      onClick={() => executeCommand(cmd)}
                      className="px-2.5 py-2 rounded-lg text-left border border-[rgba(0,180,255,0.08)] bg-[rgba(0,40,80,0.2)] hover:bg-[rgba(0,40,80,0.4)] hover:border-[rgba(0,180,255,0.2)] transition-all group"
                    >
                      <cmd.icon className="w-3.5 h-3.5 mb-1" style={{ color: cmd.color }} />
                      <p className="text-[#e0f0ff] truncate" style={{ fontSize: "0.65rem" }}>{cmd.label}</p>
                      <p className="text-[rgba(0,212,255,0.25)] truncate leading-tight" style={{ fontSize: "0.52rem" }}>{cmd.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === Settings Tab === */}
          {activeTab === "settings" && (
            <div className="flex-1 overflow-auto p-3 space-y-4">
              {/* API Key */}
              <div>
                <h4 className="text-[#e0f0ff] mb-2 flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                  <Key className="w-4 h-4 text-[#ffdd00]" />
                  OpenAI API 认证
                </h4>
                <div className="relative">
                  <input
                    type={showApiKey ? "text" : "password"}
                    value={apiKey}
                    onChange={e => setApiKey(e.target.value)}
                    placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-3 py-2.5 rounded-xl bg-[rgba(0,40,80,0.4)] border border-[rgba(0,180,255,0.15)] text-[#e0f0ff] placeholder-[rgba(0,212,255,0.2)] focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
                    style={{ fontSize: "0.78rem", fontFamily: "monospace" }}
                  />
                  <button
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[rgba(0,212,255,0.1)]"
                  >
                    <span className="text-[rgba(0,212,255,0.4)]" style={{ fontSize: "0.65rem" }}>
                      {showApiKey ? "隐藏" : "显示"}
                    </span>
                  </button>
                </div>
                <p className="text-[rgba(0,212,255,0.25)] mt-1" style={{ fontSize: "0.62rem" }}>
                  {apiKey ? "✅ API Key 已配置" : "⚠️ 未配置 Key，将使用本地模拟模式"}
                  {" · 密钥仅保存在本地浏览器"}
                </p>
              </div>

              {/* Model Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[#e0f0ff] flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                    <Cpu className="w-4 h-4 text-[#00d4ff]" />
                    模型选择
                  </h4>
                  <button
                    onClick={() => fetchOllamaModels()}
                    disabled={ollamaLoading}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] text-white/30 hover:text-cyan-400 transition-all disabled:opacity-50"
                    style={{ fontSize: "0.6rem" }}
                    title="刷新 Ollama 模型列表"
                  >
                    <RotateCcw className={`w-3 h-3 ${ollamaLoading ? "animate-spin" : ""}`} />
                    刷新
                  </button>
                </div>
                {ollamaLoading && (
                  <p className="text-[rgba(0,212,255,0.35)] mb-2" style={{ fontSize: "0.65rem" }}>
                    正在检测 Ollama 本地模型...
                  </p>
                )}
                {availableModels.length > 0 ? (
                  <div className="space-y-1">
                    {availableModels.map(model => (
                      <button
                        key={model.id}
                        onClick={() => setSelectedModel(model.id)}
                        data-testid={`model-btn-${model.id}`}
                        className={`w-full px-3 py-2 rounded-lg text-left transition-all flex items-center gap-2 ${selectedModel === model.id
                          ? "bg-[rgba(0,212,255,0.12)] border border-[rgba(0,212,255,0.3)] text-[#00d4ff]"
                          : "bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.08)] text-[rgba(0,212,255,0.5)] hover:border-[rgba(0,180,255,0.2)]"
                          }`}
                        style={{ fontSize: "0.72rem" }}
                      >
                        {model.isLocal && (
                          <span className="text-[#00ff88] shrink-0" style={{ fontSize: "0.58rem" }}>本地</span>
                        )}
                        <span className="truncate flex-1">{model.name}</span>
                        <span className="text-[rgba(0,212,255,0.25)] shrink-0" style={{ fontSize: "0.55rem" }}>
                          {model.provider}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[rgba(0,212,255,0.25)] text-center py-3" style={{ fontSize: "0.72rem" }}>
                    暂无可用模型，请前往「模型设置」页面添加
                  </p>
                )}
              </div>

              {/* Connection Test */}
              {selectedModel && (
                <div>
                  <button
                    onClick={testConnection}
                    disabled={connTestStatus === "testing"}
                    className="w-full py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all"
                    style={{
                      fontSize: "0.78rem",
                      background: connTestStatus === "success"
                        ? "rgba(0,255,136,0.08)"
                        : connTestStatus === "error"
                          ? "rgba(255,51,102,0.08)"
                          : "rgba(0,40,80,0.2)",
                      border: connTestStatus === "success"
                        ? "1px solid rgba(0,255,136,0.25)"
                        : connTestStatus === "error"
                          ? "1px solid rgba(255,51,102,0.25)"
                          : "1px solid rgba(0,180,255,0.15)",
                      color: connTestStatus === "success"
                        ? "#00ff88"
                        : connTestStatus === "error"
                          ? "#ff3366"
                          : "rgba(0,212,255,0.6)",
                    }}
                  >
                    {connTestStatus === "testing" ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> 测试连接中...</>
                    ) : connTestStatus === "success" ? (
                      <><CheckCircle2 className="w-4 h-4" /> 连接成功 ({connTestTime}ms)</>
                    ) : connTestStatus === "error" ? (
                      <><XCircle className="w-4 h-4" /> 连接失败</>
                    ) : (
                      <><Play className="w-4 h-4" /> 测试模型连接</>
                    )}
                  </button>
                  {(connTestStatus === "success" || connTestStatus === "error") && connTestSteps.length > 0 && (
                    <div className="mt-2 p-2 rounded-lg space-y-1"
                      style={{
                        background: connTestStatus === "success" ? "rgba(0,255,136,0.04)" : "rgba(255,51,102,0.04)",
                        border: `1px solid ${connTestStatus === "success" ? "rgba(0,255,136,0.15)" : "rgba(255,51,102,0.15)"}`,
                      }}
                    >
                      {connTestSteps.map((step, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <span style={{ fontSize: "0.6rem" }}>
                            {step.status === "pass" ? "✅" : step.status === "warn" ? "⚠️" : "❌"}
                          </span>
                          <div className="flex-1 min-w-0">
                            <span className="text-[rgba(224,240,255,0.6)]" style={{ fontSize: "0.62rem" }}>
                              {step.label}
                              {step.latencyMs !== undefined && (
                                <span className="text-[rgba(0,212,255,0.35)] ml-1">{step.latencyMs}ms</span>
                              )}
                            </span>
                            <p className="text-[rgba(224,240,255,0.35)] truncate" style={{ fontSize: "0.55rem" }}>
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Temperature */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[#e0f0ff] flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                    温度 (Temperature)
                  </h4>
                  <span className="text-[#00d4ff]" style={{ fontSize: "0.8rem", fontFamily: "'Orbitron', sans-serif" }}>
                    {temperature.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.05"
                  value={temperature}
                  onChange={e => setTemperature(Number(e.target.value))}
                  title="温度"
                  aria-label="温度"
                  className="w-full accent-[#00d4ff]"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>精确 0</span>
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>创意 2.0</span>
                </div>
              </div>

              {/* Top-P */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[#e0f0ff] flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                    Top-P (核采样)
                  </h4>
                  <span className="text-[#00d4ff]" style={{ fontSize: "0.8rem", fontFamily: "'Orbitron', sans-serif" }}>
                    {topP.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={topP}
                  onChange={e => setTopP(Number(e.target.value))}
                  title="核采样 Top-P"
                  aria-label="核采样 Top-P"
                  className="w-full accent-[#aa55ff]"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>集中 0</span>
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>多样 1.0</span>
                </div>
              </div>

              {/* Max Tokens */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[#e0f0ff] flex items-center gap-2" style={{ fontSize: "0.82rem" }}>
                    最大 Token 数
                  </h4>
                  <span className="text-[#00d4ff]" style={{ fontSize: "0.8rem", fontFamily: "'Orbitron', sans-serif" }}>
                    {maxTokens}
                  </span>
                </div>
                <input
                  type="range"
                  min="256"
                  max="8192"
                  step="256"
                  value={maxTokens}
                  onChange={e => setMaxTokens(Number(e.target.value))}
                  title="最大 Token"
                  aria-label="最大 Token"
                  className="w-full accent-[#00ff88]"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>256</span>
                  <span className="text-[rgba(0,212,255,0.25)]" style={{ fontSize: "0.6rem" }}>8192</span>
                </div>
              </div>

              {/* Reset */}
              <button
                onClick={() => { setTemperature(0.7); setTopP(0.9); setMaxTokens(2048); }}
                className="w-full py-2.5 rounded-xl bg-[rgba(0,40,80,0.2)] border border-[rgba(0,180,255,0.1)] text-[rgba(0,212,255,0.5)] hover:text-[#00d4ff] hover:border-[rgba(0,180,255,0.2)] transition-all"
                style={{ fontSize: "0.78rem" }}
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-2" />
                恢复默认参数
              </button>

              {/* Global sync hint */}
              <div className="p-2.5 rounded-xl bg-[rgba(0,255,136,0.04)] border border-[rgba(0,255,136,0.1)]">
                <p className="text-[rgba(0,255,136,0.5)] flex items-center gap-1.5" style={{ fontSize: "0.62rem" }}>
                  <Settings className="w-3 h-3" />
                  以上参数与「系统设置 → AI / 大模型配置」实时双向同步
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
