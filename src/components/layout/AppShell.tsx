"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Clock,
  Calendar,
  BarChart3,
  BookOpen,
  Tag,
  Settings,
  Sun,
  Moon,
  CircleDot,
  Radio,
  Database,
  ArrowRight,
  Menu,
  X,
  Play,
  Square,
} from "lucide-react";
import { Activity, Profile, ProjectSettings } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tracker", label: "Tracker", icon: Clock },
  { href: "/timeline", label: "Timeline", icon: Calendar },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/journal", label: "Daily Journal", icon: BookOpen },
  { href: "/categories", label: "Categories", icon: Tag },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);
  const [activeElapsed, setActiveElapsed] = useState(0);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isSupabase, setIsSupabase] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Load initial profile & theme
  useEffect(() => {
    fetchProfile();
    fetchActive();

    // Theme sync
    const savedTheme = localStorage.getItem("lifeline-theme") as "dark" | "light" | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } else {
      document.documentElement.classList.add("dark");
    }

    // Polling active state every 10s to sync if altered in another tab
    const interval = setInterval(fetchActive, 10000);
    return () => clearInterval(interval);
  }, []);

  // Live timer tick for active activity
  useEffect(() => {
    if (!activeActivity) {
      setActiveElapsed(0);
      return;
    }

    const startMs = new Date(activeActivity.start_time).getTime();
    const updateElapsed = () => {
      const nowMs = Date.now();
      setActiveElapsed(Math.max(0, Math.floor((nowMs - startMs) / 1000)));
    };

    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [activeActivity]);

  const fetchProfile = async () => {
    try {
      const data = await dataService.getProfile();
      setProfile(data.profile);
      setIsSupabase(data.isSupabaseConfigured);
      if (data.profile?.theme && !localStorage.getItem("lifeline-theme")) {
        const t = data.profile.theme === "light" ? "light" : "dark";
        setTheme(t);
        document.documentElement.classList.toggle("dark", t === "dark");
      }
    } catch {}
  };

  const fetchActive = async () => {
    try {
      const active = await dataService.getActiveActivity();
      setActiveActivity(active);
    } catch {}
  };

  const toggleTheme = () => {
    haptics.playClick("subtle");
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("lifeline-theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  const handleStopActive = async () => {
    haptics.playClick("stop");
    try {
      await dataService.stopActiveActivity();
      setActiveActivity(null);
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--background)] text-[var(--foreground)] antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[var(--line)] bg-[var(--surface)] p-5 shrink-0 justify-between">
        <div>
          {/* Logo & Brand Header */}
          <Link href="/" className="flex items-center gap-2.5 mb-8 group">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/20 dark:border-white/10 flex items-center justify-center text-emerald-400 font-mono font-bold text-base shadow-sm group-hover:border-emerald-500/50 transition-colors">
              L
            </div>
            <div>
              <div className="font-semibold text-sm tracking-tight text-[var(--foreground)] flex items-center gap-1.5">
                LIFELINE
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
              <p className="text-[10px] text-[var(--muted)] tracking-wider uppercase font-mono">Time Intelligence</p>
            </div>
          </Link>

          {/* Active Status Pill */}
          {activeActivity ? (
            <div className="mb-6 p-3 rounded-xl border border-emerald-500/30 bg-emerald-950/20 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="flex items-center gap-1.5 text-emerald-500 font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Tracking Now
                </span>
                <button
                  onClick={handleStopActive}
                  title="Stop tracking"
                  className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400 transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
              <div className="font-medium text-xs text-[var(--foreground)] truncate">{activeActivity.name}</div>
              <div className="text-[11px] font-mono text-emerald-400/90 tabular-nums font-semibold mt-1">
                {formatDuration(activeElapsed, { includeSeconds: true })}
              </div>
            </div>
          ) : (
            <div className="mb-6 p-3 rounded-xl border border-[var(--line)] bg-[var(--surface-card)]">
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <CircleDot className="w-3.5 h-3.5 text-zinc-500" />
                <span>Timer Idle</span>
              </div>
              <p className="text-[11px] text-[var(--muted)] mt-1">Select an activity to begin tracking.</p>
            </div>
          )}

          {/* Nav List */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => haptics.playClick("subtle")}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-zinc-200 dark:bg-zinc-800/80 text-[var(--foreground)] font-semibold border border-zinc-300 dark:border-white/10 shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-zinc-100 dark:hover:bg-zinc-900/60"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-emerald-500" : "text-[var(--muted)]"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer info: Database status & Theme */}
        <div className="pt-4 border-t border-[var(--line)] space-y-3">
          <div className="flex items-center justify-between text-xs px-2 text-[var(--muted)]">
            <span className="flex items-center gap-1.5 text-[11px]">
              <Database className="w-3 h-3 text-emerald-500" />
              {isSupabase ? "Supabase Cloud" : "Server SQLite"}
            </span>
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors text-[var(--foreground)]"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-zinc-600" />}
            </button>
          </div>

          <div className="px-2 text-[10px] text-[var(--muted)] font-mono">
            {profile?.display_name ? `User: ${profile.display_name}` : "User: Tanvir"}
            <span className="block text-zinc-500">{profile?.timezone || "Asia/Dhaka"}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Top Navigation */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--line)] bg-[var(--surface)]">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-zinc-900 border border-white/10 flex items-center justify-center text-emerald-400 font-mono font-bold text-sm">
            L
          </div>
          <span className="font-semibold text-xs tracking-tight text-[var(--foreground)]">LIFELINE</span>
        </Link>

        {activeActivity && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/40 text-[11px] font-mono text-emerald-400 font-semibold tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            {formatDuration(activeElapsed, { includeSeconds: true })}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="p-1.5 rounded-md hover:bg-zinc-800 text-[var(--foreground)]">
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-md hover:bg-zinc-800 text-[var(--foreground)]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium ${
                  isActive
                    ? "bg-zinc-200 dark:bg-zinc-800 text-[var(--foreground)] font-semibold"
                    : "text-[var(--muted)] hover:bg-zinc-100 dark:hover:bg-zinc-900"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-emerald-500" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto max-h-screen">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">{children}</div>
      </main>
    </div>
  );
}
