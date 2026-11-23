export interface Profile {
  id: string;
  display_name: string;
  timezone: string;
  theme: "dark" | "light" | "system";
  created_at: string;
  updated_at: string;
}

export interface ProjectSettings {
  user_id: string;
  initialized_at: string;
  week_start: "monday" | "sunday";
  time_format: "12h" | "24h";
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  is_default: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  start_time: string; // ISO UTC
  end_time: string | null; // ISO UTC, null if currently active
  created_at: string;
  updated_at: string;
  // Hydrated category fields for convenience
  category?: Category | null;
  duration_seconds?: number; // Calculated helper
}

export interface DailyJournal {
  id: string;
  user_id: string;
  journal_date: string; // YYYY-MM-DD
  accomplishments: string | null;
  learnings: string | null;
  improvements: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimelineBlock {
  id: string;
  name: string;
  category_id: string | null;
  category_name: string;
  color: string;
  start_time: string;
  end_time: string;
  start_minute_of_day: number; // 0 - 1439
  end_minute_of_day: number; // 1 - 1440
  duration_minutes: number;
  percentage_of_day: number;
  is_active: boolean;
  is_untracked?: boolean;
}

export interface DashboardMetrics {
  project_age: {
    initialized_at: string;
    total_seconds: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  };
  time_stats: {
    total_tracked_seconds: number;
    today_tracked_seconds: number;
    this_week_tracked_seconds: number;
    this_month_tracked_seconds: number;
    untracked_seconds_today: number;
    active_duration_seconds: number;
  };
  active_activity: Activity | null;
  category_distribution: {
    category_id: string;
    name: string;
    color: string;
    total_seconds: number;
    percentage: number;
    count: number;
  }[];
  today_timeline: TimelineBlock[];
  weekly_overview: {
    day_name: string;
    date: string;
    tracked_seconds: number;
    tracked_hours: number;
    is_today: boolean;
  }[];
  recent_activities: Activity[];
}

export interface HeatmapItem {
  date: string; // YYYY-MM-DD
  tracked_seconds: number;
  tracked_hours: number;
  intensity: 0 | 1 | 2 | 3 | 4; // GitHub style levels
  count: number;
}
