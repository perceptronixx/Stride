import { Router } from "express";
import mongoose from "mongoose";
import {
  FEATURE_FLAGS,
  HP_DAMAGE,
  LIMITS_AND_COOLDOWNS,
  OBSTACLE_KEYS,
  OBSTACLE_PRESETS,
  STREAK_FREEZE,
  XP_REWARDS,
} from "../config/obstacleConfig.js";
import { dateInTimezone } from "../lib/dates.js";
import { requireAuth } from "../middleware/auth.js";
import { DailyCheckIn } from "../models/DailyCheckIn.js";
import { FocusSession } from "../models/FocusSession.js";
import { Obstacle } from "../models/Obstacle.js";
import { SlipLog } from "../models/SlipLog.js";
import { Task } from "../models/Task.js";
import {
  bucketTimeOfDay,
  buildComebackSuggestion,
  checkRateAndCap,
  damageObstacleAndReward,
  getWeeklyInsightsForUser,
  hourInTimezone,
  presetByKey,
  resolveFastRecovery,
} from "../services/obstacleService.js";

export const obstaclesRouter = Router();
obstaclesRouter.use(requireAuth);

function normalizeIfThenPlans(plans, fallbackPlans = []) {
  if (!Array.isArray(plans)) return fallbackPlans;
  const cleaned = plans
    .map((p) => {
      if (typeof p === "string") {
        const parts = p.split(/,\s*I will\s+/i);
        if (parts.length >= 2) {
          return {
            trigger: parts[0].replace(/^if\s+/i, "").trim(),
            action: parts.slice(1).join(", I will ").trim(),
          };
        }
        return { trigger: "the urge hits", action: p.trim() };
      }
      if (p && typeof p === "object") {
        return {
          trigger: String(p.trigger || "").trim(),
          action: String(p.action || "").trim(),
        };
      }
      return null;
    })
    .filter((p) => p && p.trigger && p.action)
    .slice(0, 8);
  return cleaned.length > 0 ? cleaned : fallbackPlans;
}

obstaclesRouter.get("/config", (_req, res) => {
  res.json({
    presets: OBSTACLE_PRESETS,
    hpDamage: HP_DAMAGE,
    xpRewards: XP_REWARDS,
    limits: LIMITS_AND_COOLDOWNS,
    streakFreeze: STREAK_FREEZE,
    aiMicroStepsEnabled: FEATURE_FLAGS.enableAiMicroSteps(),
  });
});

obstaclesRouter.get("/", async (req, res) => {
  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz);

  const [obstacles, activeSession, todayCheckIn, recentSlips, urgeToday, focusToday, starterToday] =
    await Promise.all([
      Obstacle.find({ user: req.user._id, isActive: true }).sort({ createdAt: 1 }),
      FocusSession.findOne({ user: req.user._id, status: "active" }).sort({ startedAt: -1 }),
      DailyCheckIn.findOne({ user: req.user._id, date: today }),
      SlipLog.find({ user: req.user._id }).sort({ occurredAt: -1 }).limit(5),
      FocusSession.countDocuments({
        user: req.user._id,
        kind: "urge_surf",
        status: "completed",
        date: today,
        xpAwarded: { $gt: 0 },
      }),
      FocusSession.countDocuments({
        user: req.user._id,
        kind: "focus",
        status: "completed",
        date: today,
        xpAwarded: { $gt: 0 },
      }),
      Task.countDocuments({
        user: req.user._id,
        scheduledDate: today,
        starterXpAwarded: true,
      }),
    ]);

  res.json({
    obstacles,
    onboardingDone: Boolean(req.user.obstacleOnboardingDone),
    activeSession,
    todayCheckIn,
    recentSlips,
    dailyUsage: {
      date: today,
      urgeSurfs: { used: urgeToday, cap: LIMITS_AND_COOLDOWNS.urgeSurfDailyCap },
      focusSessions: { used: focusToday, cap: LIMITS_AND_COOLDOWNS.focusDailyCap },
      starterSteps: { used: starterToday, cap: LIMITS_AND_COOLDOWNS.starterStepDailyCap },
    },
    user: req.user.toPublic(),
  });
});

