"use client";

import React, { useState } from "react";
import { Sparkles, Globe, Sun, Moon, ArrowRight, ShieldCheck } from "lucide-react";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

const COMMON_TIMEZONES = [
  "Asia/Dhaka",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Asia/Kolkata",
  "Australia/Sydney",
];

export function OnboardingModal({ isOpen, onComplete }: OnboardingModalProps) {
  const [displayName, setDisplayName] = useState("Tanvir");
  const [timezone, setTimezone] = useState("Asia/Dhaka");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    haptics.playClick("start");

    try {
      await dataService.updateProfile({
        display_name: displayName.trim() || "Lifeline Explorer",
        timezone,
        theme,
      });

      localStorage.setItem("lifeline-onboarded", "true");
      localStorage.setItem("lifeline-theme", theme);
      document.documentElement.classList.toggle("dark", theme === "dark");
      onComplete();
    } catch {}
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[var(--surface-elevated)] p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Header */}
        <div>
          <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-bold text-xl mb-4 shadow-inner">
            L
          </div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            Welcome to Lifeline
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--foreground)]">
            “Your time. Your life. Visualized.”
          </h2>
          <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">
            Every moment of time has a place in your life. LIFELINE permanently archives how your
            time is distributed and generates actionable visual intelligence.
          </p>
        </div>

        <form onSubmit={handleFinish} className="space-y-4">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)] mb-1">
              Your Name / Explorer Title
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
              placeholder="e.g. Tanvir"
            />
          </div>

          {/* Timezone (Asia/Dhaka default) */}
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)] mb-1 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-400" />
              <span>Primary Timezone</span>
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 font-mono"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz} {tz === "Asia/Dhaka" ? "(Default • GMT+6)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Selection */}
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)] mb-1.5">
              Interface Theme
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                  theme === "dark"
                    ? "border-emerald-500 bg-emerald-950/20 text-emerald-400 font-semibold"
                    : "border-[var(--line)] bg-[var(--surface-card)] text-[var(--muted)]"
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Dark Obsidian (Default)</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                  theme === "light"
                    ? "border-emerald-500 bg-emerald-950/20 text-emerald-400 font-semibold"
                    : "border-[var(--line)] bg-[var(--surface-card)] text-[var(--muted)]"
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Light Clean</span>
              </button>
            </div>
          </div>

          {/* Invariant guarantee badge */}
          <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>
              Your Project Age chronometer initializes permanently today and will never reset on
              refreshes or deployments.
            </span>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-900/20 transition-all"
            >
              <span>{isSubmitting ? "Setting Up..." : "Enter LIFELINE"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
