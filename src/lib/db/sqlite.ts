import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import {
  Profile,
  ProjectSettings,
  Category,
  Activity,
  DailyJournal,
  DashboardMetrics,
  TimelineBlock,
  HeatmapItem,
} from "../types";

const DB_PATH = path.join(process.cwd(), "lifeline.db");

// Singleton connection
let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    initSchema(dbInstance);
  }
  return dbInstance;
}

// Helper for type-safe queries with Node's DatabaseSync
function getOne<T>(sql: string, ...params: any[]): T | null {
  const db = getDb();
  const res = db.prepare(sql).get(...params);
  return (res ?? null) as unknown as T | null;
}

function getAll<T>(sql: string, ...params: any[]): T[] {
  const db = getDb();
  const res = db.prepare(sql).all(...params);
  return res as unknown as T[];
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL DEFAULT 'Lifeline Explorer',
      timezone TEXT NOT NULL DEFAULT 'Asia/Dhaka',
      theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light', 'system')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_settings (
      user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      initialized_at TEXT NOT NULL,
      week_start TEXT NOT NULL DEFAULT 'monday' CHECK (week_start IN ('monday', 'sunday')),
      time_format TEXT NOT NULL DEFAULT '24h' CHECK (time_format IN ('12h', '24h')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'Folder',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_categories_user ON categories (user_id);

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      description TEXT,
      start_time TEXT NOT NULL,
      end_time TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_activities_user_dates ON activities (user_id, start_time DESC);
    CREATE INDEX IF NOT EXISTS idx_activities_category ON activities (category_id);

    -- Enforce at most ONE active activity (end_time IS NULL) per user
    CREATE UNIQUE INDEX IF NOT EXISTS one_active_activity_per_user 
      ON activities (user_id) 
      WHERE end_time IS NULL;

    CREATE TABLE IF NOT EXISTS daily_journals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      journal_date TEXT NOT NULL,
      accomplishments TEXT,
      learnings TEXT,
      improvements TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, journal_date)
    );

    CREATE INDEX IF NOT EXISTS idx_daily_journals_user_date ON daily_journals (user_id, journal_date DESC);
  `);

  // Default User initialization if none exists
  const countRow = getOne<{ count: number }>("SELECT COUNT(*) as count FROM profiles");
  if (!countRow || countRow.count === 0) {
    const defaultUserId = "default-user";
    const now = new Date().toISOString();

    db.exec(`
      INSERT INTO profiles (id, display_name, timezone, theme, created_at, updated_at)
      VALUES ('${defaultUserId}', 'Tanvir', 'Asia/Dhaka', 'dark', '${now}', '${now}');

      INSERT INTO project_settings (user_id, initialized_at, week_start, time_format, created_at)
      VALUES ('${defaultUserId}', '${now}', 'monday', '24h', '${now}');
    `);

    // Seed default categories requested by prompt
    const defaultCategories = [
      { id: "cat-coding", name: "Coding", color: "#10b981", icon: "Code" },
      { id: "cat-university", name: "University", color: "#06b6d4", icon: "GraduationCap" },
      { id: "cat-lcb", name: "LCB Work", color: "#8b5cf6", icon: "Briefcase" },
      { id: "cat-sleep", name: "Sleep", color: "#6366f1", icon: "Moon" },
      { id: "cat-exercise", name: "Exercise", color: "#f43f5e", icon: "Dumbbell" },
      { id: "cat-deepwork", name: "Deep Work", color: "#3b82f6", icon: "Brain" },
      { id: "cat-leisure", name: "Leisure", color: "#f59e0b", icon: "Coffee" },
    ];

    const insertCat = db.prepare(`
      INSERT INTO categories (id, user_id, name, color, icon, is_default, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);

    for (const cat of defaultCategories) {
      insertCat.run(cat.id, defaultUserId, cat.name, cat.color, cat.icon, now);
    }
  }
}

// -----------------------------------------------------------------------------
// PROFILE & SETTINGS
// -----------------------------------------------------------------------------

export function getProfile(userId = "default-user"): { profile: Profile; settings: ProjectSettings } {
  const profile = getOne<Profile>("SELECT * FROM profiles WHERE id = ?", userId);
  const settings = getOne<ProjectSettings>("SELECT * FROM project_settings WHERE user_id = ?", userId);
  return { profile: profile!, settings: settings! };
}