obstaclesRouter.post("/onboard", async (req, res) => {
  const { obstacles = [] } = req.body || {};
  if (!Array.isArray(obstacles) || obstacles.length === 0) {
    return res.status(400).json({ error: "Pick at least one obstacle to begin." });
  }
  if (obstacles.length > 7) {
    return res.status(400).json({ error: "Pick up to 7 obstacles at a time." });
  }

  const created = [];
  for (const item of obstacles) {
    const key = typeof item === "string" ? item : item?.key;
    if (!OBSTACLE_KEYS.includes(key)) {
      return res.status(400).json({ error: `Invalid obstacle key: ${key}` });
    }
    const preset = presetByKey(key);
    const customName = typeof item === "object" ? String(item.name || "").trim() : "";
    const name = customName || preset?.name || "Custom Obstacle";
    const ifThenPlans = normalizeIfThenPlans(
      typeof item === "object" ? item.ifThenPlans : null,
      preset?.defaultIfThen || []
    );

    // Avoid duplicating non-custom presets if user re-runs onboarding
    if (key !== "custom") {
      const existing = await Obstacle.findOne({ user: req.user._id, key });
      if (existing) {
        existing.isActive = true;
        if (customName) existing.name = customName;
        if (typeof item === "object" && Array.isArray(item.ifThenPlans)) {
          existing.ifThenPlans = ifThenPlans;
        }
        await existing.save();
        created.push(existing);
        continue;
      }
    }

    const obs = await Obstacle.create({
      user: req.user._id,
      key,
      name,
      category: preset?.category || "custom",
      hp: preset?.defaultHp || 100,
      maxHp: preset?.defaultHp || 100,
      ifThenPlans,
    });
    created.push(obs);
  }

  req.user.obstacleOnboardingDone = true;
  await req.user.save();

  const allActive = await Obstacle.find({ user: req.user._id, isActive: true }).sort({ createdAt: 1 });
  res.status(201).json({ obstacles: allActive, user: req.user.toPublic() });
});

obstaclesRouter.post("/", async (req, res) => {
  const { key = "custom", name, ifThenPlans } = req.body || {};
  if (!OBSTACLE_KEYS.includes(key)) {
    return res.status(400).json({ error: "Invalid obstacle type" });
  }
  const preset = presetByKey(key);
  const cleanName = String(name || preset?.name || "").trim();
  if (!cleanName) return res.status(400).json({ error: "Obstacle name is required" });

  const obstacle = await Obstacle.create({
    user: req.user._id,
    key,
    name: cleanName.slice(0, 80),
    category: preset?.category || "custom",
    hp: preset?.defaultHp || 100,
    maxHp: preset?.defaultHp || 100,
    ifThenPlans: normalizeIfThenPlans(ifThenPlans, preset?.defaultIfThen || []),
  });

  if (!req.user.obstacleOnboardingDone) {
    req.user.obstacleOnboardingDone = true;
    await req.user.save();
  }

  res.status(201).json({ obstacle, user: req.user.toPublic() });
});

obstaclesRouter.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid obstacle id" });
  }
  const obstacle = await Obstacle.findOne({ _id: req.params.id, user: req.user._id });
  if (!obstacle) return res.status(404).json({ error: "Obstacle not found" });

  const { name, ifThenPlans, isActive } = req.body || {};
  if (name !== undefined) {
    const clean = String(name).trim();
    if (!clean) return res.status(400).json({ error: "Obstacle name cannot be empty" });
    obstacle.name = clean.slice(0, 80);
  }
  if (ifThenPlans !== undefined) {
    obstacle.ifThenPlans = normalizeIfThenPlans(ifThenPlans, obstacle.ifThenPlans);
  }
  if (isActive !== undefined) {
    obstacle.isActive = Boolean(isActive);
  }

  await obstacle.save();
  res.json({ obstacle });
});

obstaclesRouter.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid obstacle id" });
  }
  const obstacle = await Obstacle.findOne({ _id: req.params.id, user: req.user._id });
  if (!obstacle) return res.status(404).json({ error: "Obstacle not found" });
  obstacle.isActive = false;
  await obstacle.save();
  res.json({ ok: true });
});

