/**
 * @file: CommandCenterPage.tsx
 * @description: AI Assistant 命令中心 —— 浮窗 commands Tab 的正身化页面
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [commands]
 * @trace_id: YYC3-ai-assistant-commands-20261006-001
 */

import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  BookOpen, Cpu, Download, Eraser, History, MessageSquare,
  Plug, Settings, Shield, Sparkles, type LucideIcon,
} from "lucide-react";
import { GlassCard } from "../shared/GlassCard";
import { ASSISTANT_COMMANDS, ASSISTANT_COMMAND_CATEGORIES } from "./ai-assistant-config";

const ICON_MAP: Record<string, LucideIcon> = {
  MessageSquare, Cpu, Eraser, Download, Plug, BookOpen, Settings, History, Sparkles, Shield,
};

const ACTION_ROUTES: Record<string, string> = {
  "cmd-06": "/prompts",
  "cmd-07": "/settings",
  "cmd-08": "/chat",
};

export function CommandCenterPage() {
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();

  const filtered = useMemo(
    () => (filter === "all" ? ASSISTANT_COMMANDS : ASSISTANT_COMMANDS.filter((c) => c.category === filter)),
    [filter],
  );

  const handleRun = (id: string) => {
    const route = ACTION_ROUTES[id];
    if (route) {
      navigate(route);
      return;
    }
    // 其余命令跳转对话页并携带指令（由对话层解释执行）
    navigate(`/chat?q=${encodeURIComponent(id)}`);
  };

  return (
    <div className="space-y-4" data-testid="assistant-command-center">
      <div className="flex items-center gap-2 flex-wrap">
        {ASSISTANT_COMMAND_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setFilter(cat.key)}
            data-testid={`cmd-filter-${cat.key}`}
            className="px-3 py-1.5 rounded-lg border transition-all"
            style={{
              fontSize: "0.75rem",
              background: filter === cat.key ? "rgba(0,212,255,0.12)" : "transparent",
              borderColor: filter === cat.key ? "rgba(0,212,255,0.35)" : "rgba(0,212,255,0.15)",
              color: filter === cat.key ? "#00d4ff" : "rgba(0,212,255,0.55)",
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((cmd) => {
          const Icon = ICON_MAP[cmd.icon] ?? Sparkles;
          return (
            <button
              key={cmd.id}
              onClick={() => handleRun(cmd.id)}
              data-testid={`assistant-cmd-${cmd.id}`}
              className="text-left"
            >
              <GlassCard className="p-4 h-full hover:border-[rgba(0,212,255,0.4)] transition-all">
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${cmd.color}18`, border: `1px solid ${cmd.color}33` }}
                  >
                    <Icon className="w-4.5 h-4.5" style={{ color: cmd.color, width: 18, height: 18 }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[#e0f0ff] font-medium" style={{ fontSize: "0.88rem" }}>
                      {cmd.label}
                    </div>
                    <div className="text-[rgba(224,240,255,0.55)] mt-0.5" style={{ fontSize: "0.72rem" }}>
                      {cmd.desc}
                    </div>
                  </div>
                </div>
              </GlassCard>
            </button>
          );
        })}
      </div>
    </div>
  );
}
