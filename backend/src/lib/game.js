export const PRIORITY_XP = { 1: 55, 2: 40, 3: 28, 4: 18, 5: 12 };

export const BADGES = [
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

export function xpForCompletion(task, completedDate) {
  let xp = PRIORITY_XP[task.priority] || 20;
  if (task.carryoverCount === 0 && task.originalDate === completedDate) xp += 20;
  else xp = Math.max(6, xp - task.carryoverCount * 8);
  return xp;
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
  if (user.lastActiveDate === completedDate) return;
  if (user.lastActiveDate) {
    const d = new Date(`${user.lastActiveDate}T12:00:00`);
    d.setDate(d.getDate() + 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const next = `${y}-${m}-${day}`;
    user.currentStreak = next === completedDate ? (user.currentStreak || 0) + 1 : 1;
  } else {
    user.currentStreak = 1;
  }
  user.lastActiveDate = completedDate;
  user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak);
}