obstaclesRouter.post("/urge-surf/start", async (req, res) => {
  const { obstacleId = null, note = "" } = req.body || {};
  const tz = req.user.timezone || "Asia/Kolkata";
  const now = new Date();
  const today = dateInTimezone(tz, now);

  if (obstacleId) {
    if (!mongoose.isValidObjectId(obstacleId)) {
      return res.status(400).json({ error: "Invalid obstacle id" });
    }
    const owned = await Obstacle.findOne({ _id: obstacleId, user: req.user._id, isActive: true });
    if (!owned) return res.status(404).json({ error: "Obstacle not found" });
  }

  // Close any stale active sessions so only one timer runs at a time
  await FocusSession.updateMany(
    { user: req.user._id, status: "active" },
    { $set: { status: "cancelled", endedAt: now } }
  );

  const [todayCount, lastDone] = await Promise.all([
    FocusSession.countDocuments({
      user: req.user._id,
      kind: "urge_surf",
      status: "completed",
      date: today,
      xpAwarded: { $gt: 0 },
    }),
    FocusSession.findOne({
      user: req.user._id,
      kind: "urge_surf",
      status: "completed",
      xpAwarded: { $gt: 0 },
    }).sort({ endedAt: -1 }),
  ]);

  const rateCheck = checkRateAndCap({
    todayCount,
    dailyCap: LIMITS_AND_COOLDOWNS.urgeSurfDailyCap,
    lastCompletedAt: lastDone?.endedAt || null,
    cooldownMinutes: LIMITS_AND_COOLDOWNS.urgeSurfCooldownMinutes,
    now,
  });

  const session = await FocusSession.create({
    user: req.user._id,
    kind: "urge_surf",
    obstacle: obstacleId || null,
    durationSeconds: LIMITS_AND_COOLDOWNS.urgeSurfDurationSeconds,
    startedAt: now,
    status: "active",
    date: today,
    hourOfDay: hourInTimezone(tz, now),
    note: String(note || "").trim().slice(0, 400),
  });

  res.status(201).json({
    session,
    rewardEligible: rateCheck.allowed,
    rateNotice: rateCheck.reason || "",
  });
});

obstaclesRouter.post("/urge-surf/:sessionId/complete", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.sessionId)) {
    return res.status(400).json({ error: "Invalid session id" });
  }
  const session = await FocusSession.findOne({
    _id: req.params.sessionId,
    user: req.user._id,
    kind: "urge_surf",
  });
  if (!session) return res.status(404).json({ error: "Urge surf session not found" });
  if (session.status !== "active") {
    return res.status(400).json({ error: "This urge surf session is already finished." });
  }

  const now = new Date();
  const elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(session.startedAt).getTime()) / 1000)
  );
  const earlyResisted = Boolean(req.body?.earlyResisted);

  if (!earlyResisted && elapsedSeconds < LIMITS_AND_COOLDOWNS.urgeSurfMinElapsedSeconds) {
    const remaining = LIMITS_AND_COOLDOWNS.urgeSurfMinElapsedSeconds - elapsedSeconds;
    return res.status(400).json({
      error: `Stay with the wave a little longer (${remaining}s left before XP unlocks).`,
      remainingSeconds: remaining,
    });
  }

  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz, now);

  const [todayCount, lastDone] = await Promise.all([
    FocusSession.countDocuments({
      user: req.user._id,
      kind: "urge_surf",
      status: "completed",
      date: today,
      xpAwarded: { $gt: 0 },
    }),
    FocusSession.findOne({
      user: req.user._id,
      kind: "urge_surf",
      status: "completed",
      xpAwarded: { $gt: 0 },
    }).sort({ endedAt: -1 }),
  ]);

  const rateCheck = checkRateAndCap({
    todayCount,
    dailyCap: LIMITS_AND_COOLDOWNS.urgeSurfDailyCap,
    lastCompletedAt: lastDone?.endedAt || null,
    cooldownMinutes: LIMITS_AND_COOLDOWNS.urgeSurfCooldownMinutes,
    now,
  });

  session.status = "completed";
  session.endedAt = now;
  session.elapsedSeconds = elapsedSeconds;

  let result = { xp: 0, newBadges: [], obstacle: null };
  if (!earlyResisted && rateCheck.allowed) {
    if (!req.user.obstacleStats) req.user.obstacleStats = {};
    req.user.obstacleStats.urgeSurfsCompleted =
      (req.user.obstacleStats.urgeSurfsCompleted || 0) + 1;

    result = await damageObstacleAndReward(req.user, {
      obstacleId: session.obstacle,
      damage: HP_DAMAGE.urgeSurf,
      xp: XP_REWARDS.urgeSurf,
      reason: "urge_surf",
      date: today,
    });
    session.xpAwarded = result.xp;
    session.damageDealt = result.obstacle?.damageDealt || 0;
  }

  await session.save();
  res.json({
    session,
    xp: result.xp,
    newBadges: result.newBadges,
    obstacle: result.obstacle,
    capNotice: earlyResisted ? "Urge logged without XP (finished early)." : rateCheck.reason || "",
    user: req.user.toPublic(),
  });
});

