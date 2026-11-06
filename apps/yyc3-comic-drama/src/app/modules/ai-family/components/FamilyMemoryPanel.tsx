/**
 * @file: FamilyMemoryPanel.tsx
 * @description: E1 家人长期记忆面板 —— 记忆列表/遗忘管理（挂载于 FamilyChat 侧栏底部）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [e1], [memory], [component]
 * @trace_id: YYC3-aifamily-memory-panel-20261006-001
 */

import React, { useMemo, useState } from "react";
import { Brain, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import {
  familyMemoryEngine,
  type FamilyMemoryEngine,
  type FamilyMemoryRecord,
  type MemoryKind,
} from "../../../lib/family-memory-engine";

const KIND_META: Record<MemoryKind, { label: string; color: string }> = {
  preference: { label: "偏好", color: "#00d4ff" },
  fact: { label: "事实", color: "#00ff88" },
  routine: { label: "习惯", color: "#ffaa00" },
};

interface FamilyMemoryPanelProps {
  /** 记忆引擎（测试可注入隔离实例） */
  engine?: FamilyMemoryEngine;
  /** 默认展开 */
  defaultOpen?: boolean;
}

export function FamilyMemoryPanel({ engine, defaultOpen = true }: FamilyMemoryPanelProps) {
  const mem = engine ?? familyMemoryEngine;
  const [open, setOpen] = useState(defaultOpen);
  const [version, setVersion] = useState(0);

  const memories: FamilyMemoryRecord[] = useMemo(() => {
    void version;
    return mem.list();
  }, [mem, version]);

  const handleForget = (id: string) => {
    mem.forget(id);
    setVersion((v) => v + 1);
  };

  return (
    <div className="border-t border-[rgba(0,180,255,0.08)]" data-testid="family-memory-panel">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[rgba(0,212,255,0.04)] transition-colors"
        style={{ fontSize: "0.72rem" }}
      >
        <span className="flex items-center gap-2 text-[rgba(0,212,255,0.7)]">
          <Brain className="w-3.5 h-3.5" />
          家人记忆
          <span
            className="px-1.5 py-0.5 rounded"
            style={{ background: "rgba(0,212,255,0.1)", color: "#00d4ff", fontSize: "0.62rem" }}
            data-testid="memory-count"
          >
            {memories.length}
          </span>
        </span>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-[rgba(0,212,255,0.4)]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[rgba(0,212,255,0.4)]" />
        )}
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-1.5 max-h-56 overflow-y-auto">
          {memories.length === 0 && (
            <p className="text-[rgba(224,240,255,0.35)] px-1 py-2" style={{ fontSize: "0.68rem" }}>
              还没有记忆 — 聊聊你的喜好，我会悄悄记住。
            </p>
          )}
          {memories.map((m) => {
            const meta = KIND_META[m.kind];
            return (
              <div
                key={m.id}
                className="flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg"
                style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(0,180,255,0.08)" }}
                data-testid={`memory-item-${m.id}`}
              >
                <div className="min-w-0">
                  <span
                    className="px-1.5 py-0.5 rounded mr-1.5"
                    style={{ background: `${meta.color}18`, color: meta.color, fontSize: "0.6rem" }}
                  >
                    {meta.label}
                  </span>
                  <span className="text-[rgba(224,240,255,0.8)]" style={{ fontSize: "0.68rem" }}>
                    {m.content}
                  </span>
                </div>
                <button
                  onClick={() => handleForget(m.id)}
                  data-testid={`memory-forget-${m.id}`}
                  className="shrink-0 p-1 rounded hover:bg-[rgba(255,51,102,0.1)] transition-colors"
                  title="遗忘"
                >
                  <Trash2 className="w-3 h-3 text-[rgba(255,51,102,0.6)]" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
