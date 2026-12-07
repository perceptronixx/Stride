import { Router } from "express";
import mongoose from "mongoose";
import { HP_DAMAGE, LIMITS_AND_COOLDOWNS, XP_REWARDS } from "../config/obstacleConfig.js";
import { requireAuth } from "../middleware/auth.js";
import { Task } from "../models/Task.js";
import {
  damageObstacleAndReward,
  generateTaskBreakdown,
  resolveFastRecovery,
} from "../services/obstacleService.js";
import {
  canEarnXP,
  calculateTaskXp,
  awardTaskXp,
  revokeTaskXp,
  isTaskCompleted,
  MIN_REFLECTION_LENGTH,
} from "../services/xpService.js";
import { dateInTimezone } from "../lib/dates.js";

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

tasksRouter.get("/month", async (req, res) => {
  const month = String(req.query.month || "");
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: "month must be YYYY-MM" });
  }
  const start = `${month}-01`;
  const end = `${month}-31`;
  const rows = await Task.aggregate([
    { $match: { user: req.user._id, scheduledDate: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: "$scheduledDate",
        undone: { $sum: { $cond: [{ $eq: ["$status", "undone"] }, 1, 0] } },
        done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
        xp: { $sum: "$xpAwarded" },
      },
    },
  ]);
  const days = {};
  for (const row of rows) days[row._id] = { undone: row.undone, done: row.done, xp: row.xp };
  res.json({ days });
});

tasksRouter.get("/archive", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 20;
  const filter = { user: req.user._id };
  if (req.query.status === "undone" || req.query.status === "done") {
    filter.status = req.query.status;
  }
  if (req.query.q) {
    filter.title = { $regex: String(req.query.q), $options: "i" };
  }
  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ scheduledDate: -1, priority: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter),
  ]);
  res.json({ items, total, page });
});

tasksRouter.get("/", async (req, res) => {
  const date = String(req.query.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: "date must be YYYY-MM-DD" });
  }
  const tasks = await Task.find({ user: req.user._id, scheduledDate: date }).sort({
    status: -1,
    priority: 1,
    dueTime: 1,
    createdAt: 1,
  });
  res.json({ tasks });
});

tasksRouter.post("/", async (req, res) => {
  const { title, notes = "", dueTime = "", priority = 2, scheduledDate } = req.body || {};
  if (!title || !scheduledDate) {
    return res.status(400).json({ error: "Title and scheduledDate are required" });
  }
  const task = await Task.create({
    user: req.user._id,
    title,
    notes,
    dueTime,
    priority: Number(priority),
    scheduledDate,
    originalDate: scheduledDate,
    status: "undone",
  });
  res.status(201).json({ task });
});

tasksRouter.patch("/:id", async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (task.status === "done") {
    return res.status(400).json({ error: "Reopen a task before editing it" });
  }
  const allowed = ["title", "notes", "dueTime", "priority", "scheduledDate"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) task[key] = req.body[key];
  }
  await task.save();
  res.json({ task });
});

tasksRouter.delete("/:id", async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (isTaskCompleted(task)) await revokeTaskXp(req.user, task);
  await Task.deleteOne({ _id: task._id });
  res.json({ ok: true, user: req.user.toPublic() });
});

async function handleComplete(req, res) {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });

  if (isTaskCompleted(task)) {
    return res.json({
      task,
      user: req.user.toPublic(),
      xp: {
        awarded: Boolean(task.xp?.awarded),
        earned: task.xp?.earned || task.xpAwarded || 0,
      },
      newBadges: [],
    });
  }

  const completedDate = dateInTimezone(req.user.timezone || "Asia/Kolkata");
  const { base } = calculateTaskXp(task, completedDate);

  task.status = "done";
  task.completedAt = new Date();
  task.completedDate = completedDate;
  if (!task.xp) {
    task.xp = { base: 0, earned: 0, awarded: false };
  }
  task.xp.base = base;
  // Important: xp.awarded remains false until valid reflection is submitted!
  await task.save();

  res.json({
    task,
    user: req.user.toPublic(),
    xp: {
      awarded: false,
      earned: 0,
      reason: "Reflection incomplete",
    },
    newBadges: [],
  });
}
tasksRouter.post("/:id/complete", handleComplete);
tasksRouter.patch("/:id/complete", handleComplete);

