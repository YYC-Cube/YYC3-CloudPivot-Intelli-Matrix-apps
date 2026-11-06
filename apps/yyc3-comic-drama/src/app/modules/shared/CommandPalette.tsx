/**
 * @file: CommandPalette.tsx
 * @description: CommandPalette.tsx
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-04-08
 * @updated: 2026-04-08
 * @status: active
 * @tags: [component]
 */

import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  BrainCircuit,
  Clapperboard,
  Code2,
  Cpu,
  Database,
  FileSearch,
  Film,
  FolderOpen,
  Gauge,
  GitBranch,
  HardDrive,
  House,
  Keyboard,
  Layers,
  Package,
  Paintbrush,
  Search,
  ServerCog,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
  Wrench,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../../hooks/useI18n";
import { SHORTCUT_LIST } from "../../hooks/useKeyboardShortcuts";

const iconMap: Record<string, React.ElementType> = {
  Activity, Bell, Shield, Wrench, FolderOpen, Terminal,
  Code2, FileSearch, Users, Settings, Bot, BarChart3,
  Cpu, Smartphone, HardDrive, Database, GitBranch, BrainCircuit,
  Package, Gauge, ServerCog,
  Clapperboard, House, Layers, Film, Sparkles, TrendingUp, Paintbrush,
};

interface PaletteItem {
  id: string;
  labelKey: string;
  descKey: string;
  category: string;
  icon: string;
  path?: string;
  shortcut?: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  // ── 漫剧工场域 ──
  { id: "nav-studio", labelKey: "nav.cdStudio", descKey: "palette.navigate", category: "nav", icon: "Clapperboard", path: "/studio", shortcut: "⌘+Shift+F" },
  { id: "nav-studio-home", labelKey: "nav.cdHome", descKey: "palette.navigate", category: "nav", icon: "House", path: "/studio/home" },
  { id: "nav-studio-pipeline", labelKey: "nav.cdPipeline", descKey: "palette.navigate", category: "nav", icon: "Layers", path: "/studio/pipeline" },
  { id: "nav-studio-gates", labelKey: "nav.cdGates", descKey: "palette.navigate", category: "nav", icon: "Shield", path: "/studio/gates" },
  { id: "nav-studio-storyboard", labelKey: "nav.cdStoryboard", descKey: "palette.navigate", category: "nav", icon: "Film", path: "/studio/storyboard" },
  { id: "nav-studio-consistency", labelKey: "nav.cdConsistency", descKey: "palette.navigate", category: "nav", icon: "Sparkles", path: "/studio/consistency" },
  { id: "nav-studio-cost", labelKey: "nav.cdCost", descKey: "palette.navigate", category: "nav", icon: "Gauge", path: "/studio/cost" },
  { id: "nav-studio-northstar", labelKey: "nav.cdNorthstar", descKey: "palette.navigate", category: "nav", icon: "TrendingUp", path: "/studio/northstar" },
  { id: "nav-studio-deliverables", labelKey: "nav.cdDeliverables", descKey: "palette.navigate", category: "nav", icon: "Package", path: "/studio/deliverables" },
  // ── 系统管理组 ──
  { id: "nav-users", labelKey: "nav.userMgmt", descKey: "palette.navigate", category: "nav", icon: "Users", path: "/users" },
  { id: "nav-settings", labelKey: "nav.settings", descKey: "settings.title", category: "nav", icon: "Settings", path: "/settings" },
  { id: "nav-rbac", labelKey: "nav.rbac", descKey: "palette.navigate", category: "nav", icon: "Shield", path: "/rbac" },
  { id: "nav-theme", labelKey: "nav.theme", descKey: "palette.navigate", category: "nav", icon: "Paintbrush", path: "/theme" },
  { id: "nav-storage", labelKey: "nav.storageManager", descKey: "palette.navigate", category: "nav", icon: "HardDrive", path: "/storage" },
  { id: "nav-dataeditor", labelKey: "nav.dataEditor", descKey: "palette.navigate", category: "nav", icon: "Package", path: "/data-editor" },
];

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        setQuery("");
        setSelectedIndex(0);
        setShowShortcuts(false);
      }, 0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) { return PALETTE_ITEMS; }
    const q = query.toLowerCase();
    return PALETTE_ITEMS.filter(
      (item) =>
        t(item.labelKey).toLowerCase().includes(q) ||
        t(item.descKey).toLowerCase().includes(q) ||
        (item.path ?? "").toLowerCase().includes(q)
    );
  }, [query, t]);

  const handleSelect = useCallback(
    (item: PaletteItem) => {
      if (item.path) {
        navigate(item.path);
      }
      onClose();
    },
    [navigate, onClose]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          handleSelect(filteredItems[selectedIndex]);
        }
      }
    },
    [filteredItems, selectedIndex, handleSelect, onClose]
  );

  if (!isOpen) { return null; }

  return (
    <>
      {/* 遮罩 */}
      <div
        data-testid="command-palette-overlay"
        className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* 面板 */}
      <div
        data-testid="command-palette"
        className="fixed left-1/2 top-[15%] z-[9999] w-[90vw] max-w-xl -translate-x-1/2 rounded-xl border border-[#00d4ff]/30 bg-[#0a1628]/95 shadow-2xl shadow-[#00d4ff]/10 backdrop-blur-md"
      >
        {/* 搜索栏 */}
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <Search className="h-5 w-5 text-[#00d4ff]" />
          <input
            ref={inputRef}
            data-testid="palette-input"
            className="flex-1 bg-transparent text-white placeholder-white/40 outline-none"
            placeholder={t("palette.placeholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <button
            data-testid="shortcuts-toggle"
            className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-[#00d4ff]"
            onClick={() => setShowShortcuts((prev) => !prev)}
            title={t("palette.shortcutHelp")}
          >
            <Keyboard className="h-4 w-4" />
          </button>
          <button
            className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-white"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 快捷键面板 */}
        {showShortcuts && (
          <div data-testid="shortcuts-panel" className="border-b border-white/10 px-4 py-3">
            <h3 className="mb-2 text-sm text-[#00d4ff]">{t("palette.shortcutHelp")}</h3>
            <div className="grid grid-cols-2 gap-1">
              {SHORTCUT_LIST.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded px-2 py-1 text-xs text-white/60">
                  <span>{s.description}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#00d4ff]">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 结果列表 */}
        <div data-testid="palette-results" className="max-h-[50vh] overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-white/40">
              {t("palette.noResults")}
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = iconMap[item.icon] || Activity;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  data-testid={`palette-item-${item.id}`}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${isSelected
                      ? "bg-[#00d4ff]/15 text-[#00d4ff]"
                      : "text-white/70 hover:bg-white/5 hover:text-white"
                    }`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="flex-1 truncate">
                    <span className="text-sm">{t(item.labelKey)}</span>
                    <span className="ml-2 text-xs text-white/30">{t(item.descKey)}</span>
                  </div>
                  {item.shortcut && (
                    <kbd className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/40">
                      {item.shortcut}
                    </kbd>
                  )}
                  <ArrowRight className="h-3 w-3 shrink-0 text-white/20" />
                </button>
              );
            })
          )}
        </div>

        {/* 底部提示 */}
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] text-white/30">
          <span>↑↓ {t("palette.navigate")} · Enter {t("palette.enter")} · Esc {t("palette.escape")}</span>
          <span>{filteredItems.length} {t("palette.navigate")}</span>
        </div>
      </div>
    </>
  );
}
