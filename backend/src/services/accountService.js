import { dateInTimezone, shiftIsoDate } from "../lib/dates.js";
import { BADGES, levelTitle, PRIORITY_XP, progressFromXp } from "../lib/game.js";
import { currentSeason } from "../lib/progress.js";
import { Friendship } from "../models/Friendship.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { Task } from "../models/Task.js";
import { XpEvent } from "../models/XpEvent.js";
import { isTaskCompleted } from "./xpService.js";

const ON_TIME_BONUS_XP = 20;
const HEATMAP_DAYS = 84; // 12 weeks

function diffIsoDays(fromIso, toIso) {
  if (!fromIso || !toIso) return 0;
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function weekdayForIso(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "UTC",
  });
}

export function buildBadgeSummaries(user, { level, seasonXp = 0, friendsCount = 0 } = {}) {
  const earnedMap = new Map(
    (user.badges || []).map((b) => [b.key, b.earnedAt || null])
  );
  const obs = user.obstacleStats || {};
  const bestStreak = Math.max(user.currentStreak || 0, user.longestStreak || 0);

  const progressMap = {
    first_clear: { current: user.tasksCompleted || 0, target: 1, requirement: "Complete your first task" },
    on_time_five: { current: user.onTimeCount || 0, target: 5, requirement: "Finish 5 tasks on time without carry-over" },
    streak_7: { current: bestStreak, target: 7, requirement: "Keep a 7-day active streak" },
    streak_30: { current: bestStreak, target: 30, requirement: "Keep a 30-day active streak" },
    p1_ten: { current: user.p1Completed || 0, target: 10, requirement: "Complete 10 P1 priority tasks" },
    centurion: { current: user.tasksCompleted || 0, target: 100, requirement: "Complete 100 tasks" },
    level_5: { current: level || 1, target: 5, requirement: "Reach Level 5" },
    level_10: { current: level || 1, target: 10, requirement: "Reach Level 10" },
    socialite: { current: earnedMap.has("socialite") ? 1 : friendsCount, target: 1, requirement: "Add your first friend" },
    season_50: { current: seasonXp || 0, target: 50, requirement: "Earn 50 XP in a single season" },
    first_blood: { current: obs.obstaclesDefeated || 0, target: 1, requirement: "Defeat 1 obstacle in Obstacle Slayer" },
    urge_surfer: { current: obs.urgeSurfsCompleted || 0, target: 5, requirement: "Complete 5 urge surf sessions" },
    comeback_kid: { current: obs.fastRecoveries || 0, target: 1, requirement: "Recover within 1 hour after a slip" },
    clear_path_7: { current: bestStreak, target: 7, requirement: "Hold a 7-day streak with Obstacle Slayer active" },
  };

  return BADGES.map((b) => {
    const earned = earnedMap.has(b.key);
    const meta = progressMap[b.key] || { current: earned ? 1 : 0, target: 1, requirement: b.blurb };
    const current = Math.min(meta.target, Math.max(0, meta.current || 0));
    const pct = meta.target > 0 ? Math.min(100, Math.round((current / meta.target) * 100)) : 0;
    return {
      ...b,
      earned,
      earnedAt: earnedMap.get(b.key) || null,
      requirement: meta.requirement,
      current: earned ? meta.target : current,
      target: meta.target,
      pct: earned ? 100 : pct,
    };
  });
}

