"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Activity, Category } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";
import {
  Play,
  Square,
  RefreshCw,
  Clock,
  Sparkles,
  Tag,
  FileText,
  ListOrdered,
} from "lucide-react";

export default function TrackerPage() {
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [act, c, l] = await Promise.all([
        dataService.getActiveActivity(),
        dataService.listCategories(),
        dataService.listActivities({ limit: 10 }),
      ]);
      setActiveActivity(act);
      setCategories(c);
      if (c.length > 0 && !categoryId) {
        setCategoryId(c[0].id);
      }
      setRecentActivities(l.activities);
    } catch {}
  };

  // Timestamp-based elapsed calculation
  useEffect(() => {
    if (!activeActivity) {
      setElapsed(0);
      return;
    }
    const startMs = new Date(activeActivity.start_time).getTime();
    const tick = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [activeActivity]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      if (activeActivity) {
        haptics.playClick("switch");
        await dataService.switchActivity(name.trim(), categoryId || null, notes.trim() || null);
      } else {
        haptics.playClick("start");
        await dataService.startActivity(name.trim(), categoryId || null, notes.trim() || null);
      }
      setName("");
      setNotes("");
      loadData();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
    setIsSubmitting(false);
  };

  const handleStop = async () => {
    setIsSubmitting(true);
    haptics.playClick("stop");
    try {
      await dataService.stopActiveActivity();
      loadData();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
    setIsSubmitting(false);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            FOCUSED SESSION COCKPIT
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Live Activity Tracker
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Zero-latency time tracking with atomic activity switching and timestamp persistence.
          </p>
        </div>

        {/* Master Stopwatch View */}
        <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface-card)] p-8 sm:p-12 shadow-sm text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

          {activeActivity ? (
            <div className="space-y-6 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>CURRENTLY TRACKING</span>
              </div>

              <div>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--foreground)] tracking-tight">
                  {activeActivity.name}
                </h2>
                {activeActivity.category && (
                  <span
                    className="inline-block mt-2 px-2.5 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${activeActivity.category.color}20`,
                      color: activeActivity.category.color,
                    }}
                  >
                    {activeActivity.category.name}
                  </span>
                )}
              </div>

              {/* Huge Monospace Timer */}
              <div className="text-5xl sm:text-7xl font-mono font-black text-emerald-400 tabular-nums py-2 drop-shadow-sm">
                {formatDuration(elapsed, { includeSeconds: true })}
              </div>

              <div className="flex items-center justify-center gap-4 pt-2">
                <button
                  onClick={handleStop}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop Activity</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-8 relative z-10">
              <div className="w-16 h-16 rounded-3xl bg-zinc-800/80 border border-white/5 mx-auto flex items-center justify-center text-zinc-500">
                <Clock className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-[var(--foreground)]">No Activity Running</h2>
              <div className="text-4xl sm:text-6xl font-mono font-black text-zinc-500 tabular-nums">
                00:00:00
              </div>
              <p className="text-xs text-[var(--muted)] max-w-sm mx-auto">
                Ready to track. Enter what you are doing below and start your session.
              </p>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">
            {activeActivity ? "Switch to Another Activity" : "Begin New Activity"}
          </h3>
          <form onSubmit={handleStart} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <input
                  type="text"
                  placeholder="Activity title (e.g. Code Review, System Architecture)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !name.trim()}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm disabled:opacity-40"
                >
                  {activeActivity ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Switch</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Start</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <input
              type="text"
              placeholder="Optional notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-zinc-500"
            />
          </form>
        </div>

        {/* Recent Session Log */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-emerald-500" />
              Recent Sessions
            </h3>
            <span className="text-xs text-[var(--muted)]">Last 10 records</span>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {recentActivities.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--muted)]">No recorded sessions yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: act.category?.color || "#94a3b8" }}
                    />
                    <div>
                      <div className="font-semibold text-[var(--foreground)]">{act.name}</div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {new Date(act.start_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        • {act.category?.name || "General"}
                      </div>
                    </div>
                  </div>

                  <div className="font-mono text-[var(--foreground)] font-semibold tabular-nums">
                    {formatDuration(act.duration_seconds || 0, { compact: true })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
