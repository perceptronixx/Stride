import assert from "node:assert/strict";
import test from "node:test";
import { applyStreak, BADGES } from "../lib/game.js";
import { User } from "../models/User.js";
import {
  analyzeWeeklyPatterns,
  applyHpDamageToObstacle,
  buildComebackSuggestion,
  checkRateAndCap,
  ruleBasedBreakdown,
} from "./obstacleService.js";

test("applyHpDamageToObstacle reduces HP and respawns on defeat", () => {
  const obs = { hp: 40, maxHp: 100, defeatsCount: 0, totalDamageDealt: 0 };

  const hit1 = applyHpDamageToObstacle(obs, 25);
  assert.equal(hit1.damageDealt, 25);
  assert.equal(hit1.defeated, false);
  assert.equal(obs.hp, 15);
  assert.equal(obs.totalDamageDealt, 25);

  const hit2 = applyHpDamageToObstacle(obs, 30);
  assert.equal(hit2.damageDealt, 30);
  assert.equal(hit2.defeated, true);
  assert.equal(obs.defeatsCount, 1);
  assert.equal(obs.hp, 100);
});

test("applyStreak handles consecutive days, streak freeze, pre-frozen days, and freeze earning", () => {
  const user = {
    currentStreak: 3,
    longestStreak: 3,
    lastActiveDate: "2026-12-01",
    streakFreezes: 1,
    lastFreezeUsedDate: "",
    lastFreezeEarnedStreak: 0,
  };

  // Missed 2026-12-02, active on 2026-12-03 -> uses 1 freeze and keeps streak moving to 4
  const r1 = applyStreak(user, "2026-12-03");
  assert.equal(r1.freezeUsed, true);
  assert.equal(user.currentStreak, 4);
  assert.equal(user.streakFreezes, 0);
  assert.equal(user.lastFreezeUsedDate, "2026-12-02");

  // Scheduler already froze 2026-12-04 -> active on 2026-12-05 should NOT reset or go negative
  user.lastFreezeUsedDate = "2026-12-04";
  const r2 = applyStreak(user, "2026-12-05");
  assert.equal(r2.freezeUsed, false);
  assert.equal(user.currentStreak, 5);
  assert.equal(user.streakFreezes, 0);

  // Reach day 7 -> earns a streak freeze
  applyStreak(user, "2026-12-06");
  const r3 = applyStreak(user, "2026-12-07");
  assert.equal(user.currentStreak, 7);
  assert.equal(r3.freezeEarned, true);
  assert.equal(user.streakFreezes, 1);

  // Missed 2+ days with no recovery gap -> resets to 1
  const r4 = applyStreak(user, "2026-12-10");
  assert.equal(r4.freezeUsed, false);
  assert.equal(user.currentStreak, 1);
});

test("checkRateAndCap enforces daily caps and cooldowns", () => {
  const now = new Date("2026-12-07T18:00:00Z");

  const capHit = checkRateAndCap({
    todayCount: 4,
    dailyCap: 4,
    lastCompletedAt: new Date("2026-12-07T16:00:00Z"),
    cooldownMinutes: 5,
    now,
  });
  assert.equal(capHit.allowed, false);
  assert.match(capHit.reason, /Daily XP cap/i);

  const cooldownHit = checkRateAndCap({
    todayCount: 1,
    dailyCap: 4,
    lastCompletedAt: new Date("2026-12-07T17:57:00Z"),
    cooldownMinutes: 5,
    now,
  });
  assert.equal(cooldownHit.allowed, false);
  assert.equal(cooldownHit.retryAfterSeconds, 120);

  const ok = checkRateAndCap({
    todayCount: 1,
    dailyCap: 4,
    lastCompletedAt: new Date("2026-12-07T17:50:00Z"),
    cooldownMinutes: 5,
    now,
  });
  assert.equal(ok.allowed, true);
});

test("ruleBasedBreakdown returns a 2-min starter and 3-5 micro-steps", () => {
  const coding = ruleBasedBreakdown("Fix login API bug", "check auth middleware");
  assert.equal(coding.source, "rules");
  assert.ok(coding.starterStep.length > 10);
  assert.ok(coding.microSteps.length >= 3 && coding.microSteps.length <= 5);

  const writing = ruleBasedBreakdown("Draft monthly report", "");
  assert.ok(writing.microSteps.length >= 3 && writing.microSteps.length <= 5);
});

test("analyzeWeeklyPatterns surfaces late-night, trigger, and focus patterns", () => {
  const todayIso = "2026-12-07";
  const checkIns = [
    { date: "2026-12-05", shortVideoHours: 2.5, phoneHours: 5.0, slipsCount: 1, mood: 2, energy: 2 },
    { date: "2026-12-06", shortVideoHours: 2.0, phoneHours: 4.5, slipsCount: 1, mood: 3, energy: 2 },
    { date: "2026-12-07", shortVideoHours: 0.5, phoneHours: 2.5, slipsCount: 0, mood: 4, energy: 4 },
  ];
  const slips = [
    { date: "2026-12-05", hourOfDay: 23, feeling: "tired", recoveryMinutes: 40 },
    { date: "2026-12-06", hourOfDay: 22, feeling: "tired", recoveryMinutes: 120 },
  ];
  const sessions = [
    { date: "2026-12-07", kind: "urge_surf", status: "completed", durationSeconds: 600, elapsedSeconds: 600 },
  ];
  const tasks = [
    { scheduledDate: "2026-12-05", status: "undone" },
  ];

  const report = analyzeWeeklyPatterns({ checkIns, slips, sessions, tasks, todayIso });
  assert.equal(report.days.length, 7);
  assert.equal(report.summary.totalUrgeSurfs, 1);
  assert.equal(report.summary.fastRecoveries, 1);
  assert.ok(report.patterns.some((p) => /after 9 pm/i.test(p)));
  assert.ok(report.patterns.some((p) => /tired/i.test(p)));
  assert.ok(report.patterns.some((p) => /Focus or Urge Surf/i.test(p)));
});

test("BADGES includes the four Obstacle Slayer badges and User.toPublic omits private fields", () => {
  const keys = new Set(BADGES.map((b) => b.key));
  for (const required of ["first_blood", "urge_surfer", "comeback_kid", "clear_path_7"]) {
    assert.ok(keys.has(required), `Missing badge ${required}`);
  }

  const doc = new User({
    name: "Private Check",
    email: "private@example.com",
    passwordHash: "secret-hash",
    streakFreezes: 2,
    obstacleStats: { urgeSurfsCompleted: 3 },
  });
  const pub = doc.toPublic();
  assert.equal(pub.passwordHash, undefined);
  assert.equal(pub.streakFreezes, 2);
  assert.equal(pub.obstacleStats.urgeSurfsCompleted, 3);
  assert.ok(buildComebackSuggestion("doom_scrolling", "tired").length > 10);
});