export function computeAccountStats({
  user,
  tasks = [],
  xpEvents = [],
  season = null,
  seasonScores = [],
  seasonRank = 1,
  friendsCount = 0,
  now = new Date(),
}) {
  const tz = user.timezone || "Asia/Kolkata";
  const todayIso = dateInTimezone(tz, now);
  const progress = progressFromXp(user.totalXp || 0);
  const rankTitle = levelTitle(progress.level);

  const memberSinceDate = user.createdAt ? new Date(user.createdAt) : now;
  const memberSinceIso = dateInTimezone(tz, memberSinceDate);
  const daysSinceJoined = Math.max(1, diffIsoDays(memberSinceIso, todayIso) + 1);

  const completedTasks = tasks.filter((t) => isTaskCompleted(t));
  const totalTasksCreated = tasks.length;
  const totalCompleted = user.tasksCompleted ?? completedTasks.length;
  const totalOnTimeClears = user.onTimeCount ?? 0;
  const onTimeRate =
    totalCompleted > 0 ? Math.min(100, Math.round((totalOnTimeClears / totalCompleted) * 100)) : 0;
  const avgTasksPerDay =
    totalCompleted > 0 ? Number((totalCompleted / daysSinceJoined).toFixed(2)) : 0;

  // Daily activity map from positive XpEvents and completed tasks (in user's timezone dates)
  const dailyXpMap = {};
  const dailyTasksMap = {};
  const activeDates = new Set();

  for (const ev of xpEvents) {
    if (!ev?.date) continue;
    if ((ev.amount || 0) > 0) {
      dailyXpMap[ev.date] = (dailyXpMap[ev.date] || 0) + ev.amount;
      activeDates.add(ev.date);
    }
  }

  for (const t of completedTasks) {
    const d =
      t.completedDate ||
      (t.completedAt ? dateInTimezone(tz, new Date(t.completedAt)) : "");
    if (!d) continue;
    dailyTasksMap[d] = (dailyTasksMap[d] || 0) + 1;
    activeDates.add(d);
  }

  // 12-week (84-day) GitHub-style heatmap
  const rawHeatmap = [];
  let maxActivityScore = 0;
  for (let i = HEATMAP_DAYS - 1; i >= 0; i -= 1) {
    const date = shiftIsoDate(todayIso, -i);
    const xp = dailyXpMap[date] || 0;
    const tasksDone = dailyTasksMap[date] || 0;
    const score = xp + tasksDone * 10;
    if (score > maxActivityScore) maxActivityScore = score;
    rawHeatmap.push({ date, xp, tasksDone, score });
  }
  const heatmap = rawHeatmap.map((cell) => {
    let intensity = 0;
    if (cell.score > 0 && maxActivityScore > 0) {
      const ratio = cell.score / maxActivityScore;
      intensity = ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
    }
    return { date: cell.date, xp: cell.xp, tasksDone: cell.tasksDone, intensity };
  });

  // XP breakdown by priority & on-time bonus
  const priorityMap = {
    1: { priority: 1, label: "P1", count: 0, xp: 0 },
    2: { priority: 2, label: "P2", count: 0, xp: 0 },
    3: { priority: 3, label: "P3", count: 0, xp: 0 },
    4: { priority: 4, label: "P4", count: 0, xp: 0 },
    5: { priority: 5, label: "P5", count: 0, xp: 0 },
  };
  let taskXpTotal = 0;
  let onTimeBonusXp = 0;

  for (const t of completedTasks) {
    const earned = t.xp?.earned || t.xpAwarded || 0;
    const awarded = Boolean(t.xp?.awarded || earned > 0);
    if (!awarded) continue;
    const p = Number(t.priority) || 2;
    const bucket = priorityMap[p] || priorityMap[2];
    bucket.count += 1;
    bucket.xp += earned;
    taskXpTotal += earned;

    const cDate = t.completedDate || "";
    if (t.carryoverCount === 0 && t.originalDate && cDate && t.originalDate === cDate) {
      onTimeBonusXp += Math.min(ON_TIME_BONUS_XP, earned);
    }
  }

  const byPriority = [1, 2, 3, 4, 5].map((p) => ({
    ...priorityMap[p],
    baseRate: PRIORITY_XP[p] || 20,
  }));
  const otherXp = Math.max(0, progress.totalXp - taskXpTotal);

  // XP over time series: 7D, 30D, All (monthly)
  const d7 = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = shiftIsoDate(todayIso, -i);
    d7.push({ label: date.slice(5), date, xp: dailyXpMap[date] || 0 });
  }

  const d30 = [];
  for (let i = 29; i >= 0; i -= 1) {
    const date = shiftIsoDate(todayIso, -i);
    d30.push({ label: date.slice(5), date, xp: dailyXpMap[date] || 0 });
  }

  const monthTotals = {};
  for (const [date, xp] of Object.entries(dailyXpMap)) {
    const ym = date.slice(0, 7);
    monthTotals[ym] = (monthTotals[ym] || 0) + xp;
  }
  const all = Object.keys(monthTotals)
    .sort()
    .map((ym) => ({ label: ym, date: ym, xp: monthTotals[ym] }));

  // Records & fun facts
  let bestDay = null;
  for (const date of activeDates) {
    const xp = dailyXpMap[date] || 0;
    const count = dailyTasksMap[date] || 0;
    if (
      !bestDay ||
      xp > bestDay.xp ||
      (xp === bestDay.xp && count > bestDay.tasks)
    ) {
      bestDay = { date, xp, tasks: count };
    }
  }

  const weekdayCounts = {};
  for (const t of completedTasks) {
    const d =
      t.completedDate ||
      (t.completedAt ? dateInTimezone(tz, new Date(t.completedAt)) : "");
    const wd = weekdayForIso(d);
    if (wd) weekdayCounts[wd] = (weekdayCounts[wd] || 0) + 1;
  }
  const topWeekdayEntry = Object.entries(weekdayCounts).sort((a, b) => b[1] - a[1])[0];
  const mostProductiveWeekday = topWeekdayEntry
    ? { weekday: topWeekdayEntry[0], count: topWeekdayEntry[1] }
    : null;

  // Longest consecutive on-time clear chain
  const chronologicalCompleted = [...completedTasks].sort((a, b) => {
    const ta = new Date(a.completedAt || a.createdAt || 0).getTime();
    const tb = new Date(b.completedAt || b.createdAt || 0).getTime();
    return ta - tb;
  });
  let longestOnTimeChain = 0;
  let runningChain = 0;
  for (const t of chronologicalCompleted) {
    const cDate =
      t.completedDate ||
      (t.completedAt ? dateInTimezone(tz, new Date(t.completedAt)) : "");
    const isOnTime = t.carryoverCount === 0 && t.originalDate && cDate && t.originalDate === cDate;
    if (isOnTime) {
      runningChain += 1;
      if (runningChain > longestOnTimeChain) longestOnTimeChain = runningChain;
    } else {
      runningChain = 0;
    }
  }

  const taskDates = tasks
    .map((t) => t.originalDate || (t.createdAt ? dateInTimezone(tz, new Date(t.createdAt)) : ""))
    .filter(Boolean)
    .sort();
  const firstTaskDate = taskDates[0] || null;

  // Journey milestones timeline
  const milestones = [];
  milestones.push({
    key: "joined",
    title: "Joined Stride",
    detail: `Member since ${memberSinceIso}`,
    date: memberSinceIso,
  });
  if (firstTaskDate) {
    milestones.push({
      key: "first_task",
      title: "Created first quest",
      detail: `Started planning on ${firstTaskDate}`,
      date: firstTaskDate,
    });
  }
  const earnedBadges = (user.badges || []).filter((b) => b.key && b.earnedAt);
  const badgeMetaByKey = new Map(BADGES.map((b) => [b.key, b]));
  for (const b of earnedBadges) {
    const meta = badgeMetaByKey.get(b.key);
    milestones.push({
      key: `badge_${b.key}`,
      title: meta ? `${meta.icon} ${meta.name} unlocked` : `Unlocked ${b.key}`,
      detail: meta?.blurb || "Achievement unlocked",
      date: dateInTimezone(tz, new Date(b.earnedAt)),
    });
  }
  if (progress.level >= 5) {
    milestones.push({
      key: "lv5",
      title: "Reached Level 5",
      detail: "Momentum Keeper milestone achieved",
      date: todayIso,
    });
  }
  if (totalCompleted >= 100) {
    milestones.push({
      key: "c100",
      title: "100 Tasks Completed",
      detail: "Centurion-tier consistency",
      date: todayIso,
    });
  }
  milestones.sort((a, b) => String(a.date).localeCompare(String(b.date)));

  // Arena & Friends summary
  const currentSeasonScore = season
    ? seasonScores.find((s) => s.seasonKey === season.key)
    : null;
  const allTimeSeasonPoints = seasonScores.reduce((sum, s) => sum + (s.xp || 0), 0);

  const badges = buildBadgeSummaries(user, {
    level: progress.level,
    seasonXp: currentSeasonScore?.xp || 0,
    friendsCount,
  });

  return {
    profile: {
      _id: user._id,
      name: user.name,
      username: user.username || "",
      avatar: user.avatar || "",
      email: user.email,
      timezone: tz,
      memberSince: memberSinceDate.toISOString(),
      memberSinceDate: memberSinceIso,
      level: progress.level,
      levelTitle: rankTitle,
      totalXp: progress.totalXp,
      xpIntoLevel: progress.xpIntoLevel,
      xpForNext: progress.xpForNext,
    },
    stats: {
      totalXp: progress.totalXp,
      level: progress.level,
      levelTitle: rankTitle,
      xpIntoLevel: progress.xpIntoLevel,
      xpForNext: progress.xpForNext,
      totalTasksCreated,
      totalCompleted,
      totalOnTimeClears,
      onTimeRate,
      avgTasksPerDay,
    },
    streaks: {
      currentStreak: user.currentStreak || 0,
      longestStreak: user.longestStreak || 0,
      streakFreezes: user.streakFreezes ?? 1,
      totalActiveDays: activeDates.size,
      heatmap,
    },
    xpBreakdown: {
      byPriority,
      onTimeBonusXp,
      otherXp,
      series: { d7, d30, all },
    },
    badges,
    arenaAndFriends: {
      seasonKey: season?.key || "",
      seasonName: season?.name || "Current Season",
      currentRank: seasonRank,
      currentSeasonXp: currentSeasonScore?.xp || 0,
      currentSeasonClears: currentSeasonScore?.tasksCompleted || 0,
      allTimeSeasonPoints,
      seasonsPlayed: seasonScores.length,
      friendsCount,
    },
    records: {
      bestDay,
      mostProductiveWeekday,
      longestOnTimeChain,
      firstTaskDate,
      milestones,
    },
  };
}

export async function getAccountSummaryForUser(user) {
  const season = await currentSeason();
  const [tasks, xpEvents, seasonScores, friendsCount] = await Promise.all([
    Task.find({ user: user._id })
      .select("priority status scheduledDate originalDate completedDate completedAt carryoverCount createdAt xp xpAwarded")
      .lean(),
    XpEvent.find({ user: user._id, amount: { $gt: 0 } })
      .select("amount reason date")
      .lean(),
    SeasonScore.find({ user: user._id }).lean(),
    Friendship.countDocuments({
      status: "accepted",
      $or: [{ requester: user._id }, { addressee: user._id }],
    }),
  ]);

  const currentScore = seasonScores.find((s) => s.seasonKey === season.key);
  const betterCount = currentScore
    ? await SeasonScore.countDocuments({ seasonKey: season.key, xp: { $gt: currentScore.xp } })
    : await SeasonScore.countDocuments({ seasonKey: season.key });

  return computeAccountStats({
    user,
    tasks,
    xpEvents,
    season,
    seasonScores,
    seasonRank: betterCount + 1,
    friendsCount,
  });
}
