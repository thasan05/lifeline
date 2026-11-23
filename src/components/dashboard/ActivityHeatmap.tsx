"use client";

import React, { useState } from "react";
import { HeatmapItem } from "@/lib/types";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface ActivityHeatmapProps {
  heatmapData: HeatmapItem[];
  onSelectDate?: (dateStr: string) => void;
}

export function ActivityHeatmap({ heatmapData, onSelectDate }: ActivityHeatmapProps) {
  const [viewMode, setViewMode] = useState<"year" | "month">("year");
  const [hoveredDay, setHoveredDay] = useState<HeatmapItem | null>(null);

  // Filter if month view is selected
  const displayedData = viewMode === "month" ? heatmapData.slice(-30) : heatmapData.slice(-364);

  // Colors for intensities 0 through 4
  const getIntensityClass = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 1:
        return "bg-emerald-950/60 border-emerald-800/40 hover:border-emerald-500 text-white";
      case 2:
        return "bg-emerald-800/80 border-emerald-600/60 hover:border-emerald-400 text-white";
      case 3:
        return "bg-emerald-600 border-emerald-500 hover:border-emerald-300 text-white";
      case 4:
        return "bg-emerald-400 border-emerald-300 hover:border-white shadow-sm shadow-emerald-500/20 text-black";
      default:
        return "bg-zinc-200 dark:bg-zinc-900/80 border-zinc-300 dark:border-white/5 hover:border-zinc-500/40";
    }
  };

  // Group into columns of 7 days (weeks)
  const weeks: HeatmapItem[][] = [];
  let currentWeek: HeatmapItem[] = [];

  displayedData.forEach((day, index) => {
    currentWeek.push(day);
    if (currentWeek.length === 7 || index === displayedData.length - 1) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  const totalTrackedDays = displayedData.filter((d) => d.tracked_seconds > 0).length;

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" />
            Activity History Heatmap
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Daily tracked consistency ({totalTrackedDays} active days recorded)
          </p>
        </div>

        {/* View toggle & legend */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-0.5 text-xs">
            <button
              onClick={() => setViewMode("year")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                viewMode === "year"
                  ? "bg-zinc-200 dark:bg-zinc-800 text-[var(--foreground)] font-semibold"
                  : "text-[var(--muted)]"
              }`}
            >
              Year
            </button>
            <button
              onClick={() => setViewMode("month")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                viewMode === "month"
                  ? "bg-zinc-200 dark:bg-zinc-800 text-[var(--foreground)] font-semibold"
                  : "text-[var(--muted)]"
              }`}
            >
              30 Days
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded-sm bg-zinc-800 border border-white/5" />
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-950/80 border border-emerald-800/40" />
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-800 border border-emerald-600/60" />
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 border border-emerald-500" />
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 border border-emerald-300" />
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Heatmap Grid Container */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-1.5 min-w-max">
          {weeks.map((week, wIndex) => (
            <div key={wIndex} className="flex flex-col gap-1.5">
              {week.map((day) => (
                <div
                  key={day.date}
                  onClick={() => onSelectDate && onSelectDate(day.date)}
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-sm border cursor-pointer transition-all duration-150 ${getIntensityClass(
                    day.intensity
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Hover Information Banner */}
      <div className="h-6 flex items-center justify-between text-xs text-[var(--muted)] pt-1 border-t border-[var(--line)]">
        {hoveredDay ? (
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--foreground)]">{hoveredDay.date}:</span>
            <span className="font-mono text-emerald-400 font-medium tabular-nums">
              {hoveredDay.tracked_seconds > 0
                ? `${formatDuration(hoveredDay.tracked_seconds, { compact: true })} (${hoveredDay.count} sessions)`
                : "No activities recorded"}
            </span>
          </div>
        ) : (
          <span>Hover over any square to view recorded time, or click to inspect history.</span>
        )}
      </div>
    </div>
  );
}