export function updateProfile(
  userId = "default-user",
  data: Partial<Pick<Profile, "display_name" | "timezone" | "theme">> &
    Partial<Pick<ProjectSettings, "week_start" | "time_format">>
): { profile: Profile; settings: ProjectSettings } {
  const db = getDb();
  const now = new Date().toISOString();

  if (data.display_name || data.timezone || data.theme) {
    const current = getOne<Profile>("SELECT * FROM profiles WHERE id = ?", userId);
    if (current) {
      db.prepare(`
        UPDATE profiles 
        SET display_name = ?, timezone = ?, theme = ?, updated_at = ?
        WHERE id = ?
      `).run(
        data.display_name ?? current.display_name,
        data.timezone ?? current.timezone,
        data.theme ?? current.theme,
        now,
        userId
      );
    }
  }

  if (data.week_start || data.time_format) {
    const currentSettings = getOne<ProjectSettings>("SELECT * FROM project_settings WHERE user_id = ?", userId);
    if (currentSettings) {
      db.prepare(`
        UPDATE project_settings 
        SET week_start = ?, time_format = ?
        WHERE user_id = ?
      `).run(
        data.week_start ?? currentSettings.week_start,
        data.time_format ?? currentSettings.time_format,
        userId
      );
    }
  }

  return getProfile(userId);
}

// -----------------------------------------------------------------------------
// CATEGORIES
// -----------------------------------------------------------------------------

export function listCategories(userId = "default-user"): Category[] {
  return getAll<Category>(
    "SELECT * FROM categories WHERE user_id = ? ORDER BY is_default DESC, name ASC",
    userId
  );
}

