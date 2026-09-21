import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { notifyUser } from "../services/notify.js";
import { addDays, todayInZone } from "../utils/dates.js";

export async function carryOverUndoneTasks() {
  const users = await User.find();
  let moved = 0;

  for (const user of users) {
    const today = todayInZone(user.timezone);
    const overdue = await Task.find({
      user: user._id,
      status: "undone",
      scheduledDate: { $lt: today },
    });

    if (!overdue.length) continue;

    const alreadyToday = await Task.find({
      user: user._id,
      scheduledDate: today,
      status: "undone",
    });
    const bump = overdue.length;
    for (const existing of alreadyToday) {
      existing.priority = Math.min(5, existing.priority + bump);
      await existing.save();
    }

    overdue.sort((a, b) => a.priority - b.priority || b.carryoverCount - a.carryoverCount);

    for (let i = 0; i < overdue.length; i += 1) {
      const task = overdue[i];
      const from = task.scheduledDate;
      task.scheduledDate = today;
      task.status = "undone";
      task.priority = i + 1 <= 5 ? i + 1 : 1;
      if (i === 0) task.priority = 1;
      task.carryoverCount += 1;
      task.lastCarryoverDate = today;
      task.notifiedAt = null;
      task.history.push({
        type: "carried_over",
        note: `Moved from ${from} to ${today} as top priority`,
      });
      await task.save();
      moved += 1;
    }

    await notifyUser({
      user,
      title: `${overdue.length} unfinished task${overdue.length > 1 ? "s" : ""} rolled to today`,
      body: overdue
        .map((t) => `• ${t.title} (was ${t.originalDate === t.scheduledDate ? "" : "carried, "}originally ${t.originalDate})`)
        .join("\n") + "\nThey stay undone and sit at the top of today until you mark them done.",
    });
  }

  if (moved) console.log(`Carryover moved ${moved} task(s)`);
  return moved;
}

export function yesterdayOf(isoDate) {
  return addDays(isoDate, -1);
}
