/**
 * @file: VoiceEngineStatusCard.tsx
 * @description: E2 语音引擎状态卡 —— 能力/适配器/状态/播报开关（挂载于 FamilyVoiceSystem 页首）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e2], [voice], [component]
 * @trace_id: YYC3-aifamily-voice-status-card-20261006-001
 */

import React, { useState } from "react";
import { Mic, Volume2, Wifi, WifiOff, Activity } from "lucide-react";
import { GlassCard } from "../../shared/GlassCard";
import {
  familyVoiceEngine,
  type VoiceEngineState,
  type VoiceAdapter,
} from "../../../lib/family-voice-engine";

const STATE_LABEL: Record<VoiceEngineState, { text: string; color: string }> = {
  idle: { text: "待命", color: "#00ff88" },
  listening: { text: "聆听中", color: "#ff3366" },
  recognizing: { text: "识别中", color: "#ffdd00" },
  speaking: { text: "播报中", color: "#00d4ff" },
  unsupported: { text: "不可用", color: "rgba(224,240,255,0.4)" },
};

interface VoiceEngineStatusCardProps {
  /** 测试可注入引擎实例 */
  engine?: typeof familyVoiceEngine;
}

export function VoiceEngineStatusCard({ engine }: VoiceEngineStatusCardProps) {
  const voice = engine ?? familyVoiceEngine;
  const cap = voice.capabilities();
  const [state, setState] = useState<VoiceEngineState>(voice.getState());
  const [ttsOn, setTtsOn] = useState(voice.ttsEnabled);
  const [version, setVersion] = useState(0);

  React.useEffect(() => voice.subscribe(setState), [voice]);
  void version;

  const stateMeta = STATE_LABEL[state];

  return (
    <GlassCard className="p-4" data-testid="voice-engine-status-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#00d4ff]" />
          <span className="text-[#e0f0ff] font-medium" style={{ fontSize: "0.85rem" }}>
            语音引擎状态
          </span>
          <span
            className="px-2 py-0.5 rounded"
            style={{ background: `${stateMeta.color}18`, color: stateMeta.color, fontSize: "0.62rem" }}
            data-testid="voice-state"
          >
            {stateMeta.text}
          </span>
        </div>
        <span className="text-[rgba(224,240,255,0.4)]" style={{ fontSize: "0.65rem" }}>
          E2 · V1 即时层
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div
          className="rounded-lg p-2.5"
          style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(0,180,255,0.08)" }}
          data-testid="voice-cap-stt"
        >
          <div className="flex items-center gap-1.5 mb-1">
            <Mic className="w-3.5 h-3.5 text-[#00d4ff]" />
            <span className="text-[rgba(224,240,255,0.5)]" style={{ fontSize: "0.62rem" }}>语音识别</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: cap.stt ? "#00ff88" : "rgba(224,240,255,0.4)" }}>
            {cap.stt ? "可用" : "不可用"}
          </div>
          {cap.stt && (
            <div className="flex items-center gap-1 mt-0.5">
              {cap.sttOnline ? (
                <Wifi className="w-3 h-3 text-[#ffdd00]" />
              ) : (
                <WifiOff className="w-3 h-3 text-[#00ff88]" />
              )}
              <span className="text-[rgba(224,240,255,0.4)]" style={{ fontSize: "0.6rem" }}>
                {cap.sttOnline ? "在线服务" : "本地推理"}
              </span>
            </div>
          )}
        </div>

        <div
          className="rounded-lg p-2.5"
          style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(0,180,255,0.08)" }}
          data-testid="voice-cap-tts"
        >
          <div className="flex items-center gap-1.5 mb-1">
            <Volume2 className="w-3.5 h-3.5 text-[#00ff88]" />
            <span className="text-[rgba(224,240,255,0.5)]" style={{ fontSize: "0.62rem" }}>语音播报</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: cap.tts ? "#00ff88" : "rgba(224,240,255,0.4)" }}>
            {cap.tts ? "可用" : "不可用"}
          </div>
          {cap.tts && (
            <button
              onClick={() => {
                voice.setTtsEnabled(!ttsOn);
                setTtsOn(!ttsOn);
              }}
              data-testid="voice-tts-toggle"
              className="mt-0.5 px-1.5 py-0.5 rounded"
              style={{
                background: ttsOn ? "rgba(0,255,136,0.1)" : "rgba(0,0,0,0.3)",
                color: ttsOn ? "#00ff88" : "rgba(224,240,255,0.4)",
                fontSize: "0.6rem",
              }}
            >
              {ttsOn ? "播报开" : "播报关"}
            </button>
          )}
        </div>

        <div
          className="rounded-lg p-2.5"
          style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(0,180,255,0.08)" }}
          data-testid="voice-cap-adapter"
        >
          <div className="flex items-center gap-1.5 mb-1">
            <Activity className="w-3.5 h-3.5 text-[#aa55ff]" />
            <span className="text-[rgba(224,240,255,0.5)]" style={{ fontSize: "0.62rem" }}>适配器</span>
          </div>
          <div className="text-[#e0f0ff]" style={{ fontSize: "0.75rem" }}>
            {voice.adapterLabel}
          </div>
          <div className="flex gap-1 mt-1.5">
            {voice.availableAdapters().map(({ adapter, active, supported }: { adapter: VoiceAdapter; active: boolean; supported: boolean }) => (
              <button
                key={adapter.id}
                onClick={() => {
                  if (voice.switchTo(adapter.id)) { setVersion((v) => v + 1); }
                }}
                disabled={!supported}
                data-testid={`voice-adapter-${adapter.id}`}
                className="px-1.5 py-0.5 rounded transition-all disabled:opacity-30"
                style={{
                  background: active ? "rgba(170,85,255,0.15)" : "rgba(0,0,0,0.3)",
                  color: active ? "#aa55ff" : "rgba(224,240,255,0.4)",
                  fontSize: "0.6rem",
                }}
                title={supported ? `切换到 ${adapter.label}` : "当前环境不支持"}
              >
                {adapter.id === "webspeech" ? "V1 在线" : "V2 本地"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
