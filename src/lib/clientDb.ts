import {
  Profile,
  ProjectSettings,
  Category,
  Activity,
  DailyJournal,
  DashboardMetrics,
  TimelineBlock,
  HeatmapItem,
} from "./types";

const STORAGE_KEYS = {
  PROFILE: "lifeline_profile",
  SETTINGS: "lifeline_settings",
  CATEGORIES: "lifeline_categories",
  ACTIVITIES: "lifeline_activities",
  JOURNALS: "lifeline_journals",
};

// Default seed categories
const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-coding", user_id: "default-user", name: "Coding", color: "#10b981", icon: "Code", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-university", user_id: "default-user", name: "University", color: "#06b6d4", icon: "GraduationCap", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-lcb", user_id: "default-user", name: "LCB Work", color: "#8b5cf6", icon: "Briefcase", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-sleep", user_id: "default-user", name: "Sleep", color: "#6366f1", icon: "Moon", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-exercise", user_id: "default-user", name: "Exercise", color: "#f43f5e", icon: "Dumbbell", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-deepwork", user_id: "default-user", name: "Deep Work", color: "#3b82f6", icon: "Brain", is_default: true, created_at: new Date().toISOString() },
  { id: "cat-leisure", user_id: "default-user", name: "Leisure", color: "#f59e0b", icon: "Coffee", is_default: true, created_at: new Date().toISOString() },
];

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function getItem<T>(key: string, defaultValue: T): T {
  if (!isBrowser()) return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export const clientDb = {
  init(): void {
    if (!isBrowser()) return;

    // Permanent initialization timestamp
    let settings = getItem<ProjectSettings | null>(STORAGE_KEYS.SETTINGS, null);
    if (!settings) {
      const now = new Date().toISOString();
      settings = {
        user_id: "default-user",
        initialized_at: now,
        week_start: "monday",
        time_format: "24h",
        created_at: now,
      };
      setItem(STORAGE_KEYS.SETTINGS, settings);
    }

    let profile = getItem<Profile | null>(STORAGE_KEYS.PROFILE, null);
    if (!profile) {
      const now = new Date().toISOString();
      profile = {
        id: "default-user",
        display_name: "Tanvir",
        timezone: "Asia/Dhaka",
        theme: "dark",
        created_at: now,
        updated_at: now,
      };
      setItem(STORAGE_KEYS.PROFILE, profile);
    }

    let categories = getItem<Category[] | null>(STORAGE_KEYS.CATEGORIES, null);
    if (!categories || categories.length === 0) {
      setItem(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    }

    let activities = getItem<Activity[] | null>(STORAGE_KEYS.ACTIVITIES, null);
    if (!activities) {
      setItem(STORAGE_KEYS.ACTIVITIES, []);
    }
  },

  getProfile(): { profile: Profile; settings: ProjectSettings } {
    this.init();
    const profile = getItem<Profile>(STORAGE_KEYS.PROFILE, {
      id: "default-user",
      display_name: "Tanvir",
      timezone: "Asia/Dhaka",
      theme: "dark",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    const settings = getItem<ProjectSettings>(STORAGE_KEYS.SETTINGS, {
      user_id: "default-user",
      initialized_at: new Date().toISOString(),
      week_start: "monday",
      time_format: "24h",
      created_at: new Date().toISOString(),
    });
    return { profile, settings };
  },

  updateProfile(data: Partial<Profile> & Partial<ProjectSettings>): { profile: Profile; settings: ProjectSettings } {
    const { profile, settings } = this.getProfile();
    const now = new Date().toISOString();

    const updatedProfile: Profile = {
      ...profile,
      display_name: data.display_name ?? profile.display_name,
      timezone: data.timezone ?? profile.timezone,
      theme: data.theme ?? profile.theme,
      updated_at: now,
    };
    setItem(STORAGE_KEYS.PROFILE, updatedProfile);

    const updatedSettings: ProjectSettings = {
      ...settings,
      week_start: data.week_start ?? settings.week_start,
      time_format: data.time_format ?? settings.time_format,
    };
    setItem(STORAGE_KEYS.SETTINGS, updatedSettings);

    return { profile: updatedProfile, settings: updatedSettings };
  },

  listCategories(): Category[] {
    this.init();
    return getItem<Category[]>(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  },

  createCategory(name: string, color: string, icon = "Folder"): Category {
    const cats = this.listCategories();
    const id = `cat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newCat: Category = {
      id,
      user_id: "default-user",
      name: name.trim(),
      color,
      icon,
      is_default: false,
      created_at: new Date().toISOString(),
    };
    cats.push(newCat);
    setItem(STORAGE_KEYS.CATEGORIES, cats);
    return newCat;
  },

  updateCategory(id: string, updates: { name?: string; color?: string; icon?: string }): Category {
    const cats = this.listCategories();
    const index = cats.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("Category not found");

    cats[index] = {
      ...cats[index],
      name: updates.name?.trim() ?? cats[index].name,
      color: updates.color ?? cats[index].color,
      icon: updates.icon ?? cats[index].icon,
    };
    setItem(STORAGE_KEYS.CATEGORIES, cats);
    return cats[index];
  },

  deleteCategory(id: string): void {
    const cats = this.listCategories().filter((c) => c.id !== id);
    setItem(STORAGE_KEYS.CATEGORIES, cats);
  },

  getActiveActivity(): Activity | null {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const categories = this.listCategories();
    const active = acts.find((a) => a.end_time === null) || null;
    if (!active) return null;

    const cat = categories.find((c) => c.id === active.category_id) || null;
    return {
      ...active,
      category: cat,
      duration_seconds: Math.max(0, Math.floor((Date.now() - new Date(active.start_time).getTime()) / 1000)),
    };
  },

  startActivity(name: string, categoryId?: string | null, description?: string | null, startTime?: string): Activity {
    this.init();
    const active = this.getActiveActivity();
    if (active) {
      throw new Error(`Another activity "${active.name}" is already running. Stop or switch it.`);
    }

    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const now = new Date().toISOString();
    const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newAct: Activity = {
      id,
      user_id: "default-user",
      category_id: categoryId || null,
      name: name.trim(),
      description: description || null,
      start_time: startTime || now,
      end_time: null,
      created_at: now,
      updated_at: now,
    };

    acts.unshift(newAct);
    setItem(STORAGE_KEYS.ACTIVITIES, acts);
    return this.getActiveActivity()!;
  },

  stopActiveActivity(customEndTime?: string): Activity | null {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const index = acts.findIndex((a) => a.end_time === null);
    if (index === -1) return null;

    const endTime = customEndTime || new Date().toISOString();
    const startMs = new Date(acts[index].start_time).getTime();
    const endMs = new Date(endTime).getTime();
    const validEndTime = endMs < startMs ? acts[index].start_time : endTime;

    acts[index] = {
      ...acts[index],
      end_time: validEndTime,
      updated_at: new Date().toISOString(),
    };

    setItem(STORAGE_KEYS.ACTIVITIES, acts);
    return acts[index];
  },

  switchActivity(newActivityName: string, categoryId?: string | null, description?: string | null): {
    previous: Activity | null;
    current: Activity;
  } {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const switchTimestamp = new Date().toISOString();
    let previous: Activity | null = null;

    const activeIndex = acts.findIndex((a) => a.end_time === null);
    if (activeIndex !== -1) {
      acts[activeIndex] = {
        ...acts[activeIndex],
        end_time: switchTimestamp,
        updated_at: switchTimestamp,
      };
      previous = acts[activeIndex];
    }

    const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newAct: Activity = {
      id,
      user_id: "default-user",
      category_id: categoryId || null,
      name: newActivityName.trim(),
      description: description || null,
      start_time: switchTimestamp,
      end_time: null,
      created_at: switchTimestamp,
      updated_at: switchTimestamp,
    };

    acts.unshift(newAct);
    setItem(STORAGE_KEYS.ACTIVITIES, acts);

    return { previous, current: this.getActiveActivity()! };
  },

  listActivities(options: {
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): { activities: Activity[]; totalCount: number } {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const categories = this.listCategories();

    let filtered = [...acts];

    if (options.startDate) {
      const s = new Date(options.startDate).getTime();
      filtered = filtered.filter((a) => new Date(a.start_time).getTime() >= s);
    }
    if (options.endDate) {
      const e = new Date(options.endDate).getTime();
      filtered = filtered.filter((a) => new Date(a.start_time).getTime() <= e);
    }
    if (options.categoryId && options.categoryId !== "all") {
      filtered = filtered.filter((a) => a.category_id === options.categoryId);
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      filtered = filtered.filter(
        (a) => a.name.toLowerCase().includes(q) || (a.description && a.description.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    filtered.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

    const totalCount = filtered.length;
    const offset = options.offset || 0;
    const limit = options.limit || 100;
    const page = filtered.slice(offset, offset + limit);

    const nowMs = Date.now();
    const hydrated = page.map((a) => {
      const cat = categories.find((c) => c.id === a.category_id) || null;
      const actStart = new Date(a.start_time).getTime();
      const actEnd = a.end_time ? new Date(a.end_time).getTime() : nowMs;
      return {
        ...a,
        category: cat,
        duration_seconds: Math.max(0, Math.floor((actEnd - actStart) / 1000)),
      };
    });

    return { activities: hydrated, totalCount };
  },

  createManualActivity(data: {
    name: string;
    categoryId?: string | null;
    description?: string | null;
    startTime: string;
    endTime: string;
  }): Activity {
    this.init();
    const s = new Date(data.startTime).getTime();
    const e = new Date(data.endTime).getTime();
    if (e <= s) throw new Error("End time must be after start time");

    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const now = new Date().toISOString();
    const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newAct: Activity = {
      id,
      user_id: "default-user",
      category_id: data.categoryId || null,
      name: data.name.trim(),
      description: data.description || null,
      start_time: data.startTime,
      end_time: data.endTime,
      created_at: now,
      updated_at: now,
    };

    acts.unshift(newAct);
    setItem(STORAGE_KEYS.ACTIVITIES, acts);

    const categories = this.listCategories();
    return {
      ...newAct,
      category: categories.find((c) => c.id === newAct.category_id) || null,
      duration_seconds: Math.max(0, Math.floor((e - s) / 1000)),
    };
  },

  updateActivity(
    id: string,
    data: {
      name?: string;
      categoryId?: string | null;
      description?: string | null;
      startTime?: string;
      endTime?: string | null;
    }
  ): Activity {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const index = acts.findIndex((a) => a.id === id);
    if (index === -1) throw new Error("Activity not found");

    const current = acts[index];
    const startTime = data.startTime || current.start_time;
    const endTime = data.endTime !== undefined ? data.endTime : current.end_time;

    if (endTime && new Date(endTime).getTime() <= new Date(startTime).getTime()) {
      throw new Error("End time must be after start time");
    }

    acts[index] = {
      ...current,
      name: data.name !== undefined ? data.name.trim() : current.name,
      category_id: data.categoryId !== undefined ? data.categoryId : current.category_id,
      description: data.description !== undefined ? data.description : current.description,
      start_time: startTime,
      end_time: endTime,
      updated_at: new Date().toISOString(),
    };

    setItem(STORAGE_KEYS.ACTIVITIES, acts);

    const categories = this.listCategories();
    const s = new Date(acts[index].start_time).getTime();
    const e = acts[index].end_time ? new Date(acts[index].end_time).getTime() : Date.now();
    return {
      ...acts[index],
      category: categories.find((c) => c.id === acts[index].category_id) || null,
      duration_seconds: Math.max(0, Math.floor((e - s) / 1000)),
    };
  },

  deleteActivity(id: string): void {
    this.init();
    const acts = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []).filter((a) => a.id !== id);
    setItem(STORAGE_KEYS.ACTIVITIES, acts);
  },

  getJournalForDate(dateStr: string): DailyJournal | null {
    this.init();
    const journals = getItem<DailyJournal[]>(STORAGE_KEYS.JOURNALS, []);
    return journals.find((j) => j.journal_date === dateStr) || null;
  },

  saveJournal(data: {
    journalDate: string;
    accomplishments?: string;
    learnings?: string;
    improvements?: string;
    notes?: string;
  }): DailyJournal {
    this.init();
    const journals = getItem<DailyJournal[]>(STORAGE_KEYS.JOURNALS, []);
    const index = journals.findIndex((j) => j.journal_date === data.journalDate);
    const now = new Date().toISOString();

    const entry: DailyJournal = {
      id: `jrn-${data.journalDate}`,
      user_id: "default-user",
      journal_date: data.journalDate,
      accomplishments: data.accomplishments || null,
      learnings: data.learnings || null,
      improvements: data.improvements || null,
      notes: data.notes || null,
      created_at: index !== -1 ? journals[index].created_at : now,
      updated_at: now,
    };

    if (index !== -1) {
      journals[index] = entry;
    } else {
      journals.unshift(entry);
    }

    setItem(STORAGE_KEYS.JOURNALS, journals);
    return entry;
  },

  listJournals(limit = 30): DailyJournal[] {
    this.init();
    const journals = getItem<DailyJournal[]>(STORAGE_KEYS.JOURNALS, []);
    journals.sort((a, b) => b.journal_date.localeCompare(a.journal_date));
    return journals.slice(0, limit);
  },

  getDashboardMetrics(userTimezone = "Asia/Dhaka"): DashboardMetrics {
    this.init();
    const { settings } = this.getProfile();
    const now = new Date();
    const nowMs = now.getTime();

    const initDate = new Date(settings.initialized_at);
    const totalAgeSeconds = Math.max(0, Math.floor((nowMs - initDate.getTime()) / 1000));
    const days = Math.floor(totalAgeSeconds / 86400);
    const hours = Math.floor((totalAgeSeconds % 86400) / 3600);
    const minutes = Math.floor((totalAgeSeconds % 3600) / 60);
    const seconds = totalAgeSeconds % 60;

    const activeActivity = this.getActiveActivity();
    const activeDurationSeconds = activeActivity
      ? Math.max(0, Math.floor((nowMs - new Date(activeActivity.start_time).getTime()) / 1000))
      : 0;

    const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: userTimezone }).format(now);
    const todayStartUtc = new Date(`${todayStr}T00:00:00Z`);

    const dayOfWeek = (now.getUTCDay() + 6) % 7;
    const weekStartUtc = new Date(nowMs - dayOfWeek * 86400000);
    weekStartUtc.setUTCHours(0, 0, 0, 0);

    const monthStartUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const allActivities = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const categories = this.listCategories();

    let totalTrackedSeconds = 0;
    let todayTrackedSeconds = 0;
    let thisWeekTrackedSeconds = 0;
    let thisMonthTrackedSeconds = 0;

    const categoryMap = new Map<string, { id: string; name: string; color: string; totalSeconds: number; count: number }>();
    for (const cat of categories) {
      categoryMap.set(cat.id, {
        id: cat.id,
        name: cat.name,
        color: cat.color,
        totalSeconds: 0,
        count: 0,
      });
    }

    for (const act of allActivities) {
      const actStart = new Date(act.start_time).getTime();
      const actEnd = act.end_time ? new Date(act.end_time).getTime() : nowMs;
      const duration = Math.max(0, Math.floor((actEnd - actStart) / 1000));

      totalTrackedSeconds += duration;

      if (actEnd >= todayStartUtc.getTime()) {
        const overlapStart = Math.max(actStart, todayStartUtc.getTime());
        const overlapDuration = Math.max(0, Math.floor((actEnd - overlapStart) / 1000));
        todayTrackedSeconds += overlapDuration;
      }

      if (actEnd >= weekStartUtc.getTime()) {
        const overlapStart = Math.max(actStart, weekStartUtc.getTime());
        thisWeekTrackedSeconds += Math.max(0, Math.floor((actEnd - overlapStart) / 1000));
      }

      if (actEnd >= monthStartUtc.getTime()) {
        const overlapStart = Math.max(actStart, monthStartUtc.getTime());
        thisMonthTrackedSeconds += Math.max(0, Math.floor((actEnd - overlapStart) / 1000));
      }

      const catId = act.category_id || "uncategorized";
      const cat = categories.find((c) => c.id === catId);
      if (!categoryMap.has(catId)) {
        categoryMap.set(catId, {
          id: catId,
          name: cat ? cat.name : "Uncategorized",
          color: cat ? cat.color : "#94a3b8",
          totalSeconds: 0,
          count: 0,
        });
      }
      const catData = categoryMap.get(catId)!;
      catData.totalSeconds += duration;
      catData.count += 1;
    }

    const todayElapsedSeconds = Math.min(86400, Math.max(0, Math.floor((nowMs - todayStartUtc.getTime()) / 1000)));
    const untrackedSecondsToday = Math.max(0, todayElapsedSeconds - todayTrackedSeconds);

    const categoryDistribution = Array.from(categoryMap.values())
      .filter((c) => c.totalSeconds > 0)
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
      .map((c) => ({
        category_id: c.id,
        name: c.name,
        color: c.color,
        total_seconds: c.totalSeconds,
        percentage: totalTrackedSeconds > 0 ? Math.round((c.totalSeconds / totalTrackedSeconds) * 1000) / 10 : 0,
        count: c.count,
      }));

    const todayActivities = allActivities.filter((act) => {
      const actStart = new Date(act.start_time).getTime();
      const actEnd = act.end_time ? new Date(act.end_time).getTime() : nowMs;
      return actEnd >= todayStartUtc.getTime() && actStart < todayStartUtc.getTime() + 86400000;
    });

    const todayTimeline: TimelineBlock[] = [];
    todayActivities.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

    for (const act of todayActivities) {
      const cat = categories.find((c) => c.id === act.category_id);
      const actStart = new Date(act.start_time).getTime();
      const actEnd = act.end_time ? new Date(act.end_time).getTime() : nowMs;

      const clampedStart = Math.max(actStart, todayStartUtc.getTime());
      const clampedEnd = Math.min(actEnd, todayStartUtc.getTime() + 86400000);

      const startMinute = Math.floor((clampedStart - todayStartUtc.getTime()) / 60000);
      const endMinute = Math.ceil((clampedEnd - todayStartUtc.getTime()) / 60000);
      const durationMinutes = Math.max(1, endMinute - startMinute);

      todayTimeline.push({
        id: act.id,
        name: act.name,
        category_id: act.category_id,
        category_name: cat ? cat.name : "General",
        color: cat ? cat.color : "#38bdf8",
        start_time: act.start_time,
        end_time: act.end_time || now.toISOString(),
        start_minute_of_day: startMinute,
        end_minute_of_day: endMinute,
        duration_minutes: durationMinutes,
        percentage_of_day: Math.round((durationMinutes / 1440) * 1000) / 10,
        is_active: act.end_time === null,
      });
    }

    const weeklyOverview = [];
    const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    for (let i = 0; i < 7; i++) {
      const dayStart = new Date(weekStartUtc.getTime() + i * 86400000);
      const dayEnd = new Date(dayStart.getTime() + 86400000);
      const dateStr = dayStart.toISOString().split("T")[0];
      const isToday = dateStr === todayStr;

      let dayTracked = 0;
      for (const act of allActivities) {
        const actStart = new Date(act.start_time).getTime();
        const actEnd = act.end_time ? new Date(act.end_time).getTime() : nowMs;

        if (actEnd >= dayStart.getTime() && actStart < dayEnd.getTime()) {
          const overlapStart = Math.max(actStart, dayStart.getTime());
          const overlapEnd = Math.min(actEnd, dayEnd.getTime());
          dayTracked += Math.max(0, Math.floor((overlapEnd - overlapStart) / 1000));
        }
      }

      weeklyOverview.push({
        day_name: daysOfWeek[i],
        date: dateStr,
        tracked_seconds: dayTracked,
        tracked_hours: Math.round((dayTracked / 3600) * 10) / 10,
        is_today: isToday,
      });
    }

    const recentActivities = this.listActivities({ limit: 5 }).activities;

    return {
      project_age: {
        initialized_at: settings.initialized_at,
        total_seconds: totalAgeSeconds,
        days,
        hours,
        minutes,
        seconds,
      },
      time_stats: {
        total_tracked_seconds: totalTrackedSeconds,
        today_tracked_seconds: todayTrackedSeconds,
        this_week_tracked_seconds: thisWeekTrackedSeconds,
        this_month_tracked_seconds: thisMonthTrackedSeconds,
        untracked_seconds_today: untrackedSecondsToday,
        active_duration_seconds: activeDurationSeconds,
      },
      active_activity: activeActivity,
      category_distribution: categoryDistribution,
      today_timeline: todayTimeline,
      weekly_overview: weeklyOverview,
      recent_activities: recentActivities,
    };
  },

  getHeatmapData(daysCount = 365): HeatmapItem[] {
    this.init();
    const now = new Date();
    const allActivities = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const dailyMap = new Map<string, { seconds: number; count: number }>();

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateStr = d.toISOString().split("T")[0];
      dailyMap.set(dateStr, { seconds: 0, count: 0 });
    }

    const nowMs = now.getTime();
    for (const act of allActivities) {
      const actStart = new Date(act.start_time);
      const actEndMs = act.end_time ? new Date(act.end_time).getTime() : nowMs;
      const dateStr = actStart.toISOString().split("T")[0];

      if (dailyMap.has(dateStr)) {
        const entry = dailyMap.get(dateStr)!;
        const duration = Math.max(0, Math.floor((actEndMs - actStart.getTime()) / 1000));
        entry.seconds += duration;
        entry.count += 1;
      }
    }

    return Array.from(dailyMap.entries()).map(([date, data]) => {
      const hours = data.seconds / 3600;
      let intensity: 0 | 1 | 2 | 3 | 4 = 0;
      if (hours > 6) intensity = 4;
      else if (hours > 4) intensity = 3;
      else if (hours > 2) intensity = 2;
      else if (hours > 0) intensity = 1;

      return {
        date,
        tracked_seconds: data.seconds,
        tracked_hours: Math.round(hours * 10) / 10,
        intensity,
        count: data.count,
      };
    });
  },

  getAnalytics(
    range: "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "all" = "7d",
    customStart?: string,
    customEnd?: string
  ) {
    this.init();
    const now = new Date();
    const nowMs = now.getTime();

    let startMs = 0;
    let endMs = nowMs;

    if (range === "today") {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      startMs = today.getTime();
    } else if (range === "yesterday") {
      const yesterday = new Date(nowMs - 86400000);
      yesterday.setUTCHours(0, 0, 0, 0);
      startMs = yesterday.getTime();
      endMs = startMs + 86400000;
    } else if (range === "7d") {
      startMs = nowMs - 7 * 86400000;
    } else if (range === "30d") {
      startMs = nowMs - 30 * 86400000;
    } else if (range === "month") {
      const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      startMs = m.getTime();
    } else if (range === "year") {
      const y = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      startMs = y.getTime();
    } else if (range === "all") {
      startMs = 0;
    }

    if (customStart) startMs = new Date(customStart).getTime();
    if (customEnd) endMs = new Date(customEnd).getTime();

    const activities = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const categories = this.listCategories();

    const filtered = activities.filter((act) => {
      const s = new Date(act.start_time).getTime();
      const e = act.end_time ? new Date(act.end_time).getTime() : nowMs;
      return e >= startMs && s <= endMs;
    });

    let totalSeconds = 0;
    let longestSessionSeconds = 0;
    let longestSessionName = "None";
    const categoryMap = new Map<string, { name: string; color: string; seconds: number; count: number }>();
    const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
    const dailyTotals = new Map<string, number>();
    const activityFrequency = new Map<string, { count: number; seconds: number }>();

    for (const act of filtered) {
      const s = Math.max(startMs, new Date(act.start_time).getTime());
      const e = Math.min(endMs, act.end_time ? new Date(act.end_time).getTime() : nowMs);
      const duration = Math.max(0, Math.floor((e - s) / 1000));

      totalSeconds += duration;

      if (duration > longestSessionSeconds) {
        longestSessionSeconds = duration;
        longestSessionName = act.name;
      }

      const catId = act.category_id || "uncategorized";
      const cat = categories.find((c) => c.id === catId);
      if (!categoryMap.has(catId)) {
        categoryMap.set(catId, {
          name: cat ? cat.name : "Uncategorized",
          color: cat ? cat.color : "#94a3b8",
          seconds: 0,
          count: 0,
        });
      }
      const catData = categoryMap.get(catId)!;
      catData.seconds += duration;
      catData.count += 1;

      const day = new Date(act.start_time).getUTCDay();
      weekdayTotals[day] += duration;

      const dStr = new Date(act.start_time).toISOString().split("T")[0];
      dailyTotals.set(dStr, (dailyTotals.get(dStr) || 0) + duration);

      const actName = act.name.trim();
      if (!activityFrequency.has(actName)) {
        activityFrequency.set(actName, { count: 0, seconds: 0 });
      }
      const af = activityFrequency.get(actName)!;
      af.count += 1;
      af.seconds += duration;
    }

    const activeDaysCount = dailyTotals.size;
    const daysInRange = Math.max(1, Math.ceil((endMs - startMs) / 86400000));
    const avgTrackedHoursPerDay = Math.round((totalSeconds / 3600 / daysInRange) * 10) / 10;
    const avgSessionDurationMinutes = filtered.length > 0 ? Math.round(totalSeconds / filtered.length / 60) : 0;

    let bestDayDate = "None";
    let bestDaySeconds = 0;
    dailyTotals.forEach((sec, d) => {
      if (sec > bestDaySeconds) {
        bestDaySeconds = sec;
        bestDayDate = d;
      }
    });

    const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    let maxWeekdayIdx = 0;
    for (let i = 1; i < 7; i++) {
      if (weekdayTotals[i] > weekdayTotals[maxWeekdayIdx]) {
        maxWeekdayIdx = i;
      }
    }

    let mostTrackedCat = "None";
    let maxCatSec = 0;
    categoryMap.forEach((c) => {
      if (c.seconds > maxCatSec) {
        maxCatSec = c.seconds;
        mostTrackedCat = c.name;
      }
    });

    const topActivities = Array.from(activityFrequency.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        total_hours: Math.round((data.seconds / 3600) * 10) / 10,
      }))
      .sort((a, b) => b.total_hours - a.total_hours)
      .slice(0, 8);

    return {
      range,
      total_tracked_seconds: totalSeconds,
      total_tracked_hours: Math.round((totalSeconds / 3600) * 10) / 10,
      active_days_count: activeDaysCount,
      days_in_range: daysInRange,
      avg_tracked_hours_per_day: avgTrackedHoursPerDay,
      avg_session_duration_minutes: avgSessionDurationMinutes,
      longest_session: {
        name: longestSessionName,
        seconds: longestSessionSeconds,
        hours: Math.round((longestSessionSeconds / 3600) * 10) / 10,
      },
      best_day: {
        date: bestDayDate,
        seconds: bestDaySeconds,
        hours: Math.round((bestDaySeconds / 3600) * 10) / 10,
      },
      most_active_weekday: weekdayNames[maxWeekdayIdx],
      most_tracked_category: mostTrackedCat,
      category_distribution: Array.from(categoryMap.values())
        .filter((c) => c.seconds > 0)
        .map((c) => ({
          name: c.name,
          color: c.color,
          seconds: c.seconds,
          hours: Math.round((c.seconds / 3600) * 10) / 10,
          percentage: totalSeconds > 0 ? Math.round((c.seconds / totalSeconds) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.seconds - a.seconds),
      top_activities: topActivities,
      weekday_distribution: weekdayNames.map((name, i) => ({
        day: name.substring(0, 3),
        hours: Math.round((weekdayTotals[i] / 3600) * 10) / 10,
      })),
    };
  },

  exportData(format: "json" | "csv" = "json"): void {
    const { profile, settings } = this.getProfile();
    const categories = this.listCategories();
    const activities = getItem<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const journals = this.listJournals();

    if (format === "csv") {
      const headers = [
        "Activity ID",
        "Activity Name",
        "Category",
        "Start Time (UTC)",
        "End Time (UTC)",
        "Duration (Seconds)",
        "Duration (Formatted)",
        "Description",
      ];

      const rows = activities.map((act) => {
        const cat = categories.find((c) => c.id === act.category_id);
        const s = new Date(act.start_time).getTime();
        const e = act.end_time ? new Date(act.end_time).getTime() : Date.now();
        const durSec = Math.max(0, Math.floor((e - s) / 1000));
        const durFormatted = `${Math.floor(durSec / 3600)}h ${Math.floor((durSec % 3600) / 60)}m ${durSec % 60}s`;
        const escapeCsv = (str: string | null | undefined) => {
          if (!str) return '""';
          return `"${str.replace(/"/g, '""')}"`;
        };

        return [
          escapeCsv(act.id),
          escapeCsv(act.name),
          escapeCsv(cat ? cat.name : "Uncategorized"),
          escapeCsv(act.start_time),
          escapeCsv(act.end_time || "Running"),
          durSec,
          escapeCsv(durFormatted),
          escapeCsv(act.description || ""),
        ].join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `lifeline-export-${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const payload = {
      exported_at: new Date().toISOString(),
      project_settings: settings,
      user_profile: profile,
      categories,
      activities_count: activities.length,
      activities,
      daily_journals: journals,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `lifeline-backup-${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};
