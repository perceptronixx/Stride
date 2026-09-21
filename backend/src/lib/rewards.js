import { dateInTimezone } from "./dates.js";
import { applyStreak, progressFromXp, xpForCompletion } from "./game.js";
import { addSeasonXp, currentSeason, grantBadges } from "./progress.js";
import { XpEvent } from "../models/XpEvent.js";

export async function awardCompletion(user, task) {
  const completedDate = dateInTimezone(user.timezone || "Asia/Kolkata");
  const xp = xpForCompletion(task, completedDate);
  const season = await currentSeason();
  const onTime = task.carryoverCount === 0 && task.originalDate === completedDate;

  task.status = "done";
  task.completedAt = new Date();
  task.completedDate = completedDate;
  task.xpAwarded = xp;
  await task.save();

  user.totalXp = (user.totalXp || 0) + xp;
  user.tasksCompleted = (user.tasksCompleted || 0) + 1;
  if (onTime) user.onTimeCount = (user.onTimeCount || 0) + 1;
  if (task.priority === 1) user.p1Completed = (user.p1Completed || 0) + 1;
  applyStreak(user, completedDate);

  const score = await addSeasonXp(user._id, season.key, xp, 1);
  await XpEvent.create({
    user: user._id,
    task: task._id,
    seasonKey: season.key,
    amount: xp,
    reason: "complete",
    date: completedDate,
  });

  const progress = progressFromXp(user.totalXp);
  const newBadges = await grantBadges(user, { level: progress.level, seasonXp: score.xp });
  await user.save();
  return { xp, newBadges, season };
}

export async function revokeCompletion(user, task) {
  const xp = task.xpAwarded || 0;
  const season = await currentSeason();
  const wasOnTime = task.carryoverCount === 0 && task.originalDate === task.completedDate;
  if (xp) {
    user.totalXp = Math.max(0, (user.totalXp || 0) - xp);
    await addSeasonXp(user._id, season.key, -xp, task.status === "done" ? -1 : 0);
    await XpEvent.create({
      user: user._id,
      task: task._id,
      seasonKey: season.key,
      amount: -xp,
      reason: "reopen",
      date: dateInTimezone(user.timezone || "Asia/Kolkata"),
    });
  }
  if (task.status === "done") {
    user.tasksCompleted = Math.max(0, (user.tasksCompleted || 0) - 1);
    if (wasOnTime) user.onTimeCount = Math.max(0, (user.onTimeCount || 0) - 1);
    if (task.priority === 1) user.p1Completed = Math.max(0, (user.p1Completed || 0) - 1);
  }
  task.status = "undone";
  task.completedAt = null;
  task.completedDate = "";
  task.xpAwarded = 0;
  await task.save();
  await user.save();
  return { xp };
}
