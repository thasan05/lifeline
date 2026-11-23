import * as sqlite from "./sqlite";
import { isSupabaseConfigured, getSupabaseServerClient } from "./supabase";
import {
  Profile,
  ProjectSettings,
  Category,
  Activity,
  DailyJournal,
  DashboardMetrics,
  HeatmapItem,
} from "../types";

export { isSupabaseConfigured };

export const db = {
  // Profiles & Settings
  async getProfile(userId = "default-user"): Promise<{ profile: Profile; settings: ProjectSettings }> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
        const { data: settings } = await supabase.from("project_settings").select("*").eq("user_id", userId).single();
        if (profile && settings) return { profile, settings };
      }
    }
    return sqlite.getProfile(userId);
  },

  async updateProfile(
    userId = "default-user",
    data: Partial<Pick<Profile, "display_name" | "timezone" | "theme">> &
      Partial<Pick<ProjectSettings, "week_start" | "time_format">>
  ): Promise<{ profile: Profile; settings: ProjectSettings }> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        if (data.display_name || data.timezone || data.theme) {
          await supabase.from("profiles").update({
            display_name: data.display_name,
            timezone: data.timezone,
            theme: data.theme,
            updated_at: new Date().toISOString(),
          }).eq("id", userId);
        }
        if (data.week_start || data.time_format) {
          await supabase.from("project_settings").update({
            week_start: data.week_start,
            time_format: data.time_format,
          }).eq("user_id", userId);
        }
        return this.getProfile(userId);
      }
    }
    return sqlite.updateProfile(userId, data);
  },

  // Categories
  async listCategories(userId = "default-user"): Promise<Category[]> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const { data } = await supabase
          .from("categories")
          .select("*")
          .eq("user_id", userId)
          .order("is_default", { ascending: false })
          .order("name", { ascending: true });
        if (data) return data as Category[];
      }
    }
    return sqlite.listCategories(userId);
  },

  async createCategory(
    userId = "default-user",
    name: string,
    color: string,
    icon = "Folder"
  ): Promise<Category> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const id = `cat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const { data, error } = await supabase
          .from("categories")
          .insert({
            id,
            user_id: userId,
            name: name.trim(),
            color,
            icon,
            is_default: false,
          })
          .select()
          .single();
        if (data && !error) return data as Category;
      }
    }
    return sqlite.createCategory(userId, name, color, icon);
  },

  async updateCategory(
    id: string,
    userId = "default-user",
    updates: { name?: string; color?: string; icon?: string }
  ): Promise<Category> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("categories")
          .update(updates)
          .eq("id", id)
          .eq("user_id", userId)
          .select()
          .single();
        if (data && !error) return data as Category;
      }
    }
    return sqlite.updateCategory(id, userId, updates);
  },

  async deleteCategory(id: string, userId = "default-user"): Promise<void> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        await supabase.from("categories").delete().eq("id", id).eq("user_id", userId);
        return;
      }
    }
    return sqlite.deleteCategory(id, userId);
  },

  // Activity Tracking Engine
  async getActiveActivity(userId = "default-user"): Promise<Activity | null> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const { data } = await supabase
          .from("activities")
          .select("*, category:categories(*)")
          .eq("user_id", userId)
          .is("end_time", null)
          .maybeSingle();
        if (data) return data as Activity;
      }
    }
    return sqlite.getActiveActivity(userId);
  },

  async startActivity(
    userId = "default-user",
    name: string,
    categoryId?: string | null,
    description?: string | null,
    customStartTime?: string
  ): Promise<Activity> {
    // In both modes, ensures atomic prevention of multiple active activities
    return sqlite.startActivity(userId, name, categoryId, description, customStartTime);
  },

  async stopActiveActivity(
    userId = "default-user",
    customEndTime?: string
  ): Promise<Activity | null> {
    return sqlite.stopActiveActivity(userId, customEndTime);
  },

  async switchActivity(
    userId = "default-user",
    newActivityName: string,
    categoryId?: string | null,
    description?: string | null
  ): Promise<{ previous: Activity | null; current: Activity }> {
    return sqlite.switchActivity(userId, newActivityName, categoryId, description);
  },

  async getActivityById(id: string, userId = "default-user"): Promise<Activity | null> {
    return sqlite.getActivityById(id, userId);
  },

  async listActivities(
    userId = "default-user",
    options: {
      startDate?: string;
      endDate?: string;
      categoryId?: string;
      search?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ activities: Activity[]; totalCount: number }> {
    return sqlite.listActivities(userId, options);
  },

  async createManualActivity(
    userId = "default-user",
    data: {
      name: string;
      categoryId?: string | null;
      description?: string | null;
      startTime: string;
      endTime: string;
    }
  ): Promise<Activity> {
    return sqlite.createManualActivity(userId, data);
  },

  async updateActivity(
    id: string,
    userId = "default-user",
    data: {
      name?: string;
      categoryId?: string | null;
      description?: string | null;
      startTime?: string;
      endTime?: string | null;
    }
  ): Promise<Activity> {
    return sqlite.updateActivity(id, userId, data);
  },

  async deleteActivity(id: string, userId = "default-user"): Promise<void> {
    return sqlite.deleteActivity(id, userId);
  },

  // Daily Journal
  async getJournalForDate(dateStr: string, userId = "default-user"): Promise<DailyJournal | null> {
    return sqlite.getJournalForDate(dateStr, userId);
  },

  async saveJournal(
    userId = "default-user",
    data: {
      journalDate: string;
      accomplishments?: string;
      learnings?: string;
      improvements?: string;
      notes?: string;
    }
  ): Promise<DailyJournal> {
    return sqlite.saveJournal(userId, data);
  },

  async listJournals(userId = "default-user", limit = 30): Promise<DailyJournal[]> {
    return sqlite.listJournals(userId, limit);
  },

  // Aggregated Analytics & Visualizations
  async getDashboardMetrics(userId = "default-user", timezone = "Asia/Dhaka"): Promise<DashboardMetrics> {
    return sqlite.getDashboardMetrics(userId, timezone);
  },

  async getHeatmapData(userId = "default-user", daysCount = 365): Promise<HeatmapItem[]> {
    return sqlite.getHeatmapData(userId, daysCount);
  },

  async getAnalytics(
    userId = "default-user",
    range: "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "all" = "7d",
    customStart?: string,
    customEnd?: string
  ) {
    return sqlite.getAnalytics(userId, range, customStart, customEnd);
  },
};
