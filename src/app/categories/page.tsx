"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Category } from "@/lib/types";
import { Tag, Plus, Trash2, Edit2, Check, Folder, Code, Briefcase, GraduationCap, Moon, Dumbbell, Coffee, Brain } from "lucide-react";
import { ConfirmDeleteModal } from "@/components/modals/ConfirmDeleteModal";
import { haptics } from "@/lib/haptics";
import { dataService } from "@/lib/dataService";

const PRESET_COLORS = [
  "#10b981", // Emerald
  "#06b6d4", // Cyan
  "#8b5cf6", // Violet
  "#6366f1", // Indigo
  "#f43f5e", // Rose
  "#f59e0b", // Amber
  "#3b82f6", // Blue
  "#ec4899", // Pink
  "#84cc16", // Lime
  "#64748b", // Slate
];

const ICONS = ["Folder", "Code", "Briefcase", "GraduationCap", "Moon", "Dumbbell", "Coffee", "Brain"];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#10b981");
  const [icon, setIcon] = useState("Folder");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingCatId, setDeletingCatId] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const cats = await dataService.listCategories();
      setCategories(cats);
    } catch {}
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    haptics.playClick("start");
    try {
      await dataService.createCategory(name.trim(), color, icon);
      setName("");
      loadCategories();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deletingCatId) return;
    haptics.playClick("stop");
    try {
      await dataService.deleteCategory(deletingCatId);
      setDeletingCatId(null);
      loadCategories();
      window.dispatchEvent(new CustomEvent("lifeline:activity-updated"));
    } catch {}
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-500 font-semibold mb-1">
            TAXONOMY CONFIGURATION
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Activity Categories
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Organize and color-code your life activities for clear distribution insights.
          </p>
        </div>

        {/* Add Category Card */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-500" />
            Create New Category
          </h3>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Creative Writing, Language Study, Fitness"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">Icon Style</label>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--surface-elevated)] border border-[var(--line)] text-[var(--foreground)] focus:outline-none focus:border-emerald-500"
                >
                  {ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  disabled={isSubmitting || !name.trim()}
                  className="w-full py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Add Category"}
                </button>
              </div>
            </div>

            {/* Color Palette Swatches */}
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-2">Category Color</label>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="w-7 h-7 rounded-full border-2 transition-transform flex items-center justify-center hover:scale-110"
                    style={{
                      backgroundColor: c,
                      borderColor: color === c ? "#ffffff" : "transparent",
                    }}
                  >
                    {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>

        {/* Categories List */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-500" />
              Existing Categories
            </h3>
            <span className="text-xs text-[var(--muted)]">{categories.length} total</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <Folder className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--foreground)]">{cat.name}</div>
                    <div className="text-[10px] font-mono text-[var(--muted)]">{cat.color}</div>
                  </div>
                </div>

                {!cat.is_default && (
                  <button
                    onClick={() => setDeletingCatId(cat.id)}
                    className="p-1.5 rounded-lg hover:bg-red-950/40 text-[var(--muted)] hover:text-red-400"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deletingCatId)}
        title="Delete Category"
        description="Are you sure you want to delete this category? Associated past activities will become uncategorized."
        onConfirm={handleDelete}
        onCancel={() => setDeletingCatId(null)}
      />
    </AppShell>
  );
}
