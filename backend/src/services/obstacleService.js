import {
  FEATURE_FLAGS,
  HP_DAMAGE,
  LIMITS_AND_COOLDOWNS,
  OBSTACLE_PRESETS,
  XP_REWARDS,
} from "../config/obstacleConfig.js";
import { dateInTimezone, shiftIsoDate, timeInTimezone } from "../lib/dates.js";
import { applyStreak, progressFromXp } from "../lib/game.js";
import { notifyUser } from "../lib/notify.js";
import { addSeasonXp, currentSeason, grantBadges } from "../lib/progress.js";
import { DailyCheckIn } from "../models/DailyCheckIn.js";
import { FocusSession } from "../models/FocusSession.js";
import { Obstacle } from "../models/Obstacle.js";
import { SlipLog } from "../models/SlipLog.js";
import { Task } from "../models/Task.js";
import { XpEvent } from "../models/XpEvent.js";

export function presetByKey(key) {
  return OBSTACLE_PRESETS.find((p) => p.key === key) || null;
}

export function hourInTimezone(timeZone, date = new Date()) {
  const hhmm = timeInTimezone(timeZone || "Asia/Kolkata", date);
  const hour = Number(String(hhmm).split(":")[0]);
  return Number.isFinite(hour) ? hour : date.getHours();
}

export function bucketTimeOfDay(hour) {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "late_night";
}

export function checkRateAndCap({
  todayCount = 0,
  dailyCap,
  lastCompletedAt = null,
  cooldownMinutes = 0,
  now = new Date(),
}) {
  if (dailyCap > 0 && todayCount >= dailyCap) {
    return {
      allowed: false,
      reason: `Daily XP cap (${dailyCap}/day) reached for this action. Great effort today!`,
      retryAfterSeconds: 0,
    };
  }
  if (cooldownMinutes > 0 && lastCompletedAt) {
    const elapsedMs = now.getTime() - new Date(lastCompletedAt).getTime();
    const cooldownMs = cooldownMinutes * 60 * 1000;
    if (elapsedMs < cooldownMs) {
      const retryAfterSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      return {
        allowed: false,
        reason: `Cooldown active. Take a breather and try again in ${retryAfterSeconds}s.`,
        retryAfterSeconds,
      };
    }
  }
  return { allowed: true, reason: "", retryAfterSeconds: 0 };
}

export function applyHpDamageToObstacle(obstacle, damage, now = new Date()) {
  if (!obstacle || damage <= 0) {
    return { damageDealt: 0, defeated: false, newHp: obstacle?.hp ?? 0 };
  }
  const safeDamage = Math.max(0, Math.round(damage));
  const nextHp = Math.max(0, (obstacle.hp ?? obstacle.maxHp) - safeDamage);
  obstacle.totalDamageDealt = (obstacle.totalDamageDealt || 0) + safeDamage;
  obstacle.lastDamagedAt = now;

  let defeated = false;
  if (nextHp === 0) {
    defeated = true;
    obstacle.defeatsCount = (obstacle.defeatsCount || 0) + 1;
    obstacle.lastDefeatedAt = now;
    // Respawn obstacle at full HP so user can keep slaying future rounds
    obstacle.hp = obstacle.maxHp;
  } else {
    obstacle.hp = nextHp;
  }

  return {
    damageDealt: safeDamage,
    defeated,
    newHp: obstacle.hp,
  };
}

export async function resolveTargetObstacle(userId, obstacleId = null) {
  if (obstacleId) {
    const exact = await Obstacle.findOne({ _id: obstacleId, user: userId, isActive: true });
    if (exact) return exact;
  }
  return Obstacle.findOne({ user: userId, isActive: true }).sort({ hp: 1, createdAt: 1 });
}

