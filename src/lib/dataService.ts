import { clientDb } from "./clientDb";
import {
  Profile,
  ProjectSettings,
  Category,
  Activity,
  DailyJournal,
  DashboardMetrics,
  HeatmapItem,
} from "./types";

export const dataService = {
  async getProfile(): Promise<{ profile: Profile; settings: ProjectSettings; isSupabaseConfigured: boolean }> {
    const res = clientDb.getProfile();
    const isSupabase = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project.supabase.co")
    );
    return { ...res, isSupabaseConfigured: isSupabase };
  },

  async updateProfile(data: Partial<Profile> & Partial<ProjectSettings>): Promise<{ profile: Profile; settings: ProjectSettings }> {
    return clientDb.updateProfile(data);
  },

  async listCategories(): Promise<Category[]> {
    return clientDb.listCategories();
  },

  async createCategory(name: string, color: string, icon = "Folder"): Promise<Category> {
    return clientDb.createCategory(name, color, icon);
  },

  async updateCategory(id: string, updates: { name?: string; color?: string; icon?: string }): Promise<Category> {
    return clientDb.updateCategory(id, updates);
  },

  async deleteCategory(id: string): Promise<void> {
    return clientDb.deleteCategory(id);
  },

  async getActiveActivity(): Promise<Activity | null> {
    return clientDb.getActiveActivity();
  },

  async startActivity(
    name: string,
    categoryId?: string | null,
    description?: string | null,
    startTime?: string
  ): Promise<Activity> {
    return clientDb.startActivity(name, categoryId, description, startTime);
  },

  async stopActiveActivity(customEndTime?: string): Promise<Activity | null> {
    return clientDb.stopActiveActivity(customEndTime);
  },

  async switchActivity(
    name: string,
    categoryId?: string | null,
    description?: string | null
  ): Promise<{ previous: Activity | null; current: Activity }> {
    return clientDb.switchActivity(name, categoryId, description);
  },

  async listActivities(options: {
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ activities: Activity[]; totalCount: number }> {
    return clientDb.listActivities(options);
  },

  async createManualActivity(data: {
    name: string;
    categoryId?: string | null;
    description?: string | null;
    startTime: string;
    endTime: string;
  }): Promise<Activity> {
    return clientDb.createManualActivity(data);
  },

  async updateActivity(
    id: string,
    data: {
      name?: string;
      categoryId?: string | null;
      description?: string | null;
      startTime?: string;
      endTime?: string | null;
    }
  ): Promise<Activity> {
    return clientDb.updateActivity(id, data);
  },

  async deleteActivity(id: string): Promise<void> {
    return clientDb.deleteActivity(id);
  },

  async getJournalForDate(dateStr: string): Promise<DailyJournal | null> {
    return clientDb.getJournalForDate(dateStr);
  },

  async saveJournal(data: {
    journalDate: string;
    accomplishments?: string;
    learnings?: string;
    improvements?: string;
    notes?: string;
  }): Promise<DailyJournal> {
    return clientDb.saveJournal(data);
  },

  async listJournals(limit = 30): Promise<DailyJournal[]> {
    return clientDb.listJournals(limit);
  },

  async getDashboardMetrics(userTimezone = "Asia/Dhaka"): Promise<DashboardMetrics> {
    return clientDb.getDashboardMetrics(userTimezone);
  },

  async getHeatmapData(daysCount = 365): Promise<HeatmapItem[]> {
    return clientDb.getHeatmapData(daysCount);
  },

  async getAnalytics(
    range: "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "all" = "7d",
    customStart?: string,
    customEnd?: string
  ) {
    return clientDb.getAnalytics(range, customStart, customEnd);
  },

  exportData(format: "json" | "csv" = "json"): void {
    clientDb.exportData(format);
  },
};
