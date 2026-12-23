// The storage the published site uses, in Dhaka time (UTC+6), where the UTC day starts at 6 AM
process.env.TZ = "Asia/Dhaka";

import test, { beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { clientDb } from "../src/lib/clientDb";
import { localDateKey, startOfLocalDay } from "../src/lib/localDay";
import { parseNaturalLanguageActivity } from "../src/lib/nlpParser";

const store = new Map<string, string>();
Object.assign(globalThis, {
  window: {},
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  },
});

const at = (local: string) => new Date(`${local}:00+06:00`);
const add = (name: string, start: string, end: string) =>
  clientDb.createManualActivity({ name, startTime: at(start).toISOString(), endTime: at(end).toISOString() });
const setNow = (local: string) => mock.timers.setTime(at(local).getTime());

mock.timers.enable({ apis: ["Date"] });
beforeEach(() => {
  store.clear();
  setNow("2026-12-23T10:00"); // a Wednesday
});

test("today starts at local midnight", () => {
  add("Sleep", "2026-12-23T00:30", "2026-12-23T07:00");
  add("Study", "2026-12-23T09:00", "2026-12-23T10:00");

  const m = clientDb.getDashboardMetrics();
  assert.equal(m.time_stats.today_tracked_seconds, 7.5 * 3600);
  assert.equal(m.time_stats.untracked_seconds_today, 2.5 * 3600);
  assert.deepEqual(
    m.today_timeline.map((b) => [b.name, b.start_minute_of_day, b.end_minute_of_day]),
    [["Sleep", 30, 420], ["Study", 540, 600]]
  );
  assert.deepEqual(
    m.weekly_overview.map((d) => d.tracked_hours),
    [0, 0, 7.5, 0, 0, 0, 0]
  );
  assert.equal(m.weekly_overview[2].is_today, true);
  assert.deepEqual(
    clientDb.getHeatmapData(2).map((d) => [d.date, d.tracked_hours]),
    [["2026-12-22", 0], ["2026-12-23", 7.5]]
  );
});

test("work after midnight counts straight away", () => {
  add("Evening", "2026-12-23T20:00", "2026-12-23T21:00");
  add("Coding", "2026-12-24T01:00", "2026-12-24T03:00");
  setNow("2026-12-24T03:00");

  assert.equal(clientDb.getDashboardMetrics().time_stats.today_tracked_seconds, 2 * 3600);
  assert.equal(clientDb.getAnalytics("today").total_tracked_hours, 2);
  assert.equal(clientDb.getAnalytics("yesterday").total_tracked_hours, 1);
});

test("local day helpers", () => {
  assert.equal(localDateKey(at("2026-12-24T03:00")), "2026-12-24");
  assert.equal(startOfLocalDay(at("2026-12-24T03:00")).getTime(), at("2026-12-24T00:00").getTime());
  assert.equal(startOfLocalDay(at("2027-01-01T03:00"), -1).getTime(), at("2026-12-31T00:00").getTime());
});

test("quick entry over midnight", () => {
  const parse = (text: string, now: string) => {
    const p = parseNaturalLanguageActivity(text, at(now))!;
    return [p.startTime, p.endTime, p.durationMinutes];
  };
  const expected = (start: string, end: string, minutes: number) => [
    at(start).toISOString(), at(end).toISOString(), minutes,
  ];

  assert.deepEqual(parse("Slept from 11 PM to 7 AM", "2026-12-24T09:00"),
    expected("2026-12-23T23:00", "2026-12-24T07:00", 480));
  assert.deepEqual(parse("Coding from 22:00 to 02:00", "2026-12-23T21:00"),
    expected("2026-12-22T22:00", "2026-12-23T02:00", 240));
  assert.deepEqual(parse("Movie from 11 PM to 1 AM", "2026-12-23T00:30"),
    expected("2026-12-23T23:00", "2026-12-24T01:00", 120));
  assert.deepEqual(parse("Class from 9 to 5", "2026-12-23T18:00"),
    expected("2026-12-23T09:00", "2026-12-23T17:00", 480));
});
