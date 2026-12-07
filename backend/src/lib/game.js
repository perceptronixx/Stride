import { OBSTACLE_BADGES, STREAK_FREEZE } from "../config/obstacleConfig.js";
import { shiftIsoDate } from "./dates.js";

export const PRIORITY_XP = { 1: 55, 2: 40, 3: 28, 4: 18, 5: 12 };

export const CORE_BADGES = [
  { key: "first_clear", name: "First Clear", blurb: "Complete your first task", icon: "✦" },
  { key: "on_time_five", name: "On Tempo", blurb: "Finish 5 tasks with no carry-over", icon: "⏱" },
  { key: "streak_7", name: "Week Forge", blurb: "Keep a 7-day streak", icon: "🔥" },
  { key: "streak_30", name: "Month Forge", blurb: "Keep a 30-day streak", icon: "🏔" },
  { key: "p1_ten", name: "P1 Slayer", blurb: "Complete 10 first-priority tasks", icon: "⚔" },
  { key: "centurion", name: "Centurion", blurb: "Complete 100 tasks", icon: "🛡" },
  { key: "level_5", name: "Fifth Form", blurb: "Reach level 5", icon: "✶" },
  { key: "level_10", name: "Tenth Form", blurb: "Reach level 10", icon: "♛" },
  { key: "socialite", name: "Party Up", blurb: "Add your first friend", icon: "🤝" },
  { key: "season_50", name: "Season Climber", blurb: "Earn 50 season XP", icon: "🏁" },
];

export const BADGES = [...CORE_BADGES, ...OBSTACLE_BADGES];

export function xpForCompletion(task, completedDate) {
  let xp = PRIORITY_XP[task.priority] || 20;
  if (task.carryoverCount === 0 && task.originalDate === completedDate) xp += 20;
  else xp = Math.max(6, xp - task.carryoverCount * 8);
  return xp;
}

export function levelTitle(level) {
  const lv = Number(level) || 1;
  if (lv >= 12) return "Apex Strider";
  if (lv >= 8) return "Season Vanguard";
  if (lv >= 5) return "Momentum Keeper";
  if (lv >= 3) return "Pathfinder";
  return "Spark";
}

export function progressFromXp(totalXp) {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let need = 100;
  while (remaining >= need) {
    remaining -= need;
    level += 1;
    need = 80 + level * 40;
  }
  return { level, xpIntoLevel: remaining, xpForNext: need, totalXp: Math.max(0, totalXp) };
}

export function applyStreak(user, completedDate) {
  if (user.lastActiveDate === completedDate) {
    return { streakChanged: false, freezeUsed: false, freezeEarned: false };
  }

  let freezeUsed = false;
  let freezeEarned = false;

  if (user.lastActiveDate) {
    const yesterday = shiftIsoDate(completedDate, -1);
    const twoDaysAgo = shiftIsoDate(completedDate, -2);
    if (user.lastActiveDate === yesterday) {
      user.currentStreak = (user.currentStreak || 0) + 1;
    } else if (user.lastActiveDate === twoDaysAgo && user.lastFreezeUsedDate === yesterday) {
      user.currentStreak = (user.currentStreak || 0) + 1;
    } else if (
      user.lastActiveDate === twoDaysAgo &&
      (user.streakFreezes ?? 0) > 0 &&
      (user.currentStreak || 0) > 0
    ) {
      user.streakFreezes = Math.max(0, (user.streakFreezes ?? 0) - 1);
      user.lastFreezeUsedDate = yesterday;
      user.currentStreak = (user.currentStreak || 0) + 1;
      freezeUsed = true;
    } else {
      user.currentStreak = 1;
    }
  } else {
    user.currentStreak = 1;
  }

  user.lastActiveDate = completedDate;
  user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak);

  if (
    user.currentStreak > 0 &&
    user.currentStreak % STREAK_FREEZE.earnEveryStreakDays === 0 &&
    (user.lastFreezeEarnedStreak || 0) < user.currentStreak &&
    (user.streakFreezes ?? 0) < STREAK_FREEZE.maxFreezes
  ) {
    user.streakFreezes = Math.min(STREAK_FREEZE.maxFreezes, (user.streakFreezes ?? 0) + 1);
    user.lastFreezeEarnedStreak = user.currentStreak;
    freezeEarned = true;
  }

  return { streakChanged: true, freezeUsed, freezeEarned };
}
