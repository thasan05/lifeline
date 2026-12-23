"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectAgeCounter } from "@/components/dashboard/ProjectAgeCounter";
import { TimeStatsCards } from "@/components/dashboard/TimeStatsCards";
import { CurrentActivityCard } from "@/components/dashboard/CurrentActivityCard";
import { ActivityDistributionChart } from "@/components/dashboard/ActivityDistributionChart";
import { DailyTimeline } from "@/components/dashboard/DailyTimeline";
import { WeeklyOverviewChart } from "@/components/dashboard/WeeklyOverviewChart";
import { ActivityHeatmap } from "@/components/dashboard/ActivityHeatmap";
import { ManualActivityModal } from "@/components/modals/ManualActivityModal";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { DashboardMetrics, Category, HeatmapItem } from "@/lib/types";
import { Plus, RefreshCw, Sparkles } from "lucide-react";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";

export default function DashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  // Manual modal gap pre-fill state
  const [gapFillTimes, setGapFillTimes] = useState<{ start?: string; end?: string }>({});

  const loadDashboardData = useCallback(async () => {
    try {
      const [m, c, h] = await Promise.all([
        dataService.getDashboardMetrics(),
        dataService.listCategories(),
        dataService.getHeatmapData(365),
      ]);
      setMetrics(m);
      setCategories(c);
      setHeatmap(h);
    } catch (e) {
      console.error("Dashboard fetch error", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();

    // Check onboarding
    const onboarded = localStorage.getItem("lifeline-onboarded");
    if (!onboarded) {
      setIsOnboardingOpen(true);
    }

    // Listen to custom update event
    const handleUpdate = () => loadDashboardData();
    window.addEventListener("lifeline:activity-updated", handleUpdate);
    return () => window.removeEventListener("lifeline:activity-updated", handleUpdate);
  }, [loadDashboardData]);

  const handleFillGap = (startTime: string, endTime: string) => {
    setGapFillTimes({ start: startTime, end: endTime });
    setIsManualModalOpen(true);
  };

  return (
    <AppShell>
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            EXECUTIVE TELEMETRY
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Life Analytics Overview
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              haptics.playClick("subtle");
              loadDashboardData();
            }}
            className="p-2 rounded-xl border border-[var(--line)] bg-[var(--surface-card)] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-zinc-800 transition-colors"
            title="Refresh metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              setGapFillTimes({});
              setIsManualModalOpen(true);
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-zinc-100 dark:text-zinc-900 hover:opacity-90 font-semibold text-xs transition-opacity shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Log Historical Activity</span>
          </button>
        </div>
      </div>

      {isLoading && !metrics ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-40 rounded-2xl bg-zinc-800/40 border border-[var(--line)]" />
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-800/40 border border-[var(--line)]" />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-zinc-800/40 border border-[var(--line)]" />
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* A. Live Project Age Counter */}
          <ProjectAgeCounter initializedAt={metrics.project_age.initialized_at} />

          {/* B. Core Time Statistics Bento Cards */}
          <TimeStatsCards
            stats={metrics.time_stats}
            activeActivityName={metrics.active_activity?.name}
          />

          {/* C. Current Activity Live Card (Timer, Presets, Switching, NLP) */}
          <CurrentActivityCard
            activeActivity={metrics.active_activity}
            categories={categories}
            onActivityChanged={loadDashboardData}
          />

          {/* E. 24-Hour Day Timeline */}
          <DailyTimeline
            timeline={metrics.today_timeline}
            onFillGap={handleFillGap}
          />

          {/* D & F. Activity Distribution & Weekly Overview Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6">
              <ActivityDistributionChart
                distribution={metrics.category_distribution}
                totalTrackedSeconds={metrics.time_stats.total_tracked_seconds}
              />
            </div>
            <div className="lg:col-span-6">
              <WeeklyOverviewChart weeklyData={metrics.weekly_overview} />
            </div>
          </div>

          {/* G. GitHub-style Activity Heatmap (365 Days) */}
          <ActivityHeatmap
            heatmapData={heatmap}
            onSelectDate={(date) => {
              router.push(`/timeline?date=${date}`);
            }}
          />
        </div>
      ) : null}

      {/* Manual Activity Log Modal */}
      <ManualActivityModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        categories={categories}
        initialStartTime={gapFillTimes.start}
        initialEndTime={gapFillTimes.end}
        onSaved={loadDashboardData}
      />

      {/* Onboarding Dialog */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={() => {
          setIsOnboardingOpen(false);
          loadDashboardData();
        }}
      />
    </AppShell>
  );
}
