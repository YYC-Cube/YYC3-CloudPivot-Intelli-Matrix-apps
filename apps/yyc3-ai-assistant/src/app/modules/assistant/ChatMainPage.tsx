/**
 * @file: ChatMainPage.tsx
 * @description: AI Assistant 对话主界面 —— AIAssistant 浮窗的正身化形态（全屏对话流）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [chat]
 * @trace_id: YYC3-ai-assistant-chat-20261006-001
 */

import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { SDKChatPanel } from "../chat/SDKChatPanel";
import { useI18n } from "../../hooks/useI18n";
import { useProviderSlice } from "../../store/slices/provider-slice";

/**
 * 正身化设计：对话主界面 = SDKChatPanel 全屏形态（真实 SDK 通道，apiKey 配置后即真连）。
 * AIAssistant.tsx（浮窗内核，Mock 词表）保留在 Layout 作为全局轻量唤起（⌘J），
 * 两者共享 provider-slice 模型配置 —— "浮窗是快捷方式，本页是正身"。
 */
export function ChatMainPage() {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const embedded = searchParams.get("embedded") === "1";
  const topRef = useRef<HTMLDivElement>(null);
  const { configuredModels } = useProviderSlice();

  useEffect(() => {
    topRef.current?.scrollIntoView();
  }, []);

  return (
    <div className="h-full flex flex-col" data-testid="assistant-chat-main">
      <div ref={topRef} className="flex items-center justify-between px-4 pt-3 pb-2">
        <div>
          <h1 className="text-[#e0f0ff] font-semibold" style={{ fontSize: "1.05rem" }}>
            {t("assistant.chatTitle") || "智能助理"}
          </h1>
          <p className="text-[rgba(0,212,255,0.55)]" style={{ fontSize: "0.72rem" }}>
            {configuredModels.length > 0
              ? `${configuredModels.length} ${t("assistant.modelsConfigured") || "个模型已配置"}`
              : t("assistant.noModelHint") || "尚未配置模型 — 前往「模型提供方」添加"}
          </p>
        </div>
      </div>
      <div className={`flex-1 ${embedded ? "" : "px-2 pb-3"} min-h-0`}>
        <SDKChatPanel embedded={embedded} />
      </div>
    </div>
  );
}
