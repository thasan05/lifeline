# LIFELINE

> **“Your time. Your life. Visualized.”**  
> A Personal Time Intelligence & Life Analytics Platform  
> **Live Demo:** [https://thasan05.github.io/lifeline/](https://thasan05.github.io/lifeline/)  
> **Repository:** [https://github.com/thasan05/lifeline](https://github.com/thasan05/lifeline)

LIFELINE is an uncompromising, production-quality personal time-tracking and life analytics platform. It allows an individual to record their daily activities, understand how their time is distributed, and build a permanent visual history of their life.

---

## 1. Product Philosophy & The Four Cardinal Time Metrics

LIFELINE strictly differentiates between four core time metrics:

1. **Project Age:** Total elapsed duration since the initial initialization timestamp (`initialized_at`). This is the permanent chronometer of the life archive. It continuously ticks independently of whether the user is online or tracking.
2. **Tracked Time:** The sum duration of all recorded activities in the database.
3. **Untracked Time:** Time that has passed today or in a given window without being allocated to any activity record.
4. **Active Time:** The live duration of the currently running activity (`Date.now() - start_time`).

*Critical Invariant:* Durations are calculated dynamically from actual stored timestamps (`start_time` and `end_time`), never by incrementing a fragile client-side counter.

---

## 2. Architecture & Technology Stack

- **Framework:** Next.js (App Router, React 19 / 18, TypeScript, Tailwind CSS)
- **Design System:** Precision High-Tech / Obsidian aesthetic (Linear, Vercel, Raycast-inspired)
- **Data Visualizations:** Recharts (Interactive Donut distribution, 7-day Monday–Sunday bar chart) & bespoke SVG visualizers (24-hour proportional day timeline, 365-day GitHub-style heatmap)
- **Haptics:** Web Audio API micro-interaction acoustics on activity start, stop, and switch
- **Iconography:** Lucide React (vector only; zero emoji as UI icons)
- **Database & Persistence:**
  - **Production:** Supabase PostgreSQL with Row Level Security (RLS) policies and partial unique index constraints (`one_active_activity_per_user`).
  - **Server Persistence Engine:** Native Node.js `node:sqlite` server-side database (`lifeline.db`) providing zero-config persistence, atomic transactions, and relational integrity.

---

## 3. Database Schema

All migrations are located in [`supabase/migrations/20261123_init_lifeline.sql`](supabase/migrations/20261123_init_lifeline.sql):

```sql
-- Profiles
profiles (id, display_name, timezone, theme, created_at, updated_at)

-- Project Settings (Permanent initialization timestamp)
project_settings (user_id, initialized_at, week_start, time_format, created_at)

-- Categories
categories (id, user_id, name, color, icon, is_default, created_at)

-- Activities
activities (id, user_id, category_id, name, description, start_time, end_time, created_at, updated_at)

-- Invariant: Exactly one active activity per user at database level
CREATE UNIQUE INDEX one_active_activity_per_user ON activities (user_id) WHERE end_time IS NULL;

-- Daily Journals
daily_journals (id, user_id, journal_date, accomplishments, learnings, improvements, notes, created_at, updated_at)
```

---

## 4. Key Features

- **Executive Telemetry Dashboard:** Live Project Age chronometer, 6-metric time statistics Bento, active activity controller, 24-hour day timeline, category donut with drill-down, weekly overview, and 365-day contribution heatmap.
- **Activity Cockpit & Presets:** One-click launch for presets ("University", "Coding", "LCB Work", "Sleep", "Exercise"), atomic switching (closes running activity and starts new activity in the exact same millisecond).
- **Natural Language Quick Entry:** Parses expressions like *"Studied algorithms from 9 AM to 11 AM"* or *"Gym for 1.5 hours"* into structured proposals with confirmation.
- **Smart Time-Gap Detection:** Automatically detects untracked gaps in daily records and presents one-click manual logging prompts (never fabricates data).
- **Chronological Timeline:** Reverse chronological ledger with date grouping, search, category filter, date picker, edit modal, and delete confirmation.
- **Retrospective Analytics:** Filter by Today, Yesterday, 7D, 30D, Month, Year, All Time, or Custom Date Range. Calculates averages, longest sessions, peak weekdays, and category proportions.
- **Daily Reflection Journal:** Independent daily reflection fields (*What did I accomplish today? What did I learn? What could I improve? General notes*).
- **Data Ownership & Export:** Export full activity archives to CSV (Spreadsheet) or JSON (Backup).

---

## 5. Getting Started

### Prerequisites
- Node.js 20+ (Node 22 or 26 recommended)
- npm or pnpm

### Quick Setup

```bash
# Clone and enter directory
cd BulletTanvir

# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Connecting Supabase (Optional for Cloud Deployment)
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Copy `supabase/migrations/20261123_init_lifeline.sql` into the Supabase SQL Editor and execute.
3. Add your credentials to `.env.local`:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
4. Restart your Next.js server. The application will detect Supabase and connect seamlessly.

---

## 6. Testing & Verification

Run the test suite:
```bash
npm test
```
