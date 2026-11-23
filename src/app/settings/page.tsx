"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Profile, ProjectSettings } from "@/lib/types";
import { dataService } from "@/lib/dataService";
import {
  Settings,
  Globe,
  Sun,
  Moon,
  Clock,
  Download,
  Database,
  Lock,
  Save,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  Copy,
} from "lucide-react";
import { haptics } from "@/lib/haptics";

const TIMEZONES = [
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

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<ProjectSettings | null>(null);
  const [isSupabase, setIsSupabase] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Dhaka");
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");
  const [weekStart, setWeekStart] = useState<"monday" | "sunday">("monday");
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">("24h");
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const d = await dataService.getProfile();
      setProfile(d.profile);
      setSettings(d.settings);
      setIsSupabase(d.isSupabaseConfigured);
      setDisplayName(d.profile.display_name || "");
      setTimezone(d.profile.timezone || "Asia/Dhaka");
      setTheme(d.profile.theme || "dark");
      setWeekStart(d.settings?.week_start || "monday");
      setTimeFormat(d.settings?.time_format || "24h");
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    haptics.playClick("start");

    try {
      await dataService.updateProfile({
        display_name: displayName.trim(),
        timezone,
        theme,
        week_start: weekStart,
        time_format: timeFormat,
      });

      setSavedSuccess(true);
      localStorage.setItem("lifeline-theme", theme);
      document.documentElement.classList.toggle("dark", theme === "dark");
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch {}
    setIsSaving(false);
  };

  const handleExport = (format: "json" | "csv") => {
    haptics.playClick("subtle");
    dataService.exportData(format);
  };

  const copyMigrationInstructions = () => {
    const text = `See supabase/migrations/20261123_init_lifeline.sql in repository root to run complete production migrations on Supabase.`;
    navigator.clipboard.writeText(text);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            PREFERENCES & ARCHITECTURE
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Platform Settings
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Configure profile preferences, time display standards, and manage your permanent life archive.
          </p>
        </div>

        {/* Profile & Display Settings */}
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-5">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-500" />
              General Preferences
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <span>Configured Timezone</span>
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 font-mono"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz} {tz === "Asia/Dhaka" ? "(Default • GMT+6)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                >
                  <option value="dark">Dark Obsidian (Recommended)</option>
                  <option value="light">Light Clean</option>
                  <option value="system">System Preference</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Week Start Day</label>
                <select
                  value={weekStart}
                  onChange={(e) => setWeekStart(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                >
                  <option value="monday">Monday (Standard)</option>
                  <option value="sunday">Sunday</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Time Clock Format</label>
                <select
                  value={timeFormat}
                  onChange={(e) => setTimeFormat(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                >
                  <option value="24h">24-Hour (14:30)</option>
                  <option value="12h">12-Hour (2:30 PM)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
              {savedSuccess ? (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Preferences updated
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? "Saving..." : "Save Preferences"}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Read-Only Project Initialization Timestamp (Rule #4 & #12) */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              Project Initialization Timestamp
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-950/40 border border-emerald-500/30 text-emerald-400">
              <Lock className="w-3 h-3" /> READ ONLY INVARIANT
            </span>
          </div>

          <p className="text-xs text-[var(--muted)]">
            This timestamp was permanently established during your first visit and anchors your live
            chronometer. By design, it can never be casually reset.
          </p>

          <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] font-mono text-xs text-[var(--foreground)] flex items-center justify-between">
            <span>{settings?.initialized_at || "2026-11-23T05:00:00.000Z"}</span>
            <span className="text-[11px] text-[var(--muted)]">UTC Standard</span>
          </div>
        </div>

        {/* Data Ownership & Export (Rule #11) */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <Download className="w-4 h-4 text-emerald-500" />
            Data Ownership & Export
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Export your entire life history, activities, categories, and journals. You always own 100% of your data.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleExport("csv")}
              className="flex items-center justify-center gap-2 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] hover:bg-zinc-800 text-xs font-semibold text-[var(--foreground)] transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export as Spreadsheet (CSV)</span>
            </button>

            <button
              onClick={() => handleExport("json")}
              className="flex items-center justify-center gap-2 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] hover:bg-zinc-800 text-xs font-semibold text-[var(--foreground)] transition-colors shadow-sm"
            >
              <FileJson className="w-4 h-4 text-sky-400" />
              <span>Full Archive Backup (JSON)</span>
            </button>
          </div>
        </div>

        {/* Database Architecture Status */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              Database Engine Status
            </h3>
            <span
              className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full font-semibold border ${
                isSupabase
                  ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-400"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300"
              }`}
            >
              {isSupabase ? "Supabase PostgreSQL Connected" : "Server-Side Persistent SQLite Active"}
            </span>
          </div>

          <p className="text-xs text-[var(--muted)]">
            {isSupabase
              ? "Your application is currently connected to Supabase PostgreSQL with full Row Level Security (RLS) enforcement."
              : "LIFELINE is running on its native server-side persistent engine (lifeline.db), guaranteeing data durability across restarts and page refreshes. Ready to connect to Supabase PostgreSQL at any time."}
          </p>

          <div className="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--foreground)]">
              <span>Supabase Production Migration SQL</span>
              <button
                onClick={copyMigrationInstructions}
                className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedSql ? "Path Copied!" : "Copy Migration Path"}</span>
              </button>
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              SQL migrations with partial unique indexes, RLS policies, and table constraints are
              available at <code className="text-emerald-400 font-mono">supabase/migrations/20261123_init_lifeline.sql</code>.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
