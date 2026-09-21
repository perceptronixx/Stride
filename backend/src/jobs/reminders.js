import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { notifyUser } from "../services/notify.js";
import { minutesUntilDue, todayInZone } from "../utils/dates.js";

export async function sendDueReminders() {
  const users = await User.find();
  let sent = 0;

  for (const user of users) {
    const today = todayInZone(user.timezone);
    const lead = Number(user.reminderMinutesBefore ?? 15);
    const tasks = await Task.find({
      user: user._id,
      status: "undone",
      scheduledDate: today,
      dueTime: { $ne: "" },
      notifiedAt: null,
    });

    for (const task of tasks) {
      const mins = minutesUntilDue(task.dueTime, user.timezone);
      if (mins === null) continue;
      if (mins > lead) continue;
      if (mins < -30) continue;

      await notifyUser({
        user,
        task,
        title: `Due soon: ${task.title}`,
        body: `Priority ${task.priority} at ${task.dueTime} (${user.timezone}). Open Day Scheduler and mark it done when finished.`,
      });
      task.notifiedAt = new Date();
      await task.save();
      sent += 1;
    }
  }

  if (sent) console.log(`Sent ${sent} reminder(s)`);
  return sent;
}
