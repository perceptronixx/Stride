import assert from "node:assert/strict";
import test from "node:test";
import { levelTitle, progressFromXp } from "../lib/game.js";
import { computeAccountStats } from "./accountService.js";

test("computeAccountStats handles zero-data user without NaN or blank breakdowns", () => {
  const user = {
    _id: "u1",
    name: "Fresh Player",
    email: "fresh@example.com",
    timezone: "Asia/Kolkata",
    totalXp: 0,
    tasksCompleted: 0,
    onTimeCount: 0,
    p1Completed: 0,
    currentStreak: 0,
    longestStreak: 0,
    streakFreezes: 1,
    badges: [],
    createdAt: new Date("2026-12-08T00:00:00Z"),
  };

  const summary = computeAccountStats({
    user,
    tasks: [],
    xpEvents: [],
    season: { key: "2026-12", name: "December 2026 Season" },
    seasonScores: [],
    seasonRank: 1,
    friendsCount: 0,
    now: new Date("2026-12-08T10:00:00Z"),
  });

  assert.equal(summary.stats.totalXp, 0);
  assert.equal(summary.stats.level, 1);
  assert.equal(summary.stats.levelTitle, "Spark");
  assert.equal(summary.stats.onTimeRate, 0);
  assert.equal(summary.stats.avgTasksPerDay, 0);
  assert.equal(summary.streaks.totalActiveDays, 0);
  assert.equal(summary.streaks.heatmap.length, 84);
  assert.ok(summary.streaks.heatmap.every((c) => c.intensity === 0));
  assert.equal(summary.records.bestDay, null);
  assert.equal(summary.records.mostProductiveWeekday, null);
  assert.equal(summary.records.longestOnTimeChain, 0);
  assert.equal(summary.records.firstTaskDate, null);
  assert.ok(summary.badges.every((b) => b.earned === false));
});

test("computeAccountStats aggregates XP, records, 12-week heatmap boundaries, and timezone correctly", () => {
  // 2026-12-08T01:00:00Z is 2026-12-07 in America/New_York (UTC-5)
  const now = new Date("2026-12-08T01:00:00Z");
  const user = {
    _id: "u2",
    name: "Aria",
    username: "aria_strider",
    email: "aria@example.com",
    timezone: "America/New_York",
    totalXp: 270,
    tasksCompleted: 3,
    onTimeCount: 2,
    p1Completed: 1,
    currentStreak: 2,
    longestStreak: 5,
    streakFreezes: 1,
    badges: [{ key: "first_clear", earnedAt: new Date("2026-12-06T15:00:00Z") }],
    createdAt: new Date("2026-09-01T12:00:00Z"),
  };

  const tasks = [
    {
      priority: 1,
      status: "done",
      originalDate: "2026-12-06",
      completedDate: "2026-12-06",
      carryoverCount: 0,
      completedAt: new Date("2026-12-06T15:00:00Z"),
      xp: { base: 55, earned: 75, awarded: true },
    },
    {
      priority: 2,
      status: "done",
      originalDate: "2026-12-07",
      completedDate: "2026-12-07",
      carryoverCount: 0,
      completedAt: new Date("2026-12-07T18:00:00Z"),
      xp: { base: 40, earned: 60, awarded: true },
    },
    {
      priority: 3,
      status: "done",
      originalDate: "2026-12-05",
      completedDate: "2026-12-07",
      carryoverCount: 1,
      completedAt: new Date("2026-12-07T20:00:00Z"),
      xp: { base: 28, earned: 20, awarded: true },
    },
  ];

  // Include one event older than 84 days (2026-09-10) and events inside the 12-week window
  const xpEvents = [
    { date: "2026-09-10", amount: 90, reason: "complete" },
    { date: "2026-12-06", amount: 75, reason: "complete" },
    { date: "2026-12-07", amount: 105, reason: "complete" },
  ];

  const summary = computeAccountStats({
    user,
    tasks,
    xpEvents,
    season: { key: "2026-12", name: "December 2026 Season" },
    seasonScores: [{ seasonKey: "2026-12", xp: 180, tasksCompleted: 3 }],
    seasonRank: 2,
    friendsCount: 4,
    now,
  });

  const expectedProgress = progressFromXp(270);
  assert.equal(summary.stats.level, expectedProgress.level);
  assert.equal(summary.stats.levelTitle, levelTitle(expectedProgress.level));
  assert.equal(summary.stats.onTimeRate, 67);
  assert.equal(summary.xpBreakdown.onTimeBonusXp, 40);
  assert.equal(summary.xpBreakdown.otherXp, 115); // 270 - (75 + 60 + 20)
  assert.equal(summary.streaks.totalActiveDays, 3); // 09-10, 12-06, 12-07
  assert.equal(summary.streaks.heatmap[83].date, "2026-12-07"); // NY timezone today
  assert.equal(summary.records.bestDay.date, "2026-12-07");
  assert.equal(summary.records.bestDay.xp, 105);
  assert.equal(summary.records.mostProductiveWeekday.weekday, "Monday"); // 2026-12-07 is Monday
  assert.equal(summary.records.longestOnTimeChain, 2); // 12-06 and first 12-07 were consecutive on-time
  assert.equal(summary.arenaAndFriends.currentRank, 2);
  assert.equal(summary.arenaAndFriends.friendsCount, 4);

  const firstClear = summary.badges.find((b) => b.key === "first_clear");
  assert.equal(firstClear.earned, true);
  const onTimeFive = summary.badges.find((b) => b.key === "on_time_five");
  assert.equal(onTimeFive.earned, false);
  assert.equal(onTimeFive.current, 2);
  assert.equal(onTimeFive.target, 5);
});

test("computeAccountStats safely falls back when user.timezone is invalid", () => {
  const user = {
    _id: "u3",
    name: "Bad TZ",
    email: "badtz@example.com",
    timezone: "Invalid/Zone",
    totalXp: 0,
    badges: [],
    createdAt: new Date("2026-12-08T00:00:00Z"),
  };
  const summary = computeAccountStats({
    user,
    tasks: [],
    xpEvents: [],
    now: new Date("2026-12-08T00:00:00Z"),
  });
  assert.equal(summary.streaks.heatmap.length, 84);
});