export async function awardObstacleXp(user, { amount, reason, date, taskId = null }) {
  const safeAmount = Math.max(0, Math.round(amount || 0));
  const activeDate = date || dateInTimezone(user.timezone || "Asia/Kolkata");
  const season = await currentSeason();

  let score = null;
  if (safeAmount > 0) {
    user.totalXp = (user.totalXp || 0) + safeAmount;
    score = await addSeasonXp(user._id, season.key, safeAmount, 0);
    await XpEvent.create({
      user: user._id,
      task: taskId,
      seasonKey: season.key,
      amount: safeAmount,
      reason,
      date: activeDate,
    });
  } else {
    score = await addSeasonXp(user._id, season.key, 0, 0);
  }

  const streakResult = applyStreak(user, activeDate);
  if (streakResult.freezeUsed) {
    await notifyUser(user, {
      title: "Streak Freeze protected your streak",
      body: `Your ${user.currentStreak}-day streak stayed alive thanks to a Streak Freeze.`,
      kind: "streak_freeze",
    });
  }

  const progress = progressFromXp(user.totalXp || 0);
  const newBadges = await grantBadges(user, {
    level: progress.level,
    seasonXp: score?.xp || 0,
  });

  await user.save();
  return { xp: safeAmount, newBadges, streakResult };
}

export async function damageObstacleAndReward(
  user,
  { obstacleId = null, damage = 0, xp = 0, reason, date, taskId = null }
) {
  const obstacle = await resolveTargetObstacle(user._id, obstacleId);
  let defeatBonus = 0;
  let obstacleResult = null;

  if (obstacle && damage > 0) {
    const res = applyHpDamageToObstacle(obstacle, damage);
    await obstacle.save();
    if (res.defeated) {
      defeatBonus = XP_REWARDS.obstacleDefeatBonus;
      if (!user.obstacleStats) user.obstacleStats = {};
      user.obstacleStats.obstaclesDefeated = (user.obstacleStats.obstaclesDefeated || 0) + 1;
      await notifyUser(user, {
        title: `Obstacle defeated: ${obstacle.name}!`,
        body: `You knocked ${obstacle.name}'s HP to 0 (+${defeatBonus} bonus XP). A fresh round awaits whenever you need it.`,
        kind: "obstacle",
      });
    }
    obstacleResult = {
      _id: obstacle._id,
      name: obstacle.name,
      key: obstacle.key,
      hp: obstacle.hp,
      maxHp: obstacle.maxHp,
      defeatsCount: obstacle.defeatsCount,
      damageDealt: res.damageDealt,
      defeated: res.defeated,
    };
  }

  const totalXp = Math.max(0, Math.round(xp + defeatBonus));
  const reward = await awardObstacleXp(user, {
    amount: totalXp,
    reason,
    date,
    taskId,
  });

  return {
    xp: reward.xp,
    baseXp: xp,
    defeatBonus,
    newBadges: reward.newBadges,
    obstacle: obstacleResult,
  };
}

export function ruleBasedBreakdown(title, notes = "") {
  const cleanTitle = String(title || "this task").trim();
  const text = `${cleanTitle} ${notes}`.toLowerCase();

  if (/(code|bug|fix|build|api|test|deploy|feature|refactor|react|node|script)/.test(text)) {
    return {
      source: "rules",
      starterStep: `Open the exact file for "${cleanTitle}" and write one comment or failing check (2 min).`,
      microSteps: [
        `Open the project and locate the single file tied to "${cleanTitle}"`,
        "Write or outline the smallest input/output change (5 lines max)",
        "Run it once to see real feedback",
        "Polish just enough to mark this checkpoint done",
      ],
    };
  }

  if (/(read|study|learn|chapter|lecture|video|notes|course|exam|revise)/.test(text)) {
    return {
      source: "rules",
      starterStep: `Open "${cleanTitle}" and skim just the headings or first page for 2 minutes.`,
      microSteps: [
        `Put your phone out of reach and open "${cleanTitle}"`,
        "Read or watch for one 10-minute block without multitasking",
        "Jot down 2 bullet takeaways in your own words",
        "Pick one tiny practice question or summary line",
      ],
    };
  }

  if (/(write|draft|doc|essay|email|reply|report|proposal|resume|application)/.test(text)) {
    return {
      source: "rules",
      starterStep: `Open a blank draft for "${cleanTitle}" and write 3 messy bullet points (2 min).`,
      microSteps: [
        `Create or open the draft for "${cleanTitle}"`,
        "Dump 3 ugly bullet points without editing",
        "Turn the first bullet into 2 rough sentences",
        "Do one quick pass and save/send",
      ],
    };
  }

  if (/(clean|room|desk|laundry|dishes|organize|pack|tidy|chore)/.test(text)) {
    return {
      source: "rules",
      starterStep: `Set a 2-minute timer and clear just 5 items for "${cleanTitle}".`,
      microSteps: [
        "Pick up or clear the 5 most visible items first",
        "Group what stays into one neat corner",
        "Spend 5 more minutes on one surface only",
        "Stop cleanly and notice the win",
      ],
    };
  }

  if (/(workout|run|walk|gym|exercise|stretch|yoga|meditate)/.test(text)) {
    return {
      source: "rules",
      starterStep: `Put on shoes/comfy gear and do 60 seconds of warm-up for "${cleanTitle}".`,
      microSteps: [
        "Change into gear or roll out your mat",
        "Do 2 minutes of easy warm-up movement",
        "Commit to just the first 10 minutes",
        "Log how your energy feels afterward",
      ],
    };
  }

  return {
    source: "rules",
    starterStep: `Set a 2-minute timer and do ONLY the setup step for "${cleanTitle}".`,
    microSteps: [
      `Open everything needed for "${cleanTitle}" and close unrelated tabs`,
      "Write down the very next visible action",
      "Work on that single action for 5–10 minutes",
      "Decide whether to continue or wrap up cleanly",
    ],
  };
}

