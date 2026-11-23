# LIFELINE — Agent & System Architecture Guide

> **Tagline:** “Your time. Your life. Visualized.”  
> **Repository:** LIFELINE Personal Time Intelligence & Life Analytics Platform

---

## 1. Core Mission & Philosophy

LIFELINE is a personal time-tracking and life analytics platform built for an individual to record their daily activities, understand how their time is distributed, and build a permanent visual history of their life.

### The Four Cardinal Time Metrics
The application strictly distinguishes between these four concepts:
1. **Project Age**: Total elapsed duration since the first-time initialization timestamp (`initialized_at`). This is the project's lifespan, continuously running independent of whether the user is online or actively tracking.
2. **Tracked Time**: The sum of durations of all closed activities recorded in the database plus any elapsed portion of the active activity.
3. **Untracked Time**: Real elapsed time that has passed but has not been assigned to any recorded activity.
4. **Active Time**: Duration of the currently running activity (`Date.now() - start_time`).

*Critical Invariant:* Never confuse or conflate these four metrics.

---

## 2. Technical Stack & Standards

- **Framework:** Next.js (App Router, React 19 / 18, TypeScript, Server Components + Client Islands).
- **Styling:** Tailwind CSS with semantic CSS variables, Dark Mode default, Precision High-Tech / Obsidian aesthetic.
- **Database & Persistence:**
  - Production: Supabase PostgreSQL with Row Level Security (RLS) policies and partial unique index constraints.
  - Server Persistence Engine: Native Node.js `node:sqlite` persistent database engine for zero-friction local development with identical relational schema and atomic transactions when Supabase credentials are not yet injected.
- **Data Visualizations:** Recharts & custom SVG visualizers (24-hour day proportional timeline, year/month GitHub-style heatmap, category donut chart with drill-down, weekly comparison bar chart).
- **Icons & Motion:** Lucide React (vector only, no emojis as UI icons), Framer Motion.
- **Timezone:** Default `Asia/Dhaka`, configurable per profile, full UTC persistence internally with localized display.

---

## 3. Database Schema Overview

```sql
-- Profiles
profiles (id, display_name, timezone, theme, created_at)

-- Project Settings
project_settings (user_id, initialized_at, week_start, time_format)

-- Categories
categories (id, user_id, name, color, icon, created_at)

-- Activities
activities (id, user_id, category_id, name, description, start_time, end_time, created_at, updated_at)

-- Partial Unique Index (Enforces Single Active Activity at Database Level)
CREATE UNIQUE INDEX one_active_activity_per_user ON activities (user_id) WHERE end_time IS NULL;

-- Daily Journals
daily_journals (id, user_id, journal_date, accomplishments, learnings, improvements, notes, created_at, updated_at)
```

---

## 4. Design Guidelines & Anti-Slop Enforcement

- **Palette:** Deep obsidian `#07080a`, dark surface `#0e1015`, elevated card `#13161f`, hairline borders `rgba(255, 255, 255, 0.08)`.
- **Accents:** Emerald `#10b981` (active state), Cyan `#06b6d4`, Amber `#f59e0b`, Violet `#8b5cf6`, Rose `#f43f5e`.
- **Absolute Bans:** No purple-to-cyan linear gradients, no cookie-cutter 3-card grids, no emoji UI icons, no fake counters or ungrounded statistics.
- **Timers:** Always calculate live elapsed duration via timestamp subtraction (`Date.now() - new Date(start_time).getTime()`), never by repeatedly incrementing a JavaScript variable by 1 second.
