import cron from "node-cron";
import { dateInTimezone, minutesFromHhmm, shiftIsoDate, timeInTimezone } from "../lib/dates.js";
import { notifyUser } from "../lib/notify.js";
import { ensureCurrentSeason } from "../lib/progress.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";

async function runCarryovers() {
  const users = await User.find();
  for (const user of users) {
    const today = dateInTimezone(user.timezone || "Asia/Kolkata");
    if (user.lastCarryoverDate === today) continue;

    const overdue = await Task.find({
      user: user._id,
      status: "undone",
      scheduledDate: { $lt: today },
    });

    for (const task of overdue) {
      const from = task.scheduledDate;
      task.scheduledDate = today;
      task.priority = 1;
      task.carryoverCount += 1;
      await task.save();
      await notifyUser(user, {
        title: "Task carried to today",
        body: `"${task.title}" was still open from ${from}. It is now P1 on ${today}.`,
        kind: "carryover",
        task: task._id,
      });
    }

    const yesterday = shiftIsoDate(today, -1);
    const twoDaysAgo = shiftIsoDate(today, -2);
    if (user.lastActiveDate && user.lastActiveDate < yesterday) {
      if (user.lastActiveDate === twoDaysAgo && user.lastFreezeUsedDate === yesterday) {
        // Already protected by a streak freeze for yesterday
      } else if (
        user.lastActiveDate === twoDaysAgo &&
        (user.streakFreezes ?? 0) > 0 &&
        (user.currentStreak || 0) > 0
      ) {
        user.streakFreezes = Math.max(0, (user.streakFreezes ?? 0) - 1);
        user.lastFreezeUsedDate = yesterday;
        await notifyUser(user, {
          title: "Streak Freeze kept your streak alive",
          body: `Your ${user.currentStreak}-day streak was shielded for ${yesterday}. Complete one step today to keep building!`,
          kind: "streak_freeze",
        });
      } else {
        user.currentStreak = 0;
      }
    }
    user.lastCarryoverDate = today;
    await user.save();
  }
}

async function runReminders() {
  const users = await User.find();
  for (const user of users) {
    const tz = user.timezone || "Asia/Kolkata";
    const today = dateInTimezone(tz);
    const nowMinutes = minutesFromHhmm(timeInTimezone(tz));
    if (nowMinutes == null) continue;

    const dueSoon = await Task.find({
      user: user._id,
      status: "undone",
      scheduledDate: today,
      dueTime: { $ne: "" },
    });

    for (const task of dueSoon) {
      const due = minutesFromHhmm(task.dueTime);
      if (due == null) continue;
      const remindAt = Math.max(0, due - (user.reminderMinutesBefore ?? 15));
      if (nowMinutes < remindAt) continue;
      if (task.reminderSentDate === today) continue;

      task.reminderSentDate = today;
      await task.save();
      await notifyUser(user, {
        title: `Reminder: ${task.title}`,
        body: task.dueTime
          ? `Due at ${task.dueTime} today.${task.notes ? `\n${task.notes}` : ""}`
          : task.notes || "This task is still open.",
        kind: "reminder",
        task: task._id,
      });
    }
  }
}

export function startJobs() {
  ensureCurrentSeason().catch((err) => console.error("Season bootstrap", err));
  cron.schedule("* * * * *", async () => {
    try {
      await ensureCurrentSeason();
      await runCarryovers();
      await runReminders();
    } catch (err) {
      console.error("Scheduler error", err);
    }
  });
}
