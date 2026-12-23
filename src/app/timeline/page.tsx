"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Activity, Category } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { ManualActivityModal } from "@/components/modals/ManualActivityModal";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { dataService } from "@/lib/dataService";
import {
  Calendar,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Clock,
  ChevronLeft,
  ChevronRight,
  List,
} from "lucide-react";
import { haptics } from "@/lib/haptics";

export default function TimelinePage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>("");

  // Modals state
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [deletingActivityId, setDeletingActivityId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadActivities = useCallback(async () => {
    setIsLoading(true);
    try {
      const [actData, catData] = await Promise.all([
        dataService.listActivities({
          search: searchQuery || undefined,
          categoryId: selectedCategory !== "all" ? selectedCategory : undefined,
          startDate: selectedDateFilter ? `${selectedDateFilter}T00:00:00` : undefined,
          endDate: selectedDateFilter ? `${selectedDateFilter}T23:59:59` : undefined,
          limit: 200,
        }),
        dataService.listCategories(),
      ]);

      setActivities(actData.activities);
      setCategories(catData);
    } catch {}
    setIsLoading(false);
  }, [searchQuery, selectedCategory, selectedDateFilter]);

  // The link's date only sets the first filter, so that it can be changed or cleared
  useEffect(() => {
    const dateParam = new URLSearchParams(window.location.search).get("date");
    if (dateParam) setSelectedDateFilter(dateParam);
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleDelete = async () => {
    if (!deletingActivityId) return;
    setIsDeleting(true);
    haptics.playClick("stop");
    try {
      await dataService.deleteActivity(deletingActivityId);
      setDeletingActivityId(null);
      loadActivities();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
    setIsDeleting(false);
  };

  // Group activities by date
  const groupedActivities = useMemo(() => {
    const groups: { [dateStr: string]: Activity[] } = {};
    for (const act of activities) {
      const dateKey = new Date(act.start_time).toLocaleDateString(undefined, {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(act);
    }
    return groups;
  }, [activities]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
              CHRONOLOGICAL ARCHIVE
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
              Historical Timeline
            </h1>
            <p className="text-xs text-[var(--muted)] mt-1">
              Complete, searchable chronological ledger of all recorded life activities.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingActivity(null);
              setIsManualModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Historical Activity</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-4 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              placeholder="Search by activity name or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Category Filter */}
          <div className="sm:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div className="sm:col-span-3 flex items-center gap-2">
            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 font-mono"
            />
            {selectedDateFilter && (
              <button
                onClick={() => setSelectedDateFilter("")}
                className="text-[11px] text-[var(--muted)] hover:text-[var(--foreground)] shrink-0 px-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Activities List Grouped by Date */}
        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-zinc-800/40 border border-[var(--line)]" />
            ))}
          </div>
        ) : Object.keys(groupedActivities).length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface-card)]">
            <Clock className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-[var(--foreground)]">No records match your criteria</h3>
            <p className="text-xs text-[var(--muted)] mt-1">
              Try adjusting your search filters or record a new historical activity.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedActivities).map(([dateStr, items]) => {
              const dayTotalSeconds = items.reduce(
                (sum, act) => sum + (act.duration_seconds || 0),
                0
              );

              return (
                <div key={dateStr} className="space-y-3">
                  {/* Date Section Header */}
                  <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 px-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-500" />
                      <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)]">
                        {dateStr}
                      </h2>
                    </div>
                    <div className="text-xs font-mono font-medium text-[var(--muted)] tabular-nums">
                      {formatDuration(dayTotalSeconds, { compact: true })} total
                    </div>
                  </div>

                  {/* Activity Rows */}
                  <div className="space-y-2">
                    {items.map((act) => {
                      const startTimeFormatted = new Date(act.start_time).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      const endTimeFormatted = act.end_time
                        ? new Date(act.end_time).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Active";

                      return (
                        <div
                          key={act.id}
                          className="rounded-xl border border-[var(--line)] bg-[var(--surface-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-zinc-500/30 transition-colors"
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 mt-1 sm:mt-0"
                              style={{ backgroundColor: act.category?.color || "#94a3b8" }}
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[var(--foreground)]">
                                  {act.name}
                                </span>
                                {act.category && (
                                  <span
                                    className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                                    style={{
                                      backgroundColor: `${act.category.color}20`,
                                      color: act.category.color,
                                    }}
                                  >
                                    {act.category.name}
                                  </span>
                                )}
                                {!act.end_time && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 animate-pulse">
                                    RUNNING
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--muted)] flex items-center gap-2 mt-0.5 font-mono">
                                <span>
                                  {startTimeFormatted} → {endTimeFormatted}
                                </span>
                                {act.description && (
                                  <span className="text-zinc-400 font-sans truncate max-w-xs">
                                    • {act.description}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 self-end sm:self-center">
                            <div className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                              {formatDuration(act.duration_seconds || 0, { compact: true })}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingActivity(act);
                                  setIsManualModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg hover:bg-zinc-800 text-[var(--muted)] hover:text-[var(--foreground)]"
                                title="Edit Record"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingActivityId(act.id)}
                                className="p-1.5 rounded-lg hover:bg-red-950/40 text-[var(--muted)] hover:text-red-400"
                                title="Delete Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual / Edit Modal */}
      <ManualActivityModal
        isOpen={isManualModalOpen}
        onClose={() => {
          setIsManualModalOpen(false);
          setEditingActivity(null);
        }}
        categories={categories}
        activityToEdit={editingActivity}
        onSaved={loadActivities}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingActivityId)}
        title="Delete Activity Record"
        description="Are you sure you want to delete this recorded session? This action permanently removes it from your life analytics and cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeletingActivityId(null)}
        isDeleting={isDeleting}
      />
    </AppShell>
  );
}