export function createCategory(
  userId = "default-user",
  name: string,
  color: string,
  icon = "Folder"
): Category {
  const db = getDb();
  const id = `cat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO categories (id, user_id, name, color, icon, is_default, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(id, userId, name.trim(), color, icon, now);

  return getOne<Category>("SELECT * FROM categories WHERE id = ?", id)!;
}

export function updateCategory(
  id: string,
  userId = "default-user",
  updates: { name?: string; color?: string; icon?: string }
): Category {
  const db = getDb();
  const current = getOne<Category>("SELECT * FROM categories WHERE id = ? AND user_id = ?", id, userId);
  if (!current) throw new Error("Category not found");

  db.prepare(`
    UPDATE categories
    SET name = ?, color = ?, icon = ?
    WHERE id = ? AND user_id = ?
  `).run(
    updates.name?.trim() ?? current.name,
    updates.color ?? current.color,
    updates.icon ?? current.icon,
    id,
    userId
  );

  return getOne<Category>("SELECT * FROM categories WHERE id = ?", id)!;
}

export function deleteCategory(id: string, userId = "default-user"): void {
  const db = getDb();
  db.prepare("DELETE FROM categories WHERE id = ? AND user_id = ?").run(id, userId);
}

// -----------------------------------------------------------------------------
// ACTIVITIES & TRACKING ENGINE
// -----------------------------------------------------------------------------

export function getActiveActivity(userId = "default-user"): Activity | null {
  const row = getOne<any>(`
    SELECT a.*, c.name as category_name, c.color as category_color, c.icon as category_icon
    FROM activities a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.user_id = ? AND a.end_time IS NULL
    ORDER BY a.start_time DESC
    LIMIT 1
  `, userId);

  if (!row) return null;

  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    name: row.name,
    description: row.description,
    start_time: row.start_time,
    end_time: row.end_time,
    created_at: row.created_at,
    updated_at: row.updated_at,
    category: row.category_id
      ? {
          id: row.category_id,
          user_id: row.user_id,
          name: row.category_name,
          color: row.category_color,
          icon: row.category_icon,
          is_default: false,
          created_at: "",
        }
      : null,
    duration_seconds: row.end_time
      ? Math.max(0, Math.floor((new Date(row.end_time).getTime() - new Date(row.start_time).getTime()) / 1000))
      : Math.max(0, Math.floor((Date.now() - new Date(row.start_time).getTime()) / 1000)),
  };
}

export function startActivity(
  userId = "default-user",
  name: string,
  categoryId?: string | null,
  description?: string | null,
  customStartTime?: string
): Activity {
  const db = getDb();
  const startTime = customStartTime || new Date().toISOString();
  const now = new Date().toISOString();
  const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  // Enforce one active activity
  const active = getActiveActivity(userId);
  if (active) {
    throw new Error(`Another activity "${active.name}" is already running. Stop or switch it.`);
  }

  db.prepare(`
    INSERT INTO activities (id, user_id, category_id, name, description, start_time, end_time, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
  `).run(id, userId, categoryId || null, name.trim(), description || null, startTime, now, now);

  return getActiveActivity(userId)!;
}

export function stopActiveActivity(
  userId = "default-user",
  customEndTime?: string
): Activity | null {
  const db = getDb();
  const active = getActiveActivity(userId);
  if (!active) return null;

  const endTime = customEndTime || new Date().toISOString();
  const now = new Date().toISOString();

  // Validate end_time >= start_time
  const startMs = new Date(active.start_time).getTime();
  const endMs = new Date(endTime).getTime();
  const validEndTime = endMs < startMs ? active.start_time : endTime;

  db.prepare(`
    UPDATE activities
    SET end_time = ?, updated_at = ?
    WHERE id = ? AND user_id = ?
  `).run(validEndTime, now, active.id, userId);

  return getActivityById(active.id, userId);
}

export function switchActivity(
  userId = "default-user",
  newActivityName: string,
  categoryId?: string | null,
  description?: string | null
): { previous: Activity | null; current: Activity } {
  const db = getDb();
  const switchTimestamp = new Date().toISOString();
  const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  db.exec("BEGIN IMMEDIATE;");
  try {
    let previous: Activity | null = null;
    const active = getOne<Activity>("SELECT * FROM activities WHERE user_id = ? AND end_time IS NULL", userId);

    if (active) {
      db.prepare(`
        UPDATE activities 
        SET end_time = ?, updated_at = ?
        WHERE id = ?
      `).run(switchTimestamp, switchTimestamp, active.id);
      previous = {
        ...active,
        end_time: switchTimestamp,
        updated_at: switchTimestamp,
      };
    }

    db.prepare(`
      INSERT INTO activities (id, user_id, category_id, name, description, start_time, end_time, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
    `).run(id, userId, categoryId || null, newActivityName.trim(), description || null, switchTimestamp, switchTimestamp, switchTimestamp);

    db.exec("COMMIT;");
    const current = getActiveActivity(userId)!;
    return { previous, current };
  } catch (error) {
    db.exec("ROLLBACK;");
    throw error;
  }
}

export function getActivityById(id: string, userId = "default-user"): Activity | null {
  const row = getOne<any>(`
    SELECT a.*, c.name as category_name, c.color as category_color, c.icon as category_icon
    FROM activities a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.id = ? AND a.user_id = ?
  `, id, userId);

  if (!row) return null;

  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    name: row.name,
    description: row.description,
    start_time: row.start_time,
    end_time: row.end_time,
    created_at: row.created_at,
    updated_at: row.updated_at,
    category: row.category_id
      ? {
          id: row.category_id,
          user_id: row.user_id,
          name: row.category_name,
          color: row.category_color,
          icon: row.category_icon,
          is_default: false,
          created_at: "",
        }
      : null,
    duration_seconds: row.end_time
      ? Math.max(0, Math.floor((new Date(row.end_time).getTime() - new Date(row.start_time).getTime()) / 1000))
      : Math.max(0, Math.floor((Date.now() - new Date(row.start_time).getTime()) / 1000)),
  };
}

export function listActivities(
  userId = "default-user",
  options: {
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
): { activities: Activity[]; totalCount: number } {
  let whereClauses = ["a.user_id = ?"];
  let params: any[] = [userId];

  if (options.startDate) {
    whereClauses.push("a.start_time >= ?");
    params.push(options.startDate);
  }
  if (options.endDate) {
    whereClauses.push("a.start_time <= ?");
    params.push(options.endDate);
  }
  if (options.categoryId) {
    whereClauses.push("a.category_id = ?");
    params.push(options.categoryId);
  }
  if (options.search) {
    whereClauses.push("(a.name LIKE ? OR a.description LIKE ?)");
    params.push(`%${options.search}%`, `%${options.search}%`);
  }

  const whereStr = whereClauses.join(" AND ");

  const countRow = getOne<{ total: number }>(`
    SELECT COUNT(*) as total 
    FROM activities a 
    WHERE ${whereStr}
  `, ...params);

  const limit = options.limit ?? 100;
  const offset = options.offset ?? 0;

  const rows = getAll<any>(`
    SELECT a.*, c.name as category_name, c.color as category_color, c.icon as category_icon
    FROM activities a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE ${whereStr}
    ORDER BY a.start_time DESC
    LIMIT ? OFFSET ?
  `, ...params, limit, offset);

  const activities = rows.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    name: row.name,
    description: row.description,
    start_time: row.start_time,
    end_time: row.end_time,
    created_at: row.created_at,
    updated_at: row.updated_at,
    category: row.category_id
      ? {
          id: row.category_id,
          user_id: row.user_id,
          name: row.category_name,
          color: row.category_color,
          icon: row.category_icon,
          is_default: false,
          created_at: "",
        }
      : null,
    duration_seconds: row.end_time
      ? Math.max(0, Math.floor((new Date(row.end_time).getTime() - new Date(row.start_time).getTime()) / 1000))
      : Math.max(0, Math.floor((Date.now() - new Date(row.start_time).getTime()) / 1000)),
  }));

  return { activities, totalCount: countRow?.total ?? 0 };
}

export function createManualActivity(
  userId = "default-user",
  data: {
    name: string;
    categoryId?: string | null;
    description?: string | null;
    startTime: string;
    endTime: string;
  }
): Activity {
  const db = getDb();
  const id = `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  // Validate start < end
  const startMs = new Date(data.startTime).getTime();
  const endMs = new Date(data.endTime).getTime();
  if (endMs <= startMs) {
    throw new Error("End time must be after start time");
  }

  db.prepare(`
    INSERT INTO activities (id, user_id, category_id, name, description, start_time, end_time, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    data.categoryId || null,
    data.name.trim(),
    data.description || null,
    data.startTime,
    data.endTime,
    now,
    now
  );

  return getActivityById(id, userId)!;
}

export function updateActivity(
  id: string,
  userId = "default-user",
  data: {
    name?: string;
    categoryId?: string | null;
    description?: string | null;
    startTime?: string;
    endTime?: string | null;
  }
): Activity {
  const db = getDb();
  const current = getActivityById(id, userId);
  if (!current) throw new Error("Activity not found");

  const now = new Date().toISOString();
  const name = data.name !== undefined ? data.name.trim() : current.name;
  const categoryId = data.categoryId !== undefined ? data.categoryId : current.category_id;
  const description = data.description !== undefined ? data.description : current.description;
  const startTime = data.startTime || current.start_time;
  const endTime = data.endTime !== undefined ? data.endTime : current.end_time;

  if (endTime && new Date(endTime).getTime() <= new Date(startTime).getTime()) {
    throw new Error("End time must be after start time");
  }

  db.prepare(`
    UPDATE activities
    SET name = ?, category_id = ?, description = ?, start_time = ?, end_time = ?, updated_at = ?
    WHERE id = ? AND user_id = ?
  `).run(name, categoryId || null, description || null, startTime, endTime || null, now, id, userId);

  return getActivityById(id, userId)!;
}

export function deleteActivity(id: string, userId = "default-user"): void {
  const db = getDb();
  db.prepare("DELETE FROM activities WHERE id = ? AND user_id = ?").run(id, userId);
}

// -----------------------------------------------------------------------------
// DAILY JOURNAL
// -----------------------------------------------------------------------------

export function getJournalForDate(dateStr: string, userId = "default-user"): DailyJournal | null {
  return getOne<DailyJournal>(
    "SELECT * FROM daily_journals WHERE user_id = ? AND journal_date = ?",
    userId,
    dateStr
  );
}

export function saveJournal(
  userId = "default-user",
  data: {
    journalDate: string; // YYYY-MM-DD
    accomplishments?: string;
    learnings?: string;
    improvements?: string;
    notes?: string;
  }
): DailyJournal {
  const db = getDb();
  const now = new Date().toISOString();
  const id = `jrn-${data.journalDate}`;

  db.prepare(`
    INSERT INTO daily_journals (id, user_id, journal_date, accomplishments, learnings, improvements, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, journal_date) DO UPDATE SET
      accomplishments = excluded.accomplishments,
      learnings = excluded.learnings,
      improvements = excluded.improvements,
      notes = excluded.notes,
      updated_at = excluded.updated_at
  `).run(
    id,
    userId,
    data.journalDate,
    data.accomplishments || null,
    data.learnings || null,
    data.improvements || null,
    data.notes || null,
    now,
    now
  );

  return getJournalForDate(data.journalDate, userId)!;
}

export function listJournals(userId = "default-user", limit = 30): DailyJournal[] {
  return getAll<DailyJournal>(
    "SELECT * FROM daily_journals WHERE user_id = ? ORDER BY journal_date DESC LIMIT ?",
    userId,
    limit
  );
}

// -----------------------------------------------------------------------------
// DASHBOARD AGGREGATIONS & METRICS
// -----------------------------------------------------------------------------

export function getDashboardMetrics(userId = "default-user", userTimezone = "Asia/Dhaka"): DashboardMetrics {
  const { settings } = getProfile(userId);
  const now = new Date();
  const nowMs = now.getTime();

  // Project age calculation
  const initDate = new Date(settings.initialized_at);
  const totalAgeSeconds = Math.max(0, Math.floor((nowMs - initDate.getTime()) / 1000));
  const days = Math.floor(totalAgeSeconds / 86400);
  const hours = Math.floor((totalAgeSeconds % 86400) / 3600);
  const minutes = Math.floor((totalAgeSeconds % 3600) / 60);
  const seconds = totalAgeSeconds % 60;

  // Active activity
  const activeActivity = getActiveActivity(userId);
  const activeDurationSeconds = activeActivity
    ? Math.max(0, Math.floor((nowMs - new Date(activeActivity.start_time).getTime()) / 1000))
    : 0;

  // Today's local start and end in UTC
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: userTimezone }).format(now);
  const todayStartUtc = new Date(`${todayStr}T00:00:00Z`);

  // Week start: Monday = 0
  const dayOfWeek = (now.getUTCDay() + 6) % 7;
  const weekStartUtc = new Date(nowMs - dayOfWeek * 86400000);
  weekStartUtc.setUTCHours(0, 0, 0, 0);

  // Month start
  const monthStartUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  // 1. Total Tracked Time
  const allActivities = getAll<any>(`
    SELECT a.*, c.name as category_name, c.color as category_color
    FROM activities a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.user_id = ?
  `, userId);

  let totalTrackedSeconds = 0;
  let todayTrackedSeconds = 0;
  let thisWeekTrackedSeconds = 0;
  let thisMonthTrackedSeconds = 0;

  // Category totals for distribution
  const categoryMap = new Map<string, { id: string; name: string; color: string; totalSeconds: number; count: number }>();

  const categories = listCategories(userId);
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
    if (!categoryMap.has(catId)) {
      categoryMap.set(catId, {
        id: catId,
        name: act.category_name || "Uncategorized",
        color: act.category_color || "#94a3b8",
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
      category_name: act.category_name || "General",
      color: act.category_color || "#38bdf8",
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

  const recentActivities = listActivities(userId, { limit: 5 }).activities;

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
}

// -----------------------------------------------------------------------------
// HEATMAP (365 Days Activity History)
// -----------------------------------------------------------------------------

export function getHeatmapData(userId = "default-user", daysCount = 365): HeatmapItem[] {
  const now = new Date();
  const allActivities = getAll<any>("SELECT start_time, end_time FROM activities WHERE user_id = ?", userId);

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
}

// -----------------------------------------------------------------------------
// HISTORICAL ANALYTICS ENGINE
// -----------------------------------------------------------------------------

export function getAnalytics(
  userId = "default-user",
  range: "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "all" = "7d",
  customStart?: string,
  customEnd?: string
) {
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

  const activities = getAll<any>(`
    SELECT a.*, c.name as category_name, c.color as category_color
    FROM activities a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.user_id = ?
    ORDER BY a.start_time ASC
  `, userId);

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
    if (!categoryMap.has(catId)) {
      categoryMap.set(catId, {
        name: act.category_name || "Uncategorized",
        color: act.category_color || "#94a3b8",
        seconds: 0,
        count: 0,
      });
    }
    const cat = categoryMap.get(catId)!;
    cat.seconds += duration;
    cat.count += 1;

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
}
