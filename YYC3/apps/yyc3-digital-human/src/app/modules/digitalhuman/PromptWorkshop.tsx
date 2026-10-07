/**
 * @file: PromptWorkshop.tsx
 * @description: 提示词工坊 · 模板 CRUD（PromptLibrary 范式，localStorage 持久化）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 */

import { useEffect, useState } from "react";

interface PromptTemplate {
  id: string;
  name: string;
  text: string;
}

const STORAGE_KEY = "yyc3:digital-human:prompt-templates";

const BUILTIN: PromptTemplate[] = [
  { id: "tpl-1", name: "数字人口播·标准", text: "工装数字人，正面半身，口播语气平稳，唇形清晰，晨光环境" },
  { id: "tpl-2", name: "多语言配音·特写", text: "特写口型镜头，语速适中，英文/中文双语口型对齐优先" },
];

function loadTemplates(): PromptTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { return JSON.parse(raw) as PromptTemplate[]; }
  } catch { /* ignore */ }
  return BUILTIN;
}

export function PromptWorkshop() {
  const [items, setItems] = useState<PromptTemplate[]>(loadTemplates);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items]);

  return (
    <div className="p-6 max-w-[880px] mx-auto" data-testid="dh-prompts-page">
      <h1 className="text-xl font-bold text-white/90 mb-4">提示词工坊</h1>
      <div className="rounded-xl p-4 border border-[#00d4ff33] bg-[rgba(6,14,31,.6)]">
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="输入自定义提示词模板..."
            data-testid="dh-prompt-input"
            className="flex-1 bg-white/5 border border-[#00d4ff33] rounded-lg px-3 py-2 text-sm text-white/80 outline-none"
          />
          <button
            data-testid="dh-prompt-add"
            onClick={() => {
              if (!draft.trim()) { return; }
              setItems([...items, { id: `tpl-${Date.now()}`, name: `自定义 ${items.length + 1}`, text: draft.trim() }]);
              setDraft("");
            }}
            className="px-4 py-2 rounded-lg text-sm border border-[#00ff8855] text-[#00ff88]">
            添加
          </button>
        </div>
      </div>
      <div className="mt-4 space-y-2" data-testid="dh-prompt-list">
        {items.map((t) => (
          <div key={t.id} className="rounded-lg px-4 py-2 bg-[rgba(6,14,31,.6)] border border-[#00d4ff22] flex items-center justify-between">
            <div>
              <div className="text-sm text-white/80">{t.name}</div>
              <div className="text-xs text-white/45">{t.text}</div>
            </div>
            <button
              onClick={() => setItems(items.filter((x) => x.id !== t.id))}
              className="text-xs text-[#ff3366]/70 hover:text-[#ff3366]">删除</button>
          </div>
        ))}
      </div>
    </div>
  );
}
