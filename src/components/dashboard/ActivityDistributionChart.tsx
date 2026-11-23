"use client";

import React, { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatDuration } from "@/lib/utils";
import { PieChart as ChartIcon, ExternalLink } from "lucide-react";

interface CategoryDistributionItem {
  category_id: string;
  name: string;
  color: string;
  total_seconds: number;
  percentage: number;
  count: number;
}

interface ActivityDistributionProps {
  distribution: CategoryDistributionItem[];
  totalTrackedSeconds: number;
  onSelectCategory?: (categoryId: string) => void;
}

export function ActivityDistributionChart({
  distribution,
  totalTrackedSeconds,
  onSelectCategory,
}: ActivityDistributionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const data = distribution.filter((d) => d.total_seconds > 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload as CategoryDistributionItem;
      return (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 shadow-xl text-xs">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="font-semibold text-[var(--foreground)]">{item.name}</span>
          </div>
          <div className="font-mono text-emerald-400 font-semibold tabular-nums">
            {formatDuration(item.total_seconds, { compact: true })} ({item.percentage}%)
          </div>
          <div className="text-[11px] text-[var(--muted)] mt-0.5">{item.count} sessions recorded</div>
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
            <ChartIcon className="w-4 h-4 text-emerald-500" />
            Activity Distribution
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">Time allocation across categories</p>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono font-bold text-[var(--foreground)] tabular-nums">
            {formatDuration(totalTrackedSeconds, { compact: true })}
          </div>
          <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">Total Tracked</div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-56 flex flex-col items-center justify-center text-center p-6 border border-dashed border-[var(--line)] rounded-xl">
          <p className="text-xs text-[var(--muted)]">No recorded category time yet today.</p>
          <p className="text-[11px] text-zinc-500 mt-1">Start tracking to populate the donut chart.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Donut Chart */}
          <div className="md:col-span-6 h-56 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CustomTooltip />} />
                <Pie
                  data={data}
                  dataKey="total_seconds"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="none"
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={(entry) => onSelectCategory && onSelectCategory(entry.category_id)}
                  cursor="pointer"
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.category_id}`}
                      fill={entry.color}
                      opacity={activeIndex === null || activeIndex === index ? 1 : 0.4}
                      className="transition-opacity duration-200"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Center Summary */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] uppercase font-mono tracking-wider text-[var(--muted)]">
                Categories
              </span>
              <span className="text-lg font-bold font-mono text-[var(--foreground)] tabular-nums">
                {data.length}
              </span>
            </div>
          </div>

          {/* Interactive Legend */}
          <div className="md:col-span-6 space-y-2 max-h-56 overflow-y-auto pr-1">
            {data.map((item, index) => (
              <div
                key={item.category_id}
                onClick={() => onSelectCategory && onSelectCategory(item.category_id)}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between text-xs ${
                  activeIndex === index
                    ? "border-emerald-500/50 bg-zinc-200 dark:bg-zinc-800"
                    : "border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-900/60"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-[var(--foreground)] truncate">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-right shrink-0">
                  <span className="text-[var(--foreground)] tabular-nums">
                    {formatDuration(item.total_seconds, { compact: true })}
                  </span>
                  <span className="text-[var(--muted)] text-[11px] tabular-nums w-10">
                    {item.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
