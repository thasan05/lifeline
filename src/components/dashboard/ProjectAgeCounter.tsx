"use client";

import React, { useEffect, useState } from "react";
import { Clock, Shield, Sparkles } from "lucide-react";
import { calculateProjectAge } from "@/lib/utils";

interface ProjectAgeCounterProps {
  initializedAt: string;
}

export function ProjectAgeCounter({ initializedAt }: ProjectAgeCounterProps) {
  const [age, setAge] = useState(() => calculateProjectAge(initializedAt));

  useEffect(() => {
    // Continuous live tick every second using real timestamp math
    const interval = setInterval(() => {
      setAge(calculateProjectAge(initializedAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [initializedAt]);

  const pad = (n: number, width = 2) => n.toString().padStart(width, "0");

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-sm">
      {/* Background ambient accent */}
      <div className="absolute top-0 right-0 w-96 h-48 bg-emerald-500/5 blur-3xl pointer-events-none -mr-20 -mt-20 rounded-full" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-emerald-500 font-semibold mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            LIFELINE AGE • PERMANENT CHRONOMETER
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--foreground)]">
            Total Elapsed Life Archive
          </h2>
          <p className="text-xs text-[var(--muted)] mt-1 max-w-md">
            Continuously tracking since {new Date(initializedAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}. Independent of browser sessions or active timers.
          </p>
        </div>

        {/* Counter Display Units */}
        <div className="flex items-center gap-2 sm:gap-4 font-mono select-none">
          {/* Days */}
          <div className="flex flex-col items-center bg-[var(--surface-elevated)] border border-[var(--line)] rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-sm min-w-[76px] sm:min-w-[96px]">
            <span className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)] tabular-nums">
              {pad(age.days, 3)}
            </span>
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[var(--muted)] mt-1">Days</span>
          </div>

          <span className="text-xl sm:text-3xl font-light text-[var(--muted)] -mt-4">:</span>

          {/* Hours */}
          <div className="flex flex-col items-center bg-[var(--surface-elevated)] border border-[var(--line)] rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-sm min-w-[64px] sm:min-w-[80px]">
            <span className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)] tabular-nums">
              {pad(age.hours)}
            </span>
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[var(--muted)] mt-1">Hours</span>
          </div>

          <span className="text-xl sm:text-3xl font-light text-[var(--muted)] -mt-4">:</span>

          {/* Minutes */}
          <div className="flex flex-col items-center bg-[var(--surface-elevated)] border border-[var(--line)] rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-sm min-w-[64px] sm:min-w-[80px]">
            <span className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)] tabular-nums">
              {pad(age.minutes)}
            </span>
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[var(--muted)] mt-1">Mins</span>
          </div>

          <span className="text-xl sm:text-3xl font-light text-[var(--muted)] -mt-4">:</span>

          {/* Seconds */}
          <div className="flex flex-col items-center bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 sm:px-6 sm:py-4 shadow-sm min-w-[64px] sm:min-w-[80px]">
            <span className="text-2xl sm:text-4xl font-bold tracking-tight text-emerald-400 tabular-nums">
              {pad(age.seconds)}
            </span>
            <span className="text-[10px] sm:text-xs uppercase tracking-wider text-emerald-500/80 mt-1">Secs</span>
          </div>
        </div>
      </div>
    </div>
  );
}
