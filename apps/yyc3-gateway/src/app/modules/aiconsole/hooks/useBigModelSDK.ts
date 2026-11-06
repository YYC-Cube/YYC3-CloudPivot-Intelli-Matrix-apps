/**
 * useBigModelSDK.ts — Token-Console 移植件 · BigModel SDK 会话 Hook
 * =========================================================
 * 原件经 BigModel SDK 直连各提供商；归档快照缺失该 SDK 源文件，
 * 本垫件按页面消费面（SDKChatPanel 33 字段契约）重实现：
 * 会话持久化走本地 yyc3-storage，消息流走 gateway playground-chat
 * （真连 /api/gw/chat/completions → 样例回声三级降级，P0 Key 到位即真连）。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ConfiguredModel, ChatMessage } from "../tc-types";
import { callChat } from "../../../lib/playground-chat";
import { lsGetJSON, lsSetJSON } from "../yyc3-storage";

/** 会话消息（SDKChatPanel 渲染面） */
export type SDKSessionMessage = ChatMessage;

/** SDK 会话 */
export interface SDKSession {
  id: string;
  title: string;
  modelId: string;
  messages: SDKSessionMessage[];
  createdAt: number;
  updatedAt: number;
}

/** 连接状态徽标值域 */
export type SDKConnectionStatus = "idle" | "connecting" | "connected" | "error";

/** 提供商能力徽标（PROVIDER_CAPABILITIES 消费面） */
export interface ProviderCapabilityEntry {
  providerId: string;
  capabilities: string[];
}

/** 各提供商能力徽标（矩阵页/会话页共用） */
export const PROVIDER_CAPABILITIES: ProviderCapabilityEntry[] = [
  { providerId: "zhipu", capabilities: ["chat", "vision", "tools"] },
  { providerId: "deepseek", capabilities: ["chat", "reasoner"] },
  { providerId: "ollama", capabilities: ["chat", "local"] },
  { providerId: "0379-world", capabilities: ["chat", "gateway"] },
];

const LS_KEY = "yyc3.gateway.aiconsole.sdk.sessions";
const STATS_KEY = "yyc3.gateway.aiconsole.sdk.stats";

interface PersistedStats {
  totalRequests: number;
  totalTokensIn: number;
  totalTokensOut: number;
  avgLatencyMs: number;
  errorCount: number;
}

const EMPTY_STATS: PersistedStats = {
  totalRequests: 0,
  totalTokensIn: 0,
  totalTokensOut: 0,
  avgLatencyMs: 0,
  errorCount: 0,
};

function newId(): string {
  return `sdk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useBigModelSDK() {
  const [sessions, setSessions] = useState<SDKSession[]>(() => lsGetJSON<SDKSession[]>(LS_KEY, []));
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    () => lsGetJSON<SDKSession[]>(LS_KEY, [])[0]?.id ?? null
  );
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<SDKConnectionStatus>("idle");
  const [stats, setStats] = useState<PersistedStats>(() => ({
    ...EMPTY_STATS,
    ...(lsGetJSON<PersistedStats>(STATS_KEY, { ...EMPTY_STATS })),
  }));
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    lsSetJSON(LS_KEY, sessions);
  }, [sessions]);
  useEffect(() => {
    lsSetJSON(STATS_KEY, stats);
  }, [stats]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const createSession = useCallback((modelId: string, title?: string): SDKSession => {
    const session: SDKSession = {
      id: newId(),
      title: title?.trim() || "新会话",
      modelId,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(session.id);
    return session;
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      setActiveSessionId((cur) => (cur === id ? next[0]?.id ?? null : cur));
      return next;
    });
  }, []);

  const appendMessage = useCallback((sessionId: string, msg: SDKSessionMessage) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, messages: [...s.messages, msg], updatedAt: Date.now() }
          : s
      )
    );
  }, []);

  /** 流式发送：真连 /api/gw/chat/completions，失败回落样例回声（playground-chat 三级降级） */
  const sendMessageStream = useCallback(
    async (model: ConfiguredModel, content: string, sessionId: string): Promise<void> => {
      const controller = new AbortController();
      abortRef.current = controller;
      setStreaming(true);
      setStreamingContent("");
      setConnectionStatus("connecting");
      appendMessage(sessionId, { id: newId(), role: "user", content, timestamp: Date.now() });
      try {
        const history = (sessions.find((s) => s.id === sessionId)?.messages ?? []).map((m) => ({
          role: m.role,
          content: m.content,
        }));
        const result = await callChat(
          [...history, { role: "user", content }],
          model.model,
          model.apiKey || undefined,
          { timeoutMs: 20_000 }
        );
        // 模拟流式吐字（保留打字机观感；真连/样例同管线）
        const reply = result.reply;
        for (let i = 0; i < reply.length; i += 24) {
          if (controller.signal.aborted) break;
          setStreamingContent(reply.slice(0, i + 24));
          await new Promise((r) => setTimeout(r, 16));
        }
        appendMessage(sessionId, { id: newId(), role: "assistant", content: reply, timestamp: Date.now() });
        setConnectionStatus(result.live ? "connected" : "idle");
        setStats((prev) => {
          const total = prev.totalRequests + 1;
          return {
            totalRequests: total,
            totalTokensIn: prev.totalTokensIn + Math.ceil(content.length / 2),
            totalTokensOut: prev.totalTokensOut + Math.ceil(reply.length / 2),
            avgLatencyMs: Math.round((prev.avgLatencyMs * prev.totalRequests + result.latencyMs) / total),
            errorCount: prev.errorCount + (result.ok ? 0 : 1),
          };
        });
      } catch {
        setConnectionStatus("error");
        setStats((prev) => ({ ...prev, errorCount: prev.errorCount + 1 }));
      } finally {
        setStreaming(false);
        setStreamingContent("");
        abortRef.current = null;
      }
    },
    [appendMessage, sessions]
  );

  const resetStats = useCallback(() => setStats({ ...EMPTY_STATS }), []);
  const newChat = useCallback(
    (modelId?: string) => createSession(modelId ?? "default"),
    [createSession]
  );

  return {
    // 会话
    sessions,
    activeSession,
    activeSessionId,
    setActiveSessionId,
    createSession,
    deleteSession,
    newChat,
    // 发送与流式
    sendMessageStream,
    streaming,
    streamingContent,
    // 统计
    usageStats: stats,
    stats,
    totalRequests: stats.totalRequests,
    totalTokensIn: stats.totalTokensIn,
    totalTokensOut: stats.totalTokensOut,
    avgLatencyMs: stats.avgLatencyMs,
    errorCount: stats.errorCount,
    resetStats,
    // 连接状态
    connectionStatus,
    connectionIdle: "idle" as const,
    connectionConnecting: "connecting" as const,
    connectionConnected: "connected" as const,
    connectionError: "error" as const,
    // 家族三级降级标记（false=样例管线在位，真连由 callChat 内部判定）
    mockMode: false,
    // 文案（面板同时走 zhT，此处兜底）
    inputPlaceholder: "输入消息，Enter 发送…",
    noMessages: "暂无消息",
    noSessions: "暂无会话",
    you: "你",
    assistant: "助手",
    startHint: "选择模型后开始对话",
    selectModel: "选择模型",
    capabilities: PROVIDER_CAPABILITIES,
    abort: () => abortRef.current?.abort(),
  };
}
