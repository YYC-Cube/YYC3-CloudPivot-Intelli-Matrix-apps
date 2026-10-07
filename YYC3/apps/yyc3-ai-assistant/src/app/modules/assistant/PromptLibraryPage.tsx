/**
 * @file: PromptLibraryPage.tsx
 * @description: AI Assistant Prompt 库 —— 浮窗 prompts Tab 的正身化页面（本地 CRUD + localStorage 持久化）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [prompts]
 * @trace_id: YYC3-ai-assistant-prompt-library-20261006-001
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Copy, Plus, Sparkles, Trash2 } from "lucide-react";
import { GlassCard } from "../shared/GlassCard";
import { ASSISTANT_PROMPTS, type AssistantPromptPreset } from "./ai-assistant-config";

const CUSTOM_KEY = "yyc3:ai-assistant:custom_prompts";

interface CustomPrompt {
  id: string;
  name: string;
  prompt: string;
  category: string;
}

function loadCustom(): CustomPrompt[] {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "[]") as CustomPrompt[];
  } catch {
    return [];
  }
}

export function PromptLibraryPage() {
  const [custom, setCustom] = useState<CustomPrompt[]>(loadCustom);
  const [draft, setDraft] = useState({ name: "", prompt: "" });
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
  }, [custom]);

  const addCustom = () => {
    if (!draft.name.trim() || !draft.prompt.trim()) return;
    setCustom((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, name: draft.name.trim(), prompt: draft.prompt.trim(), category: "自定义" },
    ]);
    setDraft({ name: "", prompt: "" });
  };

  const use = (p: AssistantPromptPreset | CustomPrompt) => {
    // 应用预设 → 携带提示词跳转对话页
    navigate(`/chat?preset=${encodeURIComponent(p.prompt)}`);
  };

  return (
    <div className="space-y-4" data-testid="assistant-prompt-library">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {ASSISTANT_PROMPTS.map((p) => (
          <GlassCard key={p.id} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[#e0f0ff] font-medium" style={{ fontSize: "0.88rem" }}>{p.name}</div>
              <span className="px-2 py-0.5 rounded text-[0.6rem]" style={{ background: "rgba(0,212,255,0.1)", color: "#00d4ff" }}>
                {p.category}
              </span>
            </div>
            <p className="text-[rgba(224,240,255,0.55)]" style={{ fontSize: "0.72rem", lineHeight: 1.5 }}>{p.prompt}</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => use(p)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem]"
                style={{ background: "rgba(0,212,255,0.12)", color: "#00d4ff" }}
              >
                <Sparkles className="w-3.5 h-3.5" /> 使用
              </button>
              <button
                onClick={() => navigator.clipboard?.writeText(p.prompt)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem]"
                style={{ background: "rgba(0,212,255,0.06)", color: "rgba(0,212,255,0.7)" }}
              >
                <Copy className="w-3.5 h-3.5" /> 复制
              </button>
            </div>
          </GlassCard>
        ))}
      </div>

      {custom.map((p) => (
        <GlassCard key={p.id} className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[#e0f0ff] font-medium" style={{ fontSize: "0.88rem" }}>{p.name}</div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[0.6rem]" style={{ background: "rgba(0,255,136,0.1)", color: "#00ff88" }}>{p.category}</span>
              <button onClick={() => use(p)} className="px-3 py-1.5 rounded-lg text-[0.7rem]" style={{ background: "rgba(0,212,255,0.12)", color: "#00d4ff" }}>使用</button>
              <button
                onClick={() => setCustom((prev) => prev.filter((x) => x.id !== p.id))}
                data-testid={`prompt-del-${p.id}`}
                className="p-1.5 rounded-lg"
                style={{ background: "rgba(255,51,102,0.08)", color: "#ff3366" }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-[rgba(224,240,255,0.55)]" style={{ fontSize: "0.72rem" }}>{p.prompt}</p>
        </GlassCard>
      ))}

      <GlassCard className="p-4">
        <div className="text-[#e0f0ff] font-medium mb-3 flex items-center gap-2" style={{ fontSize: "0.88rem" }}>
          <Plus className="w-4 h-4 text-[#00d4ff]" /> 新增自定义提示词
        </div>
        <input
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder="名称（如：周报助手）"
          data-testid="prompt-draft-name"
          className="w-full mb-2 px-3 py-2 rounded-lg bg-[rgba(0,0,0,0.25)] border border-[rgba(0,212,255,0.15)] text-[#e0f0ff] text-[0.78rem] outline-none focus:border-[rgba(0,212,255,0.4)]"
        />
        <textarea
          value={draft.prompt}
          onChange={(e) => setDraft((d) => ({ ...d, prompt: e.target.value }))}
          placeholder="提示词内容…"
          data-testid="prompt-draft-body"
          rows={3}
          className="w-full mb-3 px-3 py-2 rounded-lg bg-[rgba(0,0,0,0.25)] border border-[rgba(0,212,255,0.15)] text-[#e0f0ff] text-[0.78rem] outline-none focus:border-[rgba(0,212,255,0.4)] resize-none"
        />
        <button
          onClick={addCustom}
          data-testid="prompt-add-btn"
          className="px-4 py-2 rounded-lg text-[0.75rem]"
          style={{ background: "rgba(0,212,255,0.15)", color: "#00d4ff" }}
        >
          添加到库
        </button>
      </GlassCard>
    </div>
  );
}
