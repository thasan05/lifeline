import test from "node:test";
import assert from "node:assert/strict";
import {
  getDb,
  getProfile,
  updateProfile,
  listCategories,
  createCategory,
  startActivity,
  stopActiveActivity,
  switchActivity,
  getActiveActivity,
  listActivities,
  createManualActivity,
  updateActivity,
  deleteActivity,
  getDashboardMetrics,
  getAnalytics,
  saveJournal,
  getJournalForDate,
} from "../src/lib/db/sqlite";
import { calculateProjectAge, formatDuration } from "../src/lib/utils";
import { parseNaturalLanguageActivity } from "../src/lib/nlpParser";
import { detectTimeGaps } from "../src/lib/gapDetector";

// Helper to clean database before testing
const db = getDb();
db.exec("DELETE FROM activities; DELETE FROM daily_journals;");

test("LIFELINE Test Suite: Core Invariants & Tracking Engine", async (t) => {
  await t.test("1. Project Age chronometer calculation", () => {
    const initDate = new Date(Date.now() - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000).toISOString();
    const age = calculateProjectAge(initDate);
    assert.equal(age.days, 2);
    assert.equal(age.hours, 3);
    assert.equal(age.minutes, 4);
    assert.equal(age.seconds, 5);
  });

  await t.test("2. Format duration utilities", () => {
    assert.equal(formatDuration(3665, { compact: true }), "1h 1m");
    assert.equal(formatDuration(45, { compact: true }), "45s");
    assert.equal(formatDuration(3665, { includeSeconds: true }), "01:01:05");
  });

  await t.test("3. Profile and permanent initialization timestamp", () => {
    const { profile, settings } = getProfile("default-user");
    assert.ok(profile);
    assert.ok(settings);
    assert.ok(settings.initialized_at);
    assert.equal(profile.timezone, "Asia/Dhaka");

    // Updating profile preserves original initialized_at
    const updated = updateProfile("default-user", { display_name: "Tanvir Tested" });
    assert.equal(updated.profile.display_name, "Tanvir Tested");
    assert.equal(updated.settings.initialized_at, settings.initialized_at);
  });

  await t.test("4. Starting an activity persists running state", () => {
    const act = startActivity("default-user", "Deep Work Code", "cat-coding");
    assert.ok(act.id);
    assert.equal(act.name, "Deep Work Code");
    assert.equal(act.end_time, null);

    const currentActive = getActiveActivity("default-user");
    assert.ok(currentActive);
    assert.equal(currentActive.id, act.id);
  });

  await t.test("5. Invariant: Multiple active activities are strictly prevented", () => {
    assert.throws(
      () => {
        startActivity("default-user", "Another Simultaneous Activity");
      },
      {
        message: /already running/,
      }
    );
  });

  await t.test("6. Atomic activity switching closes previous and starts next at same moment", () => {
    const { previous, current } = switchActivity("default-user", "University Lecture", "cat-university");
    assert.ok(previous);
    assert.equal(previous.name, "Deep Work Code");
    assert.ok(previous.end_time);

    assert.ok(current);
    assert.equal(current.name, "University Lecture");
    assert.equal(current.end_time, null);

    // Verify only one active in database
    const active = getActiveActivity("default-user");
    assert.ok(active);
    assert.equal(active.id, current.id);
  });

  await t.test("7. Stopping active activity sets end_time", () => {
    const stopped = stopActiveActivity("default-user");
    assert.ok(stopped);
    assert.ok(stopped.end_time);

    const activeAfterStop = getActiveActivity("default-user");
    assert.equal(activeAfterStop, null);
  });

  await t.test("8. Manual historical activity entries and validations", () => {
    const now = Date.now();
    const startTime = new Date(now - 7200000).toISOString();
    const endTime = new Date(now - 3600000).toISOString();

    const manual = createManualActivity("default-user", {
      name: "Historical Research",
      categoryId: "cat-coding",
      description: "Read documentation",
      startTime,
      endTime,
    });

    assert.ok(manual.id);
    assert.equal(manual.duration_seconds, 3600);

    // Negative duration should throw
    assert.throws(() => {
      createManualActivity("default-user", {
        name: "Invalid Timeline",
        startTime: endTime,
        endTime: startTime,
      });
    });
  });

  await t.test("9. Historical edits and updates", () => {
    const list = listActivities("default-user", { search: "Historical Research" });
    assert.ok(list.activities.length > 0);
    const target = list.activities[0];

    const updated = updateActivity(target.id, "default-user", {
      name: "Historical Research Updated",
    });
    assert.equal(updated.name, "Historical Research Updated");
  });

  await t.test("10. Activities crossing midnight calculation", () => {
    const midnightStart = new Date("2026-11-22T23:30:00Z").toISOString();
    const midnightEnd = new Date("2026-11-23T01:30:00Z").toISOString();

    const crossAct = createManualActivity("default-user", {
      name: "Midnight Coding Session",
      categoryId: "cat-coding",
      startTime: midnightStart,
      endTime: midnightEnd,
    });

    assert.equal(crossAct.duration_seconds, 7200); // exactly 2 hours
  });

  await t.test("11. Dashboard aggregations and 24-hour timeline", () => {
    const metrics = getDashboardMetrics("default-user", "Asia/Dhaka");
    assert.ok(metrics.project_age);
    assert.ok(metrics.time_stats);
    assert.ok(Array.isArray(metrics.today_timeline));
    assert.ok(Array.isArray(metrics.category_distribution));
    assert.ok(Array.isArray(metrics.weekly_overview));
    assert.equal(metrics.weekly_overview.length, 7);
  });

  await t.test("12. Historical analytics engine calculations", () => {
    const analytics = getAnalytics("default-user", "7d");
    assert.ok(analytics);
    assert.ok(typeof analytics.total_tracked_hours === "number");
    assert.ok(typeof analytics.avg_tracked_hours_per_day === "number");
    assert.ok(analytics.most_active_weekday);
  });

  await t.test("13. Daily journal independence and persistence", () => {
    const journal = saveJournal("default-user", {
      journalDate: "2026-11-23",
      accomplishments: "Completed LIFELINE engine",
      learnings: "Native SQLite synchronous API",
      improvements: "None",
      notes: "Solid work",
    });

    assert.ok(journal);
    assert.equal(journal.journal_date, "2026-11-23");
    assert.equal(journal.accomplishments, "Completed LIFELINE engine");

    const fetched = getJournalForDate("2026-11-23", "default-user");
    assert.ok(fetched);
    assert.equal(fetched.accomplishments, "Completed LIFELINE engine");
  });

  await t.test("14. Natural language activity parser", () => {
    const parsed = parseNaturalLanguageActivity("Studied algorithms from 9 AM to 11 AM");
    assert.ok(parsed);
    assert.equal(parsed.name, "Studied algorithms");
    assert.equal(parsed.durationMinutes, 120);

    const parsedFor = parseNaturalLanguageActivity("Gym for 90 minutes");
    assert.ok(parsedFor);
    assert.equal(parsedFor.name, "Gym");
    assert.equal(parsedFor.durationMinutes, 90);
  });

  await t.test("15. Smart time-gap detector", () => {
    const startIso = "2026-11-23T08:00:00Z";
    const endIso = "2026-11-23T18:00:00Z";
    const dummyActs = [
      {
        id: "1",
        user_id: "default-user",
        category_id: null,
        name: "Morning Work",
        description: null,
        start_time: "2026-11-23T09:00:00Z",
        end_time: "2026-11-23T11:00:00Z",
        created_at: "",
        updated_at: "",
      },
      {
        id: "2",
        user_id: "default-user",
        category_id: null,
        name: "Afternoon Work",
        description: null,
        start_time: "2026-11-23T13:00:00Z",
        end_time: "2026-11-23T15:00:00Z",
        created_at: "",
        updated_at: "",
      },
    ];

    const gaps = detectTimeGaps(dummyActs, startIso, endIso, 30);
    assert.ok(gaps.length >= 2);
    // Gap 1: 08:00 to 09:00 (60 mins)
    assert.equal(gaps[0].durationMinutes, 60);
    // Gap 2: 11:00 to 13:00 (120 mins)
    assert.equal(gaps[1].durationMinutes, 120);
  });
});
