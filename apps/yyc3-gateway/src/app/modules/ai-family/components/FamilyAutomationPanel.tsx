/**
 * @file: FamilyAutomationPanel.tsx
 * @description: E3 家族自动化面板 —— 规则列表/新建/启停/删除（挂载于 FamilyChat 侧栏，记忆面板之下）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e3], [automation], [component]
 * @trace_id: YYC3-aifamily-automation-panel-20261006-001
 */

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Trash2, Zap } from "lucide-react";
import {
  familyAutomationEngine,
  type AutomationRule,
  type AutomationTriggerType,
} from "../../../lib/family-automation-engine";

const TRIGGER_LABEL: Record<AutomationTriggerType, string> = {
  time: "定时",
  keyword: "关键词",
  memory: "新记忆",
};

interface FamilyAutomationPanelProps {
  engine?: typeof familyAutomationEngine;
  /** 家人选项（id + 名称） */
  members: Array<{ id: string; name: string }>;
  defaultOpen?: boolean;
}

export function FamilyAutomationPanel({ engine, members, defaultOpen = false }: FamilyAutomationPanelProps) {
  const eng = engine ?? familyAutomationEngine;
  const [open, setOpen] = useState(defaultOpen);
  const [version, setVersion] = useState(0);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    triggerType: "time" as AutomationTriggerType,
    hhmm: "08:00",
    keyword: "",
    actorId: members[0]?.id ?? "navigator",
    template: "",
    speak: false,
  });

  const rules: AutomationRule[] = useMemo(() => {
    void version;
    return eng.list();
  }, [eng, version]);

  const actorName = (id: string) => members.find((m) => m.id === id)?.name ?? id;

  const handleCreate = () => {
    if (draft.triggerType === "time" && !/^\d{2}:\d{2}$/.test(draft.hhmm)) { return; }
    if (draft.triggerType === "keyword" && !draft.keyword.trim()) { return; }
    if (!draft.template.trim()) { return; }
    eng.add({
      enabled: true,
      trigger:
        draft.triggerType === "time"
          ? { type: "time", hhmm: draft.hhmm }
          : draft.triggerType === "keyword"
            ? { type: "keyword", keyword: draft.keyword.trim() }
            : { type: "memory" },
      actorId: draft.actorId,
      template: draft.template.trim(),
      speak: draft.speak,
    });
    setDraft((d) => ({ ...d, template: "", keyword: "" }));
    setCreating(false);
    setVersion((v) => v + 1);
  };

  return (
    <div className="border-t border-[rgba(0,180,255,0.08)]" data-testid="family-automation-panel">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[rgba(0,212,255,0.04)] transition-colors"
        style={{ fontSize: "0.72rem" }}
      >
        <span className="flex items-center gap-2 text-[rgba(170,85,255,0.8)]">
          <Zap className="w-3.5 h-3.5" />
          家族自动化
          <span
            className="px-1.5 py-0.5 rounded"
            style={{ background: "rgba(170,85,255,0.12)", color: "#aa55ff", fontSize: "0.62rem" }}
            data-testid="automation-count"
          >
            {rules.length}
          </span>
        </span>
        {open ? <ChevronDown className="w-3.5 h-3.5 text-[rgba(170,85,255,0.5)]" /> : <ChevronRight className="w-3.5 h-3.5 text-[rgba(170,85,255,0.5)]" />}
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-1.5">
          {rules.length === 0 && !creating && (
            <p className="text-[rgba(224,240,255,0.35)] px-1 py-2" style={{ fontSize: "0.68rem" }}>
              还没有自动化规则 — 创建一条，让家人主动为你做事。
            </p>
          )}

          {rules.map((r) => (
            <div
              key={r.id}
              className="px-2.5 py-2 rounded-lg"
              style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(170,85,255,0.1)" }}
              data-testid={`automation-rule-${r.id}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[rgba(224,240,255,0.8)] truncate" style={{ fontSize: "0.68rem" }}>
                  {r.template}
                </span>
                <button
                  onClick={() => { eng.remove(r.id); setVersion((v) => v + 1); }}
                  data-testid={`automation-del-${r.id}`}
                  className="shrink-0 p-1 rounded hover:bg-[rgba(255,51,102,0.1)]"
                  title="删除"
                >
                  <Trash2 className="w-3 h-3 text-[rgba(255,51,102,0.6)]" />
                </button>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="px-1.5 py-0.5 rounded" style={{ background: "rgba(170,85,255,0.12)", color: "#aa55ff", fontSize: "0.6rem" }}>
                  {TRIGGER_LABEL[r.trigger.type]}
                  {r.trigger.type === "time" && r.trigger.hhmm ? ` ${r.trigger.hhmm}` : ""}
                  {r.trigger.type === "keyword" && r.trigger.keyword ? `:${r.trigger.keyword}` : ""}
                </span>
                <span className="text-[rgba(224,240,255,0.4)]" style={{ fontSize: "0.6rem" }}>
                  → {actorName(r.actorId)}
                </span>
                <button
                  onClick={() => { eng.update(r.id, { enabled: !r.enabled }); setVersion((v) => v + 1); }}
                  data-testid={`automation-toggle-${r.id}`}
                  className="ml-auto px-1.5 py-0.5 rounded"
                  style={{
                    background: r.enabled ? "rgba(0,255,136,0.1)" : "rgba(0,0,0,0.3)",
                    color: r.enabled ? "#00ff88" : "rgba(224,240,255,0.4)",
                    fontSize: "0.6rem",
                  }}
                >
                  {r.enabled ? "已启用" : "已停用"}
                </button>
              </div>
            </div>
          ))}

          {creating ? (
            <div className="px-2.5 py-2 rounded-lg space-y-1.5" style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(170,85,255,0.2)" }}>
              <div className="flex gap-1">
                {(["time", "keyword", "memory"] as AutomationTriggerType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setDraft((d) => ({ ...d, triggerType: t }))}
                    data-testid={`automation-trigger-${t}`}
                    className="px-1.5 py-0.5 rounded"
                    style={{
                      background: draft.triggerType === t ? "rgba(170,85,255,0.18)" : "rgba(0,0,0,0.3)",
                      color: draft.triggerType === t ? "#aa55ff" : "rgba(224,240,255,0.4)",
                      fontSize: "0.6rem",
                    }}
                  >
                    {TRIGGER_LABEL[t]}
                  </button>
                ))}
              </div>
              {draft.triggerType === "time" && (
                <input
                  type="time"
                  value={draft.hhmm}
                  onChange={(e) => setDraft((d) => ({ ...d, hhmm: e.target.value }))}
                  data-testid="automation-hhmm"
                  className="w-full px-2 py-1.5 rounded bg-[rgba(0,0,0,0.3)] border border-[rgba(170,85,255,0.2)] text-[#e0f0ff] outline-none"
                  style={{ fontSize: "0.68rem" }}
                />
              )}
              {draft.triggerType === "keyword" && (
                <input
                  value={draft.keyword}
                  onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
                  placeholder="触发关键词，如：天气"
                  data-testid="automation-keyword"
                  className="w-full px-2 py-1.5 rounded bg-[rgba(0,0,0,0.3)] border border-[rgba(170,85,255,0.2)] text-[#e0f0ff] outline-none"
                  style={{ fontSize: "0.68rem" }}
                />
              )}
              <select
                value={draft.actorId}
                onChange={(e) => setDraft((d) => ({ ...d, actorId: e.target.value }))}
                data-testid="automation-actor"
                className="w-full px-2 py-1.5 rounded bg-[rgba(0,0,0,0.3)] border border-[rgba(170,85,255,0.2)] text-[#e0f0ff] outline-none"
                style={{ fontSize: "0.68rem" }}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <textarea
                value={draft.template}
                onChange={(e) => setDraft((d) => ({ ...d, template: e.target.value }))}
                placeholder="消息模板，支持 {{时间}} {{家人}} {{记忆数}}"
                data-testid="automation-template"
                rows={2}
                className="w-full px-2 py-1.5 rounded bg-[rgba(0,0,0,0.3)] border border-[rgba(170,85,255,0.2)] text-[#e0f0ff] outline-none resize-none"
                style={{ fontSize: "0.68rem" }}
              />
              <label className="flex items-center gap-1.5 text-[rgba(224,240,255,0.5)]" style={{ fontSize: "0.62rem" }}>
                <input
                  type="checkbox"
                  checked={draft.speak}
                  onChange={(e) => setDraft((d) => ({ ...d, speak: e.target.checked }))}
                  data-testid="automation-speak"
                />
                语音播报（E2）
              </label>
              <div className="flex gap-1.5">
                <button
                  onClick={handleCreate}
                  data-testid="automation-create-btn"
                  className="px-2 py-1 rounded"
                  style={{ background: "rgba(170,85,255,0.18)", color: "#aa55ff", fontSize: "0.65rem" }}
                >
                  创建
                </button>
                <button
                  onClick={() => setCreating(false)}
                  className="px-2 py-1 rounded text-[rgba(224,240,255,0.5)]"
                  style={{ fontSize: "0.65rem" }}
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              data-testid="automation-new"
              className="w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border border-dashed"
              style={{ borderColor: "rgba(170,85,255,0.25)", color: "rgba(170,85,255,0.7)", fontSize: "0.65rem" }}
            >
              <Plus className="w-3 h-3" /> 新建自动化规则
            </button>
          )}
        </div>
      )}
    </div>
  );
}