obstaclesRouter.post("/focus/start", async (req, res) => {
  const { durationMinutes = 25, taskId = null, obstacleId = null, note = "" } = req.body || {};
  const mins = Number(durationMinutes);
  if (!LIMITS_AND_COOLDOWNS.focusAllowedMinutes.includes(mins)) {
    return res.status(400).json({
      error: `durationMinutes must be one of ${LIMITS_AND_COOLDOWNS.focusAllowedMinutes.join(", ")}`,
    });
  }

  if (taskId) {
    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({ error: "Invalid task id" });
    }
    const task = await Task.findOne({ _id: taskId, user: req.user._id });
    if (!task) return res.status(404).json({ error: "Linked task not found" });
  }
  if (obstacleId) {
    if (!mongoose.isValidObjectId(obstacleId)) {
      return res.status(400).json({ error: "Invalid obstacle id" });
    }
    const obs = await Obstacle.findOne({ _id: obstacleId, user: req.user._id, isActive: true });
    if (!obs) return res.status(404).json({ error: "Obstacle not found" });
  }

  const now = new Date();
  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz, now);

  await FocusSession.updateMany(
    { user: req.user._id, status: "active" },
    { $set: { status: "cancelled", endedAt: now } }
  );

  const [todayCount, lastDone] = await Promise.all([
    FocusSession.countDocuments({
      user: req.user._id,
      kind: "focus",
      status: "completed",
      date: today,
      xpAwarded: { $gt: 0 },
    }),
    FocusSession.findOne({
      user: req.user._id,
      kind: "focus",
      status: "completed",
      xpAwarded: { $gt: 0 },
    }).sort({ endedAt: -1 }),
  ]);

  const rateCheck = checkRateAndCap({
    todayCount,
    dailyCap: LIMITS_AND_COOLDOWNS.focusDailyCap,
    lastCompletedAt: lastDone?.endedAt || null,
    cooldownMinutes: LIMITS_AND_COOLDOWNS.focusCooldownMinutes,
    now,
  });

  const session = await FocusSession.create({
    user: req.user._id,
    kind: "focus",
    task: taskId || null,
    obstacle: obstacleId || null,
    durationSeconds: mins * 60,
    startedAt: now,
    status: "active",
    date: today,
    hourOfDay: hourInTimezone(tz, now),
    note: String(note || "").trim().slice(0, 400),
  });

  res.status(201).json({
    session,
    rewardEligible: rateCheck.allowed,
    rateNotice: rateCheck.reason || "",
  });
});

