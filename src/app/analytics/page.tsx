"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { formatDuration } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  BarChart3,
  Calendar,
  Clock,
  Flame,
  Award,
  Zap,
  Tag,
  TrendingUp,
  SlidersHorizontal,
} from "lucide-react";
import { dataService } from "@/lib/dataService";

type RangeFilter = "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "all";

export default function AnalyticsPage() {
  const [range, setRange] = useState<RangeFilter>("7d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await dataService.getAnalytics(
        range,
        customStart ? `${customStart}T00:00:00Z` : undefined,
        customEnd ? `${customEnd}T23:59:59Z` : undefined
      );
      setAnalytics(data);
    } catch {}
    setIsLoading(false);
  }, [range, customStart, customEnd]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            RETROSPECTIVE INTELLIGENCE
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Historical Analytics
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Examine deep patterns, allocation distributions, and longevity metrics across custom time horizons.
          </p>
        </div>

        {/* Range Filters Bar */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-3 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "month", label: "This Month" },
              { id: "year", label: "This Year" },
              { id: "all", label: "All Time" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setRange(f.id as RangeFilter)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  range === f.id
                    ? "bg-zinc-200 dark:bg-zinc-800 text-[var(--foreground)] font-semibold border border-zinc-300 dark:border-white/10"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--muted)]">Custom:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] font-mono"
            />
            <span className="text-[var(--muted)]">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] font-mono"
            />
          </div>
        </div>

        {isLoading || !analytics ? (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-zinc-800/40 border border-[var(--line)]" />
              ))}
            </div>
            <div className="h-72 rounded-2xl bg-zinc-800/40 border border-[var(--line)]" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Cardinal KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {/* Total Tracked in Range */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Tracked in Period</span>
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-[var(--foreground)] tabular-nums">
                  {analytics.total_tracked_hours}h
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-1 font-mono">
                  {formatDuration(analytics.total_tracked_seconds, { compact: true })}
                </div>
              </div>

              {/* Daily Average */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Average / Day</span>
                  <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-sky-400 tabular-nums">
                  {analytics.avg_tracked_hours_per_day}h
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-1">
                  Across {analytics.days_in_range} days in scope
                </div>
              </div>

              {/* Longest Session */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Longest Session</span>
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                  {analytics.longest_session.hours}h
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-1 truncate">
                  {analytics.longest_session.name || "None"}
                </div>
              </div>

              {/* Most Active Weekday */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1">
                  <span>Peak Weekday</span>
                  <Award className="w-3.5 h-3.5 text-violet-400" />
                </div>
                <div className="text-2xl font-bold text-violet-400 truncate">
                  {analytics.most_active_weekday}
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-1">Highest historical volume</div>
              </div>
            </div>

            {/* Second Telemetry Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4">
                <div className="text-xs text-[var(--muted)] mb-1">Active Days Recorded</div>
                <div className="text-xl font-bold font-mono text-[var(--foreground)]">
                  {analytics.active_days_count}{" "}
                  <span className="text-xs font-normal text-[var(--muted)]">
                    / {analytics.days_in_range} days
                  </span>
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-0.5">
                  Consistency:{" "}
                  {Math.round((analytics.active_days_count / analytics.days_in_range) * 100)}%
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4">
                <div className="text-xs text-[var(--muted)] mb-1">Average Session Length</div>
                <div className="text-xl font-bold font-mono text-[var(--foreground)]">
                  {analytics.avg_session_duration_minutes}m
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-0.5">Per recorded block</div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4">
                <div className="text-xs text-[var(--muted)] mb-1">Dominant Category</div>
                <div className="text-xl font-bold text-emerald-400 truncate">
                  {analytics.most_tracked_category}
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-0.5">Highest allocation</div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4">
                <div className="text-xs text-[var(--muted)] mb-1">Best Single Day</div>
                <div className="text-xl font-bold font-mono text-[var(--foreground)]">
                  {analytics.best_day.hours}h
                </div>
                <div className="text-[11px] text-[var(--muted)] mt-0.5 font-mono">
                  {analytics.best_day.date || "N/A"}
                </div>
              </div>
            </div>

            {/* Visual Charts: Weekday Distribution & Category Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Weekday Allocation */}
              <div className="lg:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-[var(--foreground)] mb-1">
                  Weekday Time Distribution
                </h3>
                <p className="text-xs text-[var(--muted)] mb-4">
                  Hours logged per day of the week in selected period
                </p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.weekday_distribution}>
                      <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} unit="h" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#161922",
                          borderColor: "rgba(255,255,255,0.1)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="hours" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Category Proportions */}
              <div className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-[var(--foreground)] mb-1">
                  Category Allocation
                </h3>
                <p className="text-xs text-[var(--muted)] mb-4">Percentage breakdown by category</p>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {analytics.category_distribution.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">No category time in period.</p>
                  ) : (
                    analytics.category_distribution.map((cat: any) => (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-[var(--foreground)]">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            {cat.name}
                          </span>
                          <span className="font-mono text-[var(--muted)]">
                            {cat.hours}h ({cat.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${cat.percentage}%`,
                              backgroundColor: cat.color,
                            }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Top Frequent Activities Table */}
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-[var(--foreground)] mb-1">
                Most Frequent Activities
              </h3>
              <p className="text-xs text-[var(--muted)] mb-4">
                Ranked by total recorded volume in this period
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                      <th className="py-2.5 font-medium">Activity</th>
                      <th className="py-2.5 font-medium">Sessions Count</th>
                      <th className="py-2.5 font-medium text-right">Total Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {analytics.top_activities.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-[var(--muted)]">
                          No activities logged in this period.
                        </td>
                      </tr>
                    ) : (
                      analytics.top_activities.map((item: any, i: number) => (
                        <tr key={item.name} className="hover:bg-zinc-800/30">
                          <td className="py-2.5 font-medium text-[var(--foreground)] flex items-center gap-2">
                            <span className="w-5 text-center font-mono text-[var(--muted)]">
                              #{i + 1}
                            </span>
                            {item.name}
                          </td>
                          <td className="py-2.5 text-[var(--muted)] font-mono">{item.count}</td>
                          <td className="py-2.5 font-mono text-emerald-400 font-bold text-right tabular-nums">
                            {item.total_hours}h
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