async function handleReflection(req, res) {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });

  if (!isTaskCompleted(task)) {
    return res.status(400).json({ error: "Task must be marked completed before submitting reflection" });
  }

  const { learned = "", accomplished = "", problemsFaced = "" } = req.body || {};

  if (!task.reflection) task.reflection = {};
  task.reflection.learned = String(learned).trim();
  task.reflection.accomplished = String(accomplished).trim();
  task.reflection.problemsFaced = String(problemsFaced).trim();
  task.reflection.submittedAt = new Date();

  // Critical anti-duplication rule: if XP was already awarded, do not award again
  if (task.xp?.awarded) {
    await task.save();
    return res.json({
      task,
      user: req.user.toPublic(),
      xp: {
        awarded: false,
        earned: 0,
        reason: "XP was already awarded for this task",
      },
      newBadges: [],
    });
  }

  // Determine whether XP can be awarded
  if (canEarnXP(task)) {
    const reward = await awardTaskXp(req.user, task);
    return res.json({
      task,
      user: req.user.toPublic(),
      xp: {
        awarded: true,
        earned: reward.earned,
      },
      newBadges: reward.newBadges || [],
      obstacle: reward.obstacleUpdate || null,
      recovery: reward.recoveryUpdate || null,
    });
  }

  // Reflection incomplete (e.g. fields < MIN_REFLECTION_LENGTH)
  await task.save();
  return res.json({
    task,
    user: req.user.toPublic(),
    xp: {
      awarded: false,
      earned: 0,
      reason: `Add what you learned and what you accomplished (at least ${MIN_REFLECTION_LENGTH} characters each) to earn XP.`,
    },
    newBadges: [],
  });
}
tasksRouter.patch("/:id/reflection", handleReflection);
tasksRouter.post("/:id/reflection", handleReflection);

async function handleReopen(req, res) {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (task.status === "undone") return res.json({ task, user: req.user.toPublic() });
  await revokeTaskXp(req.user, task);
  res.json({ task, user: req.user.toPublic() });
}
tasksRouter.post("/:id/reopen", handleReopen);
tasksRouter.patch("/:id/reopen", handleReopen);

tasksRouter.post("/:id/breakdown", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid task id" });
  }
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });

  const refresh = Boolean(req.body?.refresh);
  if (!refresh && task.starterStep && Array.isArray(task.microSteps) && task.microSteps.length >= 3) {
    return res.json({
      task,
      breakdown: {
        source: "cached",
        starterStep: task.starterStep,
        microSteps: task.microSteps.map((s) => s.text),
      },
    });
  }

  const breakdown = await generateTaskBreakdown(task);
  task.starterStep = breakdown.starterStep;
  task.microSteps = breakdown.microSteps.map((text) => ({ text, done: false }));
  await task.save();

  res.json({ task, breakdown });
});

tasksRouter.patch("/:id/micro-steps/:stepIndex", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid task id" });
  }
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });
  const idx = Number(req.params.stepIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= (task.microSteps?.length || 0)) {
    return res.status(400).json({ error: "Invalid micro-step index" });
  }
  task.microSteps[idx].done =
    req.body?.done !== undefined ? Boolean(req.body.done) : !task.microSteps[idx].done;
  await task.save();
  res.json({ task });
});

tasksRouter.post("/:id/start-step", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid task id" });
  }
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ error: "Task not found" });

  const now = new Date();
  if (!task.startedAt) task.startedAt = now;

  const tz = req.user.timezone || "Asia/Kolkata";
  const today = dateInTimezone(tz, now);

  let reward = { xp: 0, newBadges: [], obstacle: null };
  let capNotice = "";
  if (!task.starterXpAwarded) {
    const usedToday = await Task.countDocuments({
      user: req.user._id,
      scheduledDate: today,
      starterXpAwarded: true,
    });
    if (usedToday < LIMITS_AND_COOLDOWNS.starterStepDailyCap) {
      task.starterXpAwarded = true;
      reward = await damageObstacleAndReward(req.user, {
        obstacleId: task.obstacle,
        damage: HP_DAMAGE.starterStep,
        xp: XP_REWARDS.starterStep,
        reason: "starter_step",
        date: today,
        taskId: task._id,
      });
    } else {
      capNotice = `Daily starter-step XP cap (${LIMITS_AND_COOLDOWNS.starterStepDailyCap}/day) reached—momentum still counts!`;
    }
  }

  await task.save();

  let recovery = null;
  if (task.parentSlipId) {
    recovery = await resolveFastRecovery(req.user, task.parentSlipId, now);
  }

  res.json({
    task,
    xp: reward.xp + (recovery?.xp || 0),
    newBadges: [...(reward.newBadges || []), ...(recovery?.newBadges || [])],
    obstacle: reward.obstacle,
    recovery,
    capNotice,
    user: req.user.toPublic(),
  });
});