obstaclesRouter.post("/focus/:sessionId/complete", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.sessionId)) {
    return res.status(400).json({ error: "Invalid session id" });
  }
  const session = await FocusSession.findOne({
    _id: req.params.sessionId,
    user: req.user._id,
    kind: "focus",
  });
  if (!session) return res.status(404).json({ error: "Focus session not found" });
  if (session.status !== "active") {
    return res.status(400).json({ error: "This focus session is already closed." });
  }

  const now = new Date();
  const elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(session.startedAt).getTime()) / 1000)
  );
  const minRequired = Math.floor(
    session.durationSeconds * LIMITS_AND_COOLDOWNS.focusMinCompletionRatio
  );
  if (elapsedSeconds < minRequired) {
    return res.status(400).json({
      error: `Focus block needs at least ${Math.ceil(minRequired / 60)} min (${minRequired - elapsedSeconds}s left).`,
      remainingSeconds: minRequired - elapsedSeconds,
    });
  }

  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz, now);
  const mins = Math.round(session.durationSeconds / 60);

  const [todayCount, lastDone] = await Promise.all([
    FocusSession.countDocuments({
      user: req.user._id,
      kind: "focus",
      status: "completed",
      date: today,
      xpAwarded: { $gt: 0 },
    }),
    FocusSession.findOne({
      user: req.user._id,
      kind: "focus",
      status: "completed",
      xpAwarded: { $gt: 0 },
    }).sort({ endedAt: -1 }),
  ]);

  const rateCheck = checkRateAndCap({
    todayCount,
    dailyCap: LIMITS_AND_COOLDOWNS.focusDailyCap,
    lastCompletedAt: lastDone?.endedAt || null,
    cooldownMinutes: LIMITS_AND_COOLDOWNS.focusCooldownMinutes,
    now,
  });

  session.status = "completed";
  session.endedAt = now;
  session.elapsedSeconds = elapsedSeconds;

  const baseXp = XP_REWARDS.focusByMinutes[mins] ?? XP_REWARDS.focusByMinutes.default;
  const baseDamage = HP_DAMAGE.focusByMinutes[mins] ?? HP_DAMAGE.focusByMinutes.default;

  let result = { xp: 0, newBadges: [], obstacle: null };
  if (rateCheck.allowed) {
    if (!req.user.obstacleStats) req.user.obstacleStats = {};
    req.user.obstacleStats.focusSessionsCompleted =
      (req.user.obstacleStats.focusSessionsCompleted || 0) + 1;
    req.user.obstacleStats.focusMinutesTotal =
      (req.user.obstacleStats.focusMinutesTotal || 0) + mins;

    result = await damageObstacleAndReward(req.user, {
      obstacleId: session.obstacle,
      damage: baseDamage,
      xp: baseXp,
      reason: "focus_session",
      date: today,
      taskId: session.task || null,
    });
    session.xpAwarded = result.xp;
    session.damageDealt = result.obstacle?.damageDealt || 0;
  }

  await session.save();

  let recovery = null;
  if (session.task) {
    const linkedTask = await Task.findOne({ _id: session.task, user: req.user._id });
    if (linkedTask?.parentSlipId) {
      recovery = await resolveFastRecovery(req.user, linkedTask.parentSlipId, now);
    }
  }

  res.json({
    session,
    xp: result.xp + (recovery?.xp || 0),
    newBadges: [...(result.newBadges || []), ...(recovery?.newBadges || [])],
    obstacle: result.obstacle,
    recovery,
    capNotice: rateCheck.reason || "",
    user: req.user.toPublic(),
  });
});

obstaclesRouter.post("/sessions/:sessionId/cancel", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.sessionId)) {
    return res.status(400).json({ error: "Invalid session id" });
  }
  const session = await FocusSession.findOne({
    _id: req.params.sessionId,
    user: req.user._id,
    status: "active",
  });
  if (!session) return res.status(404).json({ error: "Active session not found" });
  session.status = "cancelled";
  session.endedAt = new Date();
  await session.save();
  res.json({ ok: true, session });
});

obstaclesRouter.get("/check-ins", async (req, res) => {
  const days = Math.min(60, Math.max(1, Number(req.query.days) || 14));
  const checkIns = await DailyCheckIn.find({ user: req.user._id })
    .sort({ date: -1 })
    .limit(days);
  res.json({ checkIns });
});

obstaclesRouter.post("/check-in", async (req, res) => {
  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz);
  const {
    shortVideoHours = 0,
    phoneHours = 0,
    slipsCount = 0,
    mood = 3,
    energy = 3,
    obstacleInWay = "",
    tomorrowPlan = "",
  } = req.body || {};
  const date = req.body?.date ? String(req.body.date).trim() : today;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: "date must be YYYY-MM-DD" });
  }

  const svHours = Number(shortVideoHours);
  const phHours = Number(phoneHours);
  const slips = Number(slipsCount);
  const moodVal = Number(mood);
  const energyVal = Number(energy);

  if (
    !Number.isFinite(svHours) ||
    svHours < 0 ||
    svHours > 24 ||
    !Number.isFinite(phHours) ||
    phHours < 0 ||
    phHours > 24
  ) {
    return res.status(400).json({ error: "Hours must be between 0 and 24" });
  }
  if (!Number.isFinite(slips) || slips < 0 || slips > 100) {
    return res.status(400).json({ error: "slipsCount must be between 0 and 100" });
  }
  if (
    !Number.isInteger(moodVal) ||
    moodVal < 1 ||
    moodVal > 5 ||
    !Number.isInteger(energyVal) ||
    energyVal < 1 ||
    energyVal > 5
  ) {
    return res.status(400).json({ error: "Mood and energy must be whole numbers between 1 and 5" });
  }

  let checkIn = await DailyCheckIn.findOne({ user: req.user._id, date });
  const isFirstSubmission = !checkIn;

  if (!checkIn) {
    checkIn = new DailyCheckIn({ user: req.user._id, date });
  }

  checkIn.shortVideoHours = svHours;
  checkIn.phoneHours = phHours;
  checkIn.slipsCount = slips;
  checkIn.mood = moodVal;
  checkIn.energy = energyVal;
  checkIn.obstacleInWay = String(obstacleInWay || "").trim().slice(0, 600);
  checkIn.tomorrowPlan = String(tomorrowPlan || "").trim().slice(0, 600);

  let reward = { xp: 0, newBadges: [], obstacle: null };
  if (isFirstSubmission) {
    reward = await damageObstacleAndReward(req.user, {
      damage: HP_DAMAGE.dailyCheckIn,
      xp: XP_REWARDS.dailyCheckIn,
      reason: "daily_checkin",
      date,
    });
    checkIn.xpAwarded = reward.xp;
  }

  await checkIn.save();
  res.status(isFirstSubmission ? 201 : 200).json({
    checkIn,
    xp: reward.xp,
    newBadges: reward.newBadges,
    obstacle: reward.obstacle,
    user: req.user.toPublic(),
  });
});

