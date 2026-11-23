"use client";

import React from "react";
import { Clock, Zap, Calendar, TrendingUp, AlertCircle, Play } from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface TimeStatsProps {
  stats: {
    total_tracked_seconds: number;
    today_tracked_seconds: number;
    this_week_tracked_seconds: number;
    this_month_tracked_seconds: number;
    untracked_seconds_today: number;
    active_duration_seconds: number;
  };
  activeActivityName?: string;
}

export function TimeStatsCards({ stats, activeActivityName }: TimeStatsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      {/* 1. Today's Tracked Time (Primary Accent) */}
      <div className="col-span-2 sm:col-span-1 rounded-xl border border-emerald-500/30 bg-emerald-950/15 dark:bg-emerald-950/25 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-emerald-400 font-medium mb-2">
          <span>Today Tracked</span>
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--foreground)] tabular-nums">
          {formatDuration(stats.today_tracked_seconds, { compact: true })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1">Recorded activities today</div>
      </div>

      {/* 2. Current Active Duration */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium mb-2">
          <span>Active Duration</span>
          <span className="relative flex h-2 w-2">
            {stats.active_duration_seconds > 0 ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-zinc-500"></span>
            )}
          </span>
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 tabular-nums truncate">
          {stats.active_duration_seconds > 0
            ? formatDuration(stats.active_duration_seconds, { includeSeconds: true })
            : "00:00:00"}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1 truncate">
          {activeActivityName || "No active timer"}
        </div>
      </div>

      {/* 3. Untracked Time Today */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium mb-2">
          <span>Untracked Today</span>
          <AlertCircle className="w-3.5 h-3.5 text-amber-500/80" />
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400/90 tabular-nums">
          {formatDuration(stats.untracked_seconds_today, { compact: true })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1">Gaps in daily record</div>
      </div>

      {/* 4. This Week Tracked */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium mb-2">
          <span>This Week</span>
          <Calendar className="w-3.5 h-3.5 text-sky-400" />
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--foreground)] tabular-nums">
          {formatDuration(stats.this_week_tracked_seconds, { compact: true })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1">Monday – Sunday</div>
      </div>

      {/* 5. This Month Tracked */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium mb-2">
          <span>This Month</span>
          <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--foreground)] tabular-nums">
          {formatDuration(stats.this_month_tracked_seconds, { compact: true })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1">Calendar month progress</div>
      </div>

      {/* 6. Total Tracked Time Lifetime */}
      <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-medium mb-2">
          <span>Total Life Tracked</span>
          <Clock className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--foreground)] tabular-nums">
          {formatDuration(stats.total_tracked_seconds, { compact: true })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1">Lifetime database record</div>
      </div>
    </div>
  );
}