export async function generateTaskBreakdown(task) {
  const fallback = ruleBasedBreakdown(task.title, task.notes);
  if (!FEATURE_FLAGS.enableAiMicroSteps() || !process.env.AI_API_KEY) {
    return fallback;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const endpoint = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You break an avoided task into a gentle 2-minute starterStep and 3-5 microSteps. Return JSON: {"starterStep": "...", "microSteps": ["..."]}. Supportive, concise, zero shame.',
          },
          {
            role: "user",
            content: `Task: ${task.title}\nNotes: ${task.notes || "none"}`,
          },
        ],
      }),
    });
    clearTimeout(timer);
    if (!resp.ok) return fallback;
    const json = await resp.json();
    const content = json?.choices?.[0]?.message?.content;
    const parsed = content ? JSON.parse(content) : null;
    if (
      parsed &&
      typeof parsed.starterStep === "string" &&
      Array.isArray(parsed.microSteps) &&
      parsed.microSteps.length >= 3
    ) {
      return {
        source: "ai",
        starterStep: parsed.starterStep.trim().slice(0, 240),
        microSteps: parsed.microSteps
          .slice(0, 5)
          .map((s) => String(s).trim().slice(0, 180))
          .filter(Boolean),
      };
    }
  } catch {
    // Gracefully fall back to rule-based breakdown
  }
  return fallback;
}

export function buildComebackSuggestion(obstacleKey = "", feeling = "") {
  const f = String(feeling || "").toLowerCase();
  if (f.includes("tired") || f.includes("exhaust") || f.includes("drain")) {
    return "Drink a glass of water, stretch for 60 seconds, and complete 1 tiny 2-minute action.";
  }
  if (f.includes("anxious") || f.includes("overwhelm") || f.includes("stress")) {
    return "Take 4 slow breaths, pick just one task line, and work on it for 2 minutes.";
  }
  if (obstacleKey === "doom_scrolling" || obstacleKey === "distraction") {
    return "Put your phone in another room for 10 minutes and do one 2-minute starter step.";
  }
  return "Zero guilt—reset with one 2-minute step right now to reclaim your momentum.";
}

export async function resolveFastRecovery(user, slipId, now = new Date()) {
  if (!slipId) return null;
  const slip = await SlipLog.findOne({ _id: slipId, user: user._id, recoveredAt: null });
  if (!slip) return null;

  const recoveryMinutes = Math.max(
    0,
    Math.round((now.getTime() - new Date(slip.occurredAt).getTime()) / 60000)
  );
  slip.recoveredAt = now;
  slip.recoveryMinutes = recoveryMinutes;

  const today = dateInTimezone(user.timezone || "Asia/Kolkata", now);
  const fastEnough = recoveryMinutes <= LIMITS_AND_COOLDOWNS.recoveryWindowMinutes;

  let reward = { xp: 0, newBadges: [], obstacle: null };
  if (fastEnough) {
    const todayRecoveries = await SlipLog.countDocuments({
      user: user._id,
      date: today,
      recoveryXpAwarded: { $gt: 0 },
    });
    if (todayRecoveries < LIMITS_AND_COOLDOWNS.comebackDailyCap) {
      slip.recoveryXpAwarded = XP_REWARDS.comebackFastRecovery;
      if (!user.obstacleStats) user.obstacleStats = {};
      user.obstacleStats.fastRecoveries = (user.obstacleStats.fastRecoveries || 0) + 1;
      reward = await damageObstacleAndReward(user, {
        obstacleId: slip.obstacle,
        damage: HP_DAMAGE.comebackRecovery,
        xp: XP_REWARDS.comebackFastRecovery,
        reason: "comeback_recovery",
        date: today,
        taskId: slip.comebackTask || null,
      });
    }
  }

  await slip.save();
  return {
    slip,
    fastRecovery: fastEnough,
    recoveryMinutes,
    ...reward,
  };
}

