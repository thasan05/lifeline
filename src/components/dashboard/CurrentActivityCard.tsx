"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Square,
  RefreshCw,
  Folder,
  Tag,
  Clock,
  Sparkles,
  ChevronRight,
  Plus,
  Send,
} from "lucide-react";
import { Activity, Category } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { haptics } from "@/lib/haptics";
import { parseNaturalLanguageActivity } from "@/lib/nlpParser";
import { dataService } from "@/lib/dataService";

interface CurrentActivityCardProps {
  activeActivity: Activity | null;
  categories: Category[];
  onActivityChanged: () => void;
}

const DEFAULT_PRESETS = [
  { name: "Coding", categoryName: "Coding", color: "#10b981" },
  { name: "University", categoryName: "University", color: "#06b6d4" },
  { name: "LCB Work", categoryName: "LCB Work", color: "#8b5cf6" },
  { name: "Sleep", categoryName: "Sleep", color: "#6366f1" },
  { name: "Exercise", categoryName: "Exercise", color: "#f43f5e" },
];

export function CurrentActivityCard({
  activeActivity,
  categories,
  onActivityChanged,
}: CurrentActivityCardProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activityName, setActivityName] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Natural Language input state
  const [naturalInput, setNaturalInput] = useState("");
  const [nlpProposal, setNlpProposal] = useState<{
    name: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
  } | null>(null);

  // Live elapsed counter calculated via timestamps (independent of JS timing drift)
  useEffect(() => {
    if (!activeActivity) {
      setElapsedSeconds(0);
      return;
    }

    const startMs = new Date(activeActivity.start_time).getTime();
    const updateTime = () => {
      const nowMs = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((nowMs - startMs) / 1000)));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [activeActivity]);

  // Set default category when available
  useEffect(() => {
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  const handleStartOrSwitch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activityName.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (activeActivity) {
        haptics.playClick("switch");
        await dataService.switchActivity(
          activityName.trim(),
          selectedCategoryId || null,
          notes.trim() || null
        );
      } else {
        haptics.playClick("start");
        await dataService.startActivity(
          activityName.trim(),
          selectedCategoryId || null,
          notes.trim() || null
        );
      }

      setActivityName("");
      setNotes("");
      onActivityChanged();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStop = async () => {
    setIsSubmitting(true);
    haptics.playClick("stop");
    try {
      await dataService.stopActiveActivity();
      onActivityChanged();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
    setIsSubmitting(false);
  };

  const handlePresetClick = async (preset: { name: string; categoryName: string }) => {
    const matchingCat = categories.find(
      (c) => c.name.toLowerCase() === preset.categoryName.toLowerCase()
    );
    const catId = matchingCat ? matchingCat.id : selectedCategoryId;

    if (activeActivity && activeActivity.name === preset.name) {
      handleStop();
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (activeActivity) {
        haptics.playClick("switch");
        await dataService.switchActivity(preset.name, catId || null);
      } else {
        haptics.playClick("start");
        await dataService.startActivity(preset.name, catId || null);
      }
      onActivityChanged();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNaturalParse = () => {
    if (!naturalInput.trim()) return;
    const proposal = parseNaturalLanguageActivity(naturalInput);
    if (proposal) {
      setNlpProposal(proposal);
    } else {
      setErrorMsg("Could not parse time from text. Try: 'Studied algorithms from 9 AM to 11 AM'");
    }
  };

  const confirmNlpProposal = async () => {
    if (!nlpProposal) return;
    setIsSubmitting(true);
    try {
      await dataService.createManualActivity({
        name: nlpProposal.name,
        categoryId: selectedCategoryId || null,
        startTime: nlpProposal.startTime,
        endTime: nlpProposal.endTime,
      });

      setNlpProposal(null);
      setNaturalInput("");
      onActivityChanged();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-sm space-y-6">
      {/* Active State Banner */}
      {activeActivity ? (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 dark:bg-emerald-950/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-emerald-500/40 text-emerald-400 font-semibold"
              style={{
                backgroundColor: activeActivity.category?.color
                  ? `${activeActivity.category.color}20`
                  : undefined,
              }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-mono tracking-wider text-emerald-400 font-semibold">
                  ACTIVE SESSION
                </span>
                {activeActivity.category && (
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                    style={{
                      backgroundColor: `${activeActivity.category.color}25`,
                      color: activeActivity.category.color,
                    }}
                  >
                    {activeActivity.category.name}
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--foreground)] mt-0.5">
                {activeActivity.name}
              </h3>
              <div className="text-xs text-[var(--muted)] flex items-center gap-2 mt-0.5">
                <Clock className="w-3 h-3" />
                <span>
                  Started at{" "}
                  {new Date(activeActivity.start_time).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                {activeActivity.description && (
                  <span className="truncate max-w-xs text-zinc-400">
                    • {activeActivity.description}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 self-end md:self-auto">
            {/* Live Ticking Counter */}
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-400 tabular-nums">
              {formatDuration(elapsedSeconds, { includeSeconds: true })}
            </div>

            {/* Stop Activity Button */}
            <button
              onClick={handleStop}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-xs shadow-sm transition-all disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-white/5 flex items-center justify-center text-zinc-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--foreground)]">No Active Activity</h4>
              <p className="text-xs text-[var(--muted)]">
                Start a session below or click a quick-start preset.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[var(--muted)] px-2.5 py-1 rounded bg-zinc-800/40">
            IDLE
          </span>
        </div>
      )}

      {/* Error alert */}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="underline hover:text-red-300">
            Dismiss
          </button>
        </div>
      )}

      {/* Quick Presets Bar */}
      <div>
        <div className="text-xs font-medium text-[var(--muted)] mb-2 flex items-center justify-between">
          <span>Frequently Tracked Presets</span>
          <span className="text-[11px] font-mono text-zinc-500">One-click start / switch</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEFAULT_PRESETS.map((preset) => {
            const isCurrentlyActive = activeActivity?.name === preset.name;
            return (
              <button
                key={preset.name}
                onClick={() => handlePresetClick(preset)}
                disabled={isSubmitting}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  isCurrentlyActive
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-400 font-semibold shadow-sm"
                    : "border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--foreground)] hover:border-zinc-500/40"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: preset.color }}
                />
                <span>{preset.name}</span>
                {isCurrentlyActive ? (
                  <Square className="w-2.5 h-2.5 fill-current ml-1 text-emerald-400" />
                ) : (
                  <Play className="w-2.5 h-2.5 fill-current ml-1 text-[var(--muted)] opacity-60" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Input / Switch Form */}
      <form onSubmit={handleStartOrSwitch} className="space-y-3 pt-2 border-t border-[var(--line)]">
        <div className="text-xs font-medium text-[var(--muted)]">
          {activeActivity ? "Switch to New Activity" : "Start New Activity"}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          {/* Name */}
          <div className="sm:col-span-6">
            <input
              type="text"
              placeholder="What are you working on right now?"
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Category Dropdown */}
          <div className="sm:col-span-3">
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 transition-colors"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Action Button */}
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isSubmitting || !activityName.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {activeActivity ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Switch Session</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Tracking</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <input
            type="text"
            placeholder="Add optional notes or task details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-1.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-zinc-500 transition-colors"
          />
        </div>
      </form>

      {/* Advanced Feature: Natural Language Entry Bar */}
      <div className="pt-2 border-t border-[var(--line)]">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1.5">
          <span className="flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            Natural Language Quick Entry
          </span>
          <span className="text-[11px] font-mono text-zinc-500">
            e.g. “Studied algorithms from 9 AM to 11 AM”
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type activity with times to create historical record..."
            value={naturalInput}
            onChange={(e) => setNaturalInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleNaturalParse();
              }
            }}
            className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleNaturalParse}
            className="px-3 py-1.5 text-xs font-medium rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-400 border border-sky-500/30 transition-colors flex items-center gap-1"
          >
            <span>Parse</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Proposal Confirmation Dialog */}
        {nlpProposal && (
          <div className="mt-2.5 p-3 rounded-xl border border-sky-500/40 bg-sky-950/20 flex items-center justify-between">
            <div className="text-xs">
              <span className="font-semibold text-sky-300">Proposed Entry:</span>{" "}
              <span className="text-[var(--foreground)] font-medium">{nlpProposal.name}</span> (
              {nlpProposal.durationMinutes} mins)
              <div className="text-[11px] text-[var(--muted)] font-mono">
                {new Date(nlpProposal.startTime).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                →{" "}
                {new Date(nlpProposal.endTime).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setNlpProposal(null)}
                className="px-2.5 py-1 text-[11px] rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={confirmNlpProposal}
                disabled={isSubmitting}
                className="px-3 py-1 text-[11px] font-semibold rounded bg-sky-600 text-white hover:bg-sky-500"
              >
                Confirm & Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