obstaclesRouter.get("/slips", async (req, res) => {
  const slips = await SlipLog.find({ user: req.user._id })
    .sort({ occurredAt: -1 })
    .limit(25)
    .populate("comebackTask");
  res.json({ slips });
});

obstaclesRouter.post("/slips", async (req, res) => {
  const {
    obstacleId = null,
    feeling = "",
    context = "",
    createComebackTask = true,
  } = req.body || {};

  const now = new Date();
  const tz = req.user.timezone || "Asia/Kolkata";
  const date = dateInTimezone(tz, now);
  const hourOfDay = hourInTimezone(tz, now);
  const timeOfDay = bucketTimeOfDay(hourOfDay);

  let obstacle = null;
  if (obstacleId) {
    obstacle = await Obstacle.findOne({ _id: obstacleId, user: req.user._id, isActive: true });
  } else {
    obstacle = await Obstacle.findOne({ user: req.user._id, isActive: true }).sort({ createdAt: 1 });
  }

  const suggestion = buildComebackSuggestion(obstacle?.key || "", feeling);
  const slip = await SlipLog.create({
    user: req.user._id,
    obstacle: obstacle?._id || null,
    obstacleKey: obstacle?.key || "",
    occurredAt: now,
    date,
    hourOfDay,
    timeOfDay,
    feeling: String(feeling || "").trim().slice(0, 160),
    context: String(context || "").trim().slice(0, 300),
    comebackSuggestion: suggestion,
  });

  let comebackTask = null;
  if (createComebackTask) {
    comebackTask = await Task.create({
      user: req.user._id,
      title: `2-min comeback: ${suggestion.slice(0, 72)}`,
      notes: "Tiny reset task after a slip. Finish within 1 hour for a Comeback recovery bonus.",
      priority: 2,
      scheduledDate: date,
      originalDate: date,
      status: "undone",
      starterStep: suggestion,
      isComebackTask: true,
      parentSlipId: slip._id,
      obstacle: obstacle?._id || null,
    });
    slip.comebackTask = comebackTask._id;
    await slip.save();
  }

  res.status(201).json({
    slip,
    comebackTask,
    supportiveMessage:
      "Slips are data, not failure. You noticed it—take one tiny 2-minute step within the hour to claim your Comeback bonus.",
  });
});

obstaclesRouter.post("/slips/:id/recover", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid slip id" });
  }
  const slip = await SlipLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!slip) return res.status(404).json({ error: "Slip log not found" });
  if (slip.recoveredAt) {
    return res.json({
      slip,
      fastRecovery: slip.recoveryMinutes <= LIMITS_AND_COOLDOWNS.recoveryWindowMinutes,
      recoveryMinutes: slip.recoveryMinutes,
      xp: 0,
      newBadges: [],
      user: req.user.toPublic(),
    });
  }

  const result = await resolveFastRecovery(req.user, slip._id);
  res.json({
    ...result,
    user: req.user.toPublic(),
  });
});

obstaclesRouter.get("/insights", async (req, res) => {
  const insights = await getWeeklyInsightsForUser(req.user);
  res.json(insights);
});