export function analyzeWeeklyPatterns({
  checkIns = [],
  slips = [],
  sessions = [],
  tasks = [],
  todayIso,
}) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = shiftIsoDate(todayIso, -i);
    const ci = checkIns.find((c) => c.date === date);
    const daySlips = slips.filter((s) => s.date === date);
    const daySessions = sessions.filter((s) => s.date === date && s.status === "completed");
    const dayTasks = tasks.filter((t) => t.scheduledDate === date);
    const doneTasks = dayTasks.filter((t) => t.status === "done" || t.status === "completed");

    days.push({
      date,
      shortVideoHours: ci?.shortVideoHours ?? null,
      phoneHours: ci?.phoneHours ?? null,
      slipsCount: ci ? ci.slipsCount : daySlips.length,
      mood: ci?.mood ?? null,
      energy: ci?.energy ?? null,
      urgeSurfs: daySessions.filter((s) => s.kind === "urge_surf").length,
      focusMinutes: daySessions
        .filter((s) => s.kind === "focus")
        .reduce((sum, s) => sum + Math.round((s.elapsedSeconds || s.durationSeconds || 0) / 60), 0),
      tasksDone: doneTasks.length,
      tasksOpen: dayTasks.filter((t) => t.status === "undone").length,
    });
  }

  const withCheckIn = days.filter((d) => d.shortVideoHours !== null);
  const avgShortVideo = withCheckIn.length
    ? Number((withCheckIn.reduce((s, d) => s + d.shortVideoHours, 0) / withCheckIn.length).toFixed(1))
    : 0;
  const avgPhone = withCheckIn.length
    ? Number((withCheckIn.reduce((s, d) => s + (d.phoneHours || 0), 0) / withCheckIn.length).toFixed(1))
    : 0;
  const avgMood = withCheckIn.length
    ? Number((withCheckIn.reduce((s, d) => s + (d.mood || 0), 0) / withCheckIn.length).toFixed(1))
    : 0;
  const avgEnergy = withCheckIn.length
    ? Number((withCheckIn.reduce((s, d) => s + (d.energy || 0), 0) / withCheckIn.length).toFixed(1))
    : 0;

  const patterns = [];

  // Pattern 1: Late-night slips & skipped evening tasks
  const lateSlips = slips.filter((s) => s.hourOfDay >= 21 || s.hourOfDay < 4);
  if (slips.length > 0 && lateSlips.length / slips.length >= 0.5) {
    const daysWithLateSlip = new Set(lateSlips.map((s) => s.date));
    const skippedEveningDays = [...daysWithLateSlip].filter((d) => {
      const openTasks = tasks.filter((t) => t.scheduledDate === d && t.status === "undone");
      return openTasks.length > 0;
    });
    if (skippedEveningDays.length > 0) {
      patterns.push(
        "You tend to slip most after 9 pm on days when tasks remain open into the evening. Try shrinking one evening task to a 2-minute step before dinner."
      );
    } else {
      patterns.push(
        `Most of your logged slips (${lateSlips.length} of ${slips.length}) happened late at night. Parking your phone outside the bedroom after 9:30 pm can break the loop.`
      );
    }
  }

  // Pattern 2: Most common slip feeling
  const feelingCounts = {};
  for (const s of slips) {
    const f = String(s.feeling || "").trim().toLowerCase();
    if (f) feelingCounts[f] = (feelingCounts[f] || 0) + 1;
  }
  const topFeeling = Object.entries(feelingCounts).sort((a, b) => b[1] - a[1])[0];
  if (topFeeling) {
    patterns.push(
      `Your #1 slip trigger feeling this week was "${topFeeling[0]}" (${topFeeling[1]}x). Pairing that mood with a 10-minute urge surf builds resistance fast.`
    );
  }

  // Pattern 3: Focus / urge surf impact on short-video hours
  const activeFocusDays = withCheckIn.filter((d) => d.urgeSurfs > 0 || d.focusMinutes > 0);
  const quietFocusDays = withCheckIn.filter((d) => d.urgeSurfs === 0 && d.focusMinutes === 0);
  if (activeFocusDays.length > 0 && quietFocusDays.length > 0) {
    const activeAvg =
      activeFocusDays.reduce((s, d) => s + d.shortVideoHours, 0) / activeFocusDays.length;
    const quietAvg =
      quietFocusDays.reduce((s, d) => s + d.shortVideoHours, 0) / quietFocusDays.length;
    if (quietAvg - activeAvg >= 0.3) {
      patterns.push(
        `On days you run a Focus or Urge Surf timer, your short-video time drops by ${(quietAvg - activeAvg).toFixed(1)}h on average.`
      );
    }
  }

  // Pattern 4: Energy vs short-video correlation
  const lowScrollDays = withCheckIn.filter((d) => d.shortVideoHours <= 1);
  const highScrollDays = withCheckIn.filter((d) => d.shortVideoHours > 1);
  if (lowScrollDays.length > 0 && highScrollDays.length > 0) {
    const lowScrollEnergy =
      lowScrollDays.reduce((s, d) => s + (d.energy || 0), 0) / lowScrollDays.length;
    const highScrollEnergy =
      highScrollDays.reduce((s, d) => s + (d.energy || 0), 0) / highScrollDays.length;
    if (lowScrollEnergy - highScrollEnergy >= 0.4) {
      patterns.push(
        `Your energy averages ${lowScrollEnergy.toFixed(1)}/5 on days with <=1h of short video vs ${highScrollEnergy.toFixed(1)}/5 on heavier scroll days.`
      );
    }
  }

  // Pattern 5: Fast recovery encouragement
  const fastRecs = slips.filter(
    (s) => s.recoveryMinutes != null && s.recoveryMinutes <= LIMITS_AND_COOLDOWNS.recoveryWindowMinutes
  );
  if (fastRecs.length > 0) {
    patterns.push(
      `You bounced back within 1 hour ${fastRecs.length} time${fastRecs.length === 1 ? "" : "s"} this week — fast resets matter more than perfection.`
    );
  }

  if (patterns.length === 0) {
    patterns.push(
      withCheckIn.length > 0
        ? "Keep logging daily check-ins and timers for a few more days to unlock sharper trigger patterns."
        : "Log your first daily check-in or urge surf to start surfacing your personal habit patterns."
    );
  }

  return {
    days,
    summary: {
      checkInCount: withCheckIn.length,
      avgShortVideoHours: avgShortVideo,
      avgPhoneHours: avgPhone,
      avgMood,
      avgEnergy,
      totalSlips: slips.length,
      totalUrgeSurfs: days.reduce((s, d) => s + d.urgeSurfs, 0),
      totalFocusMinutes: days.reduce((s, d) => s + d.focusMinutes, 0),
      fastRecoveries: fastRecs.length,
    },
    patterns,
  };
}

export async function getWeeklyInsightsForUser(user) {
  const todayIso = dateInTimezone(user.timezone || "Asia/Kolkata");
  const startIso = shiftIsoDate(todayIso, -6);
  const [checkIns, slips, sessions, tasks] = await Promise.all([
    DailyCheckIn.find({ user: user._id, date: { $gte: startIso, $lte: todayIso } }).sort({ date: 1 }),
    SlipLog.find({ user: user._id, date: { $gte: startIso, $lte: todayIso } }).sort({ occurredAt: -1 }),
    FocusSession.find({ user: user._id, date: { $gte: startIso, $lte: todayIso } }),
    Task.find({ user: user._id, scheduledDate: { $gte: startIso, $lte: todayIso } }),
  ]);

  return analyzeWeeklyPatterns({ checkIns, slips, sessions, tasks, todayIso });
}
