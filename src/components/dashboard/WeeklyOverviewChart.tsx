"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { BarChart3, TrendingUp, Calendar } from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface WeeklyOverviewProps {
  weeklyData: {
    day_name: string;
    date: string;
    tracked_seconds: number;
    tracked_hours: number;
    is_today: boolean;
  }[];
}

export function WeeklyOverviewChart({ weeklyData }: WeeklyOverviewProps) {
  const totalWeeklySeconds = weeklyData.reduce((acc, curr) => acc + curr.tracked_seconds, 0);
  const avgDailyHours = Math.round((totalWeeklySeconds / 7 / 3600) * 10) / 10;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 shadow-xl text-xs">
          <div className="font-semibold text-[var(--foreground)] mb-1">
            {data.day_name} ({data.date}) {data.is_today ? "• Today" : ""}
          </div>
          <div className="font-mono text-emerald-400 font-bold tabular-nums">
            {formatDuration(data.tracked_seconds, { compact: true })} ({data.tracked_hours} hrs)
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-500" />
            Weekly Tracked Hours
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">Monday through Sunday cadence</p>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono font-bold text-[var(--foreground)] tabular-nums">
            {formatDuration(totalWeeklySeconds, { compact: true })}
          </div>
          <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">
            Avg {avgDailyHours}h / day
          </div>
        </div>
      </div>

      <div className="h-56 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <XAxis
              dataKey="day_name"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="h"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255, 255, 255, 0.04)" }} />
            <Bar
              dataKey="tracked_hours"
              radius={[6, 6, 0, 0]}
              fill="#10b981"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[var(--line)] text-xs text-[var(--muted)]">
        <span>Week starts Monday</span>
        <span className="font-mono text-emerald-400 font-medium">
          {weeklyData.filter((d) => d.tracked_seconds > 0).length} of 7 days logged
        </span>
      </div>
    </div>
  );
}
