"use client";

import React, { useState, useEffect } from "react";
import { X, Clock, Calendar, Tag, AlertCircle } from "lucide-react";
import { Category, Activity } from "@/lib/types";
import { dataService } from "@/lib/dataService";

interface ManualActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  activityToEdit?: Activity | null;
  initialStartTime?: string;
  initialEndTime?: string;
  onSaved: () => void;
}

export function ManualActivityModal({
  isOpen,
  onClose,
  categories,
  activityToEdit,
  initialStartTime,
  initialEndTime,
  onSaved,
}: ManualActivityModalProps) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activityToEdit) {
      setName(activityToEdit.name);
      setCategoryId(activityToEdit.category_id || (categories[0]?.id ?? ""));
      setDescription(activityToEdit.description || "");

      const s = new Date(activityToEdit.start_time);
      setStartDate(s.toISOString().split("T")[0]);
      setStartTime(s.toTimeString().slice(0, 5));

      if (activityToEdit.end_time) {
        const e = new Date(activityToEdit.end_time);
        setEndDate(e.toISOString().split("T")[0]);
        setEndTime(e.toTimeString().slice(0, 5));
      } else {
        const now = new Date();
        setEndDate(now.toISOString().split("T")[0]);
        setEndTime(now.toTimeString().slice(0, 5));
      }
    } else {
      // Default to current time or supplied gap times
      const s = initialStartTime ? new Date(initialStartTime) : new Date(Date.now() - 3600000);
      const e = initialEndTime ? new Date(initialEndTime) : new Date();

      setName("");
      setCategoryId(categories[0]?.id ?? "");
      setDescription("");
      setStartDate(s.toISOString().split("T")[0]);
      setStartTime(s.toTimeString().slice(0, 5));
      setEndDate(e.toISOString().split("T")[0]);
      setEndTime(e.toTimeString().slice(0, 5));
    }
  }, [activityToEdit, initialStartTime, initialEndTime, categories, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Activity name is required");
      return;
    }

    const startIso = new Date(`${startDate}T${startTime}:00`).toISOString();
    const endIso = new Date(`${endDate}T${endTime}:00`).toISOString();

    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setErrorMsg("End time must be after start time");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (activityToEdit) {
        await dataService.updateActivity(activityToEdit.id, {
          name: name.trim(),
          categoryId: categoryId || null,
          description: description.trim() || null,
          startTime: startIso,
          endTime: endIso,
        });
      } else {
        await dataService.createManualActivity({
          name: name.trim(),
          categoryId: categoryId || null,
          description: description.trim() || null,
          startTime: startIso,
          endTime: endIso,
        });
      }

      onSaved();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <div>
            <h3 className="text-base font-bold text-[var(--foreground)]">
              {activityToEdit ? "Edit Activity Record" : "Add Manual Activity Entry"}
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Enter past activity details with accurate timestamps
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1">
              Activity Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Algorithms Research, Deep Work, Workout"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                Start Time
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1">
              Notes / Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="What specifically did you achieve?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-card)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-xl border border-[var(--line)] text-[var(--muted)] hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : activityToEdit ? "Update Activity" : "Create Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
