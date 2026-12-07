import { dateInTimezone } from "../lib/dates.js";
import { applyStreak, progressFromXp, PRIORITY_XP } from "../lib/game.js";
import { addSeasonXp, currentSeason, grantBadges } from "../lib/progress.js";
import { XP_REWARDS, HP_DAMAGE } from "../config/obstacleConfig.js";
import { XpEvent } from "../models/XpEvent.js";
import { applyHpDamageToObstacle, resolveFastRecovery, resolveTargetObstacle } from "./obstacleService.js";

// Configurable minimum length validation for reflections
export const MIN_REFLECTION_LENGTH = 20;

/**
 * Checks whether a task has been completed.
 */
export function isTaskCompleted(task) {
  return Boolean(task && (task.status === "done" || task.status === "completed"));
}

/**
 * Validates whether a task is eligible for XP award.
 * Returns true ONLY when:
 * 1. Task is completed
 * 2. What did you learn? >= MIN_REFLECTION_LENGTH
 * 3. What did you accomplish? >= MIN_REFLECTION_LENGTH
 * 4. XP has not already been awarded (anti-duplication)
 */
export function canEarnXP(task) {
  if (!isTaskCompleted(task)) return false;
  if (task.xp?.awarded) return false;

  const learned = task.reflection?.learned ? String(task.reflection.learned).trim() : "";
  const accomplished = task.reflection?.accomplished ? String(task.reflection.accomplished).trim() : "";

  return learned.length >= MIN_REFLECTION_LENGTH && accomplished.length >= MIN_REFLECTION_LENGTH;
}

/**
 * Calculates XP for a task based on priority, carryover, and timeliness.
 */
export function calculateTaskXp(task, completedDate) {
  const base = PRIORITY_XP[task.priority] || 20;
  let earned = base;
  const onTime = task.carryoverCount === 0 && task.originalDate === completedDate;
  if (onTime) {
    earned += 20;
  } else {
    earned = Math.max(6, base - task.carryoverCount * 8);
  }
  return { base, earned, onTime };
}

/**
 * Awards XP to user for a completed & verified task.
 * Critical anti-duplication rule: if task.xp.awarded is true, does nothing.
 */
export async function awardTaskXp(user, task, dateOverride = null) {
  if (task.xp?.awarded) {
    return { awarded: false, earned: 0, reason: "XP was already awarded for this task" };
  }

  const completedDate = dateOverride || task.completedDate || dateInTimezone(user.timezone || "Asia/Kolkata");
  const { base, earned, onTime } = calculateTaskXp(task, completedDate);
  const season = await currentSeason();

  // Update Task XP fields
  task.xp = {
    base,
    earned,
    awarded: true,
  };
  task.xpAwarded = earned; // backwards compatibility
  await task.save();

  // Update User progression & stats
  user.totalXp = (user.totalXp || 0) + earned;
  user.tasksCompleted = (user.tasksCompleted || 0) + 1;
  if (onTime) user.onTimeCount = (user.onTimeCount || 0) + 1;
  if (task.priority === 1) user.p1Completed = (user.p1Completed || 0) + 1;
  applyStreak(user, completedDate);

  const score = await addSeasonXp(user._id, season.key, earned, 1);
  await XpEvent.create({
    user: user._id,
    task: task._id,
    seasonKey: season.key,
    amount: earned,
    reason: "complete",
    date: completedDate,
  });

  const progress = progressFromXp(user.totalXp);
  const newBadges = await grantBadges(user, { level: progress.level, seasonXp: score.xp });
  await user.save();

  // Also deal HP damage to linked/active obstacle and resolve comeback recovery if applicable
  let obstacleUpdate = null;
  let recoveryUpdate = null;
  try {
    const obs = await resolveTargetObstacle(user._id, task.obstacle);
    if (obs) {
      const dmgRes = applyHpDamageToObstacle(obs, HP_DAMAGE.taskCompleted);
      await obs.save();
      if (dmgRes.defeated) {
        if (!user.obstacleStats) user.obstacleStats = {};
        user.obstacleStats.obstaclesDefeated = (user.obstacleStats.obstaclesDefeated || 0) + 1;
        user.totalXp += XP_REWARDS.obstacleDefeatBonus;
        await addSeasonXp(user._id, season.key, XP_REWARDS.obstacleDefeatBonus, 0);
        await XpEvent.create({
          user: user._id,
          task: task._id,
          seasonKey: season.key,
          amount: XP_REWARDS.obstacleDefeatBonus,
          reason: "obstacle_defeat",
          date: completedDate,
        });
        const extraBadges = await grantBadges(user, {
          level: progressFromXp(user.totalXp).level,
          seasonXp: score.xp + XP_REWARDS.obstacleDefeatBonus,
        });
        newBadges.push(...extraBadges);
        await user.save();
      }
      obstacleUpdate = { ...dmgRes, name: obs.name, hp: obs.hp, maxHp: obs.maxHp };
    }
    if (task.parentSlipId) {
      recoveryUpdate = await resolveFastRecovery(user, task.parentSlipId);
      if (recoveryUpdate?.newBadges?.length) newBadges.push(...recoveryUpdate.newBadges);
    }
  } catch {
    // Non-blocking: core task XP still succeeds if obstacle models aren't active
  }

  return {
    awarded: true,
    earned,
    newBadges,
    season,
    obstacleUpdate,
    recoveryUpdate,
  };
}

/**
 * Revokes XP if a task is reopened or deleted.
 */
export async function revokeTaskXp(user, task) {
  const earned = task.xp?.earned || task.xpAwarded || 0;
  const wasAwarded = task.xp?.awarded || earned > 0;
  const season = await currentSeason();
  const wasOnTime = task.carryoverCount === 0 && task.originalDate === task.completedDate;

  if (wasAwarded && earned > 0) {
    user.totalXp = Math.max(0, (user.totalXp || 0) - earned);
    await addSeasonXp(user._id, season.key, -earned, task.status === "done" ? -1 : 0);
    await XpEvent.create({
      user: user._id,
      task: task._id,
      seasonKey: season.key,
      amount: -earned,
      reason: "reopen",
      date: dateInTimezone(user.timezone || "Asia/Kolkata"),
    });

    user.tasksCompleted = Math.max(0, (user.tasksCompleted || 0) - 1);
    if (wasOnTime) user.onTimeCount = Math.max(0, (user.onTimeCount || 0) - 1);
    if (task.priority === 1) user.p1Completed = Math.max(0, (user.p1Completed || 0) - 1);
  }

  task.status = "undone";
  task.completedAt = null;
  task.completedDate = "";
  task.xp = {
    base: 0,
    earned: 0,
    awarded: false,
  };
  task.xpAwarded = 0;

  await task.save();
  await user.save();

  return { revokedXp: earned };
}
