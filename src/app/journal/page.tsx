"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { DailyJournal } from "@/lib/types";
import { BookOpen, Calendar, Save, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";
import { localDateKey } from "@/lib/localDay";

export default function JournalPage() {
  const [selectedDate, setSelectedDate] = useState(() => localDateKey());
  const [accomplishments, setAccomplishments] = useState("");
  const [learnings, setLearnings] = useState("");
  const [improvements, setImprovements] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [pastJournals, setPastJournals] = useState<DailyJournal[]>([]);

  const loadJournalForDate = useCallback(async (date: string) => {
    try {
      const journal = await dataService.getJournalForDate(date);
      if (journal) {
        setAccomplishments(journal.accomplishments || "");
        setLearnings(journal.learnings || "");
        setImprovements(journal.improvements || "");
        setNotes(journal.notes || "");
      } else {
        setAccomplishments("");
        setLearnings("");
        setImprovements("");
        setNotes("");
      }
    } catch {}
  }, []);

  const loadPastJournals = async () => {
    try {
      const journals = await dataService.listJournals();
      setPastJournals(journals);
    } catch {}
  };

  useEffect(() => {
    loadJournalForDate(selectedDate);
    loadPastJournals();
  }, [selectedDate, loadJournalForDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    haptics.playClick("start");

    try {
      await dataService.saveJournal({
        journalDate: selectedDate,
        accomplishments: accomplishments.trim() || undefined,
        learnings: learnings.trim() || undefined,
        improvements: improvements.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setSavedSuccess(true);
      loadPastJournals();
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch {}
    setIsSaving(false);
  };

  const handlePrevDay = () => {
    const d = new Date(`${selectedDate}T12:00:00Z`);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const handleNextDay = () => {
    const d = new Date(`${selectedDate}T12:00:00Z`);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            RETROSPECTIVE & INTROSPECTION
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Daily Reflection Journal
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Record what you accomplished, learned, and could improve. Fully independent of time tracking.
          </p>
        </div>

        {/* Date Selector Navigation */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevDay}
              className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] hover:bg-zinc-800 text-[var(--foreground)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              onClick={handleNextDay}
              className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] hover:bg-zinc-800 text-[var(--foreground)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {selectedDate === localDateKey() && (
            <span className="text-xs font-mono text-emerald-400 font-semibold px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-500/30">
              Today
            </span>
          )}
        </div>

        {/* Reflection Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-5">
            {/* 1. What did I accomplish today? */}
            <div>
              <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                1. What did I accomplish today?
              </label>
              <p className="text-[11px] text-[var(--muted)] mb-2">
                Tangible outcomes, completed milestones, or steps forward.
              </p>
              <textarea
                rows={3}
                placeholder="e.g. Built the Lifeline engine, finished algorithms paper, completed 5k run..."
                value={accomplishments}
                onChange={(e) => setAccomplishments(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* 2. What did I learn? */}
            <div>
              <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                2. What did I learn?
              </label>
              <p className="text-[11px] text-[var(--muted)] mb-2">
                New concepts, unexpected discoveries, or technical insights.
              </p>
              <textarea
                rows={3}
                placeholder="e.g. Learned how Node 26 handles synchronous SQLite transactions with WAL..."
                value={learnings}
                onChange={(e) => setLearnings(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* 3. What could I improve? */}
            <div>
              <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                3. What could I improve?
              </label>
              <p className="text-[11px] text-[var(--muted)] mb-2">
                Friction points, wasted untracked gaps, or habits to refine.
              </p>
              <textarea
                rows={3}
                placeholder="e.g. Reduce context switching in the afternoon, sleep 30 minutes earlier..."
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* 4. General Notes */}
            <div>
              <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                4. General Notes & Thoughts
              </label>
              <p className="text-[11px] text-[var(--muted)] mb-2">
                Any reflections, emotional state, or ideas for tomorrow.
              </p>
              <textarea
                rows={2}
                placeholder="e.g. Mind was clear today, high energy..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Save Button */}
            <div className="flex items-center justify-between pt-4 border-t border-[var(--line)]">
              {savedSuccess ? (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Journal entry saved in this browser
                </span>
              ) : (
                <span className="text-xs text-[var(--muted)]">Entries are archived per date.</span>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? "Saving..." : "Save Daily Reflection"}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Past Journal Entries */}
        {pastJournals.length > 0 && (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              Recent Journal History
            </h3>

            <div className="space-y-3">
              {pastJournals.map((j) => (
                <div
                  key={j.id}
                  onClick={() => setSelectedDate(j.journal_date)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    j.journal_date === selectedDate
                      ? "border-emerald-500/50 bg-zinc-800/60"
                      : "border-[var(--line)] bg-[var(--surface-elevated)] hover:border-zinc-500/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-mono font-bold text-[var(--foreground)]">
                      {j.journal_date}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">Click to edit/view</span>
                  </div>
                  {j.accomplishments && (
                    <p className="text-xs text-[var(--muted)] line-clamp-1">
                      <strong className="text-[var(--foreground)]">Accomplished:</strong> {j.accomplishments}
                    </p>
                  )}
                  {j.learnings && (
                    <p className="text-xs text-[var(--muted)] line-clamp-1 mt-0.5">
                      <strong className="text-[var(--foreground)]">Learned:</strong> {j.learnings}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
