"use client";

import React, { useState } from "react";
import { TimelineBlock } from "@/lib/types";
import { Clock, Plus, AlertCircle, CheckCircle2 } from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface DailyTimelineProps {
  timeline: TimelineBlock[];
  onFillGap?: (startTime: string, endTime: string) => void;
  onSelectActivity?: (activityId: string) => void;
}

export function DailyTimeline({
  timeline,
  onFillGap,
  onSelectActivity,
}: DailyTimelineProps) {
  const [hoveredBlock, setHoveredBlock] = useState<TimelineBlock | null>(null);

  // 24-hour markers every 3 hours
  const markers = [
    { hour: 0, label: "00:00" },
    { hour: 3, label: "03:00" },
    { hour: 6, label: "06:00" },
    { hour: 9, label: "09:00" },
    { hour: 12, label: "12:00" },
    { hour: 15, label: "15:00" },
    { hour: 18, label: "18:00" },
    { hour: 21, label: "21:00" },
    { hour: 24, label: "24:00" },
  ];

  // Identify untracked gaps between blocks
  const sortedBlocks = [...timeline].sort((a, b) => a.start_minute_of_day - b.start_minute_of_day);
  const gaps: { startMin: number; endMin: number; durationMin: number }[] = [];
  let currentMin = 0;

  for (const block of sortedBlocks) {
    if (block.start_minute_of_day > currentMin + 5) {
      gaps.push({
        startMin: currentMin,
        endMin: block.start_minute_of_day,
        durationMin: block.start_minute_of_day - currentMin,
      });
    }
    if (block.end_minute_of_day > currentMin) {
      currentMin = block.end_minute_of_day;
    }
  }

  // Current time marker indicator
  const now = new Date();
  const currentMinutesToday = now.getHours() * 60 + now.getMinutes();
  const currentPercentage = Math.min(100, Math.max(0, (currentMinutesToday / 1440) * 100));

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-500" />
            24-Hour Day Timeline
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Continuous activity mapping across 24 hours (00:00 to 24:00)
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Tracked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-amber-500/40 border border-amber-500/50" /> Untracked Gap
          </span>
        </div>
      </div>

      {/* Main 24-Hour Visual Bar */}
      <div className="relative pt-6 pb-2">
        {/* Hour tick marks */}
        <div className="absolute top-0 inset-x-0 flex justify-between text-[10px] font-mono text-[var(--muted)] px-0.5">
          {markers.map((m) => (
            <span key={m.label} style={{ transform: "translateX(-50%)" }} className="first:transform-none last:transform-none">
              {m.label}
            </span>
          ))}
        </div>

        {/* Timeline Bar Track */}
        <div className="relative h-10 w-full rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] overflow-hidden shadow-inner">
          {/* Subtle hour grid lines */}
          {markers.map((m) => {
            const pct = (m.hour / 24) * 100;
            return (
              <div
                key={`line-${m.hour}`}
                className="absolute top-0 bottom-0 border-r border-white/5 pointer-events-none"
                style={{ left: `${pct}%` }}
              />
            );
          })}

          {/* Current Time Indicator needle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none"
            style={{ left: `${currentPercentage}%` }}
            title={`Current Time: ${now.toLocaleTimeString()}`}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 -ml-[2px] -mt-0.5" />
          </div>

          {/* Activity blocks */}
          {sortedBlocks.map((block) => {
            const leftPct = (block.start_minute_of_day / 1440) * 100;
            const widthPct = Math.max(0.6, (block.duration_minutes / 1440) * 100);

            return (
              <div
                key={block.id}
                onClick={() => onSelectActivity && onSelectActivity(block.id)}
                onMouseEnter={() => setHoveredBlock(block)}
                onMouseLeave={() => setHoveredBlock(null)}
                className={`absolute top-1 bottom-1 rounded-md transition-transform cursor-pointer overflow-hidden z-20 flex items-center px-1.5 select-none ${
                  block.is_active ? "ring-2 ring-emerald-400 ring-offset-1 ring-offset-zinc-950 animate-pulse-subtle" : ""
                }`}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  backgroundColor: block.color || "#10b981",
                }}
              >
                {widthPct > 4 && (
                  <span className="text-[10px] font-semibold text-white truncate drop-shadow-sm">
                    {block.name}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Hover inspection card */}
        {hoveredBlock && (
          <div className="mt-2 p-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] flex items-center justify-between text-xs animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: hoveredBlock.color }} />
              <span className="font-semibold text-[var(--foreground)]">{hoveredBlock.name}</span>
              <span className="text-[var(--muted)]">({hoveredBlock.category_name})</span>
            </div>
            <div className="font-mono text-emerald-400 font-semibold tabular-nums">
              {formatDuration(hoveredBlock.duration_minutes * 60, { compact: true })} (
              {hoveredBlock.percentage_of_day}% of 24h)
            </div>
          </div>
        )}
      </div>

      {/* Untracked Gaps Notice */}
      {gaps.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
          <div className="text-xs text-[var(--muted)] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
            <span>Untracked Time Detected:</span>
          </div>
          {gaps.slice(0, 3).map((gap, i) => {
            const startH = Math.floor(gap.startMin / 60);
            const startM = gap.startMin % 60;
            const endH = Math.floor(gap.endMin / 60);
            const endM = gap.endMin % 60;
            const timeSpan = `${startH.toString().padStart(2, "0")}:${startM
              .toString()
              .padStart(2, "0")} – ${endH.toString().padStart(2, "0")}:${endM.toString().padStart(2, "0")}`;

            return (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-amber-500/10 border border-amber-500/20 text-amber-300"
              >
                <span>{timeSpan}</span>
                <span className="text-amber-400/70">({gap.durationMin}m)</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
