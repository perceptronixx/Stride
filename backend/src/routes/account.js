import bcrypt from "bcryptjs";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { DailyCheckIn } from "../models/DailyCheckIn.js";
import { FocusSession } from "../models/FocusSession.js";
import { Friendship } from "../models/Friendship.js";
import { Message } from "../models/Message.js";
import { Obstacle } from "../models/Obstacle.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { SlipLog } from "../models/SlipLog.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { XpEvent } from "../models/XpEvent.js";
import { getAccountSummaryForUser } from "../services/accountService.js";

export const accountRouter = Router();
accountRouter.use(requireAuth);

const USERNAME_RE = /^[a-z0-9_]{3,24}$/;
const AVATAR_DATA_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

function csvEscape(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

accountRouter.get("/summary", async (req, res) => {
  const summary = await getAccountSummaryForUser(req.user);
  res.json(summary);
});

accountRouter.patch("/profile", async (req, res) => {
  const { name, username, avatar } = req.body || {};

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName || cleanName.length > 80) {
      return res.status(400).json({ error: "Display name must be between 1 and 80 characters" });
    }
    req.user.name = cleanName;
  }

  if (username !== undefined) {
    const cleanUsername = String(username).trim().toLowerCase().replace(/^@+/, "");
    if (!cleanUsername) {
      req.user.username = undefined;
    } else {
      if (!USERNAME_RE.test(cleanUsername)) {
        return res.status(400).json({
          error: "Username must be 3–24 characters (lowercase letters, numbers, or underscores)",
        });
      }
      const taken = await User.findOne({
        username: cleanUsername,
        _id: { $ne: req.user._id },
      });
      if (taken) {
        return res.status(409).json({ error: "Username is already taken" });
      }
      req.user.username = cleanUsername;
    }
  }

  if (avatar !== undefined) {
    const cleanAvatar = String(avatar || "").trim();
    if (!cleanAvatar) {
      req.user.avatar = "";
    } else {
      if (!AVATAR_DATA_RE.test(cleanAvatar) || cleanAvatar.length > 280000) {
        return res.status(400).json({
          error: "Avatar must be a PNG, JPEG, WEBP, or GIF image under 200 KB",
        });
      }
      req.user.avatar = cleanAvatar;
    }
  }

  try {
    await req.user.save();
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Username is already taken" });
    }
    throw err;
  }
  res.json({ user: req.user.toPublic() });
});

accountRouter.post("/password", async (req, res) => {
  const { currentPassword = "", newPassword = "" } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current password and new password are required" });
  }
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters" });
  }
  const ok = await bcrypt.compare(String(currentPassword), req.user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Current password is incorrect" });
  }
  req.user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  await req.user.save();
  res.json({ ok: true });
});

accountRouter.get("/export", async (req, res) => {
  const format = String(req.query.format || "json").toLowerCase();
  if (format !== "json" && format !== "csv") {
    return res.status(400).json({ error: "format must be json or csv" });
  }

  const [tasks, xpEvents, seasonScores, obstacles, checkIns, slips] = await Promise.all([
    Task.find({ user: req.user._id }).sort({ scheduledDate: -1 }).lean(),
    XpEvent.find({ user: req.user._id }).sort({ date: -1 }).lean(),
    SeasonScore.find({ user: req.user._id }).lean(),
    Obstacle.find({ user: req.user._id }).lean(),
    DailyCheckIn.find({ user: req.user._id }).sort({ date: -1 }).lean(),
    SlipLog.find({ user: req.user._id }).sort({ occurredAt: -1 }).lean(),
  ]);

  if (format === "csv") {
    const header = [
      "Title",
      "Status",
      "Priority",
      "ScheduledDate",
      "OriginalDate",
      "CompletedDate",
      "CarryoverCount",
      "XpEarned",
      "Learned",
      "Accomplished",
      "ProblemsFaced",
    ].join(",");

    const rows = tasks.map((t) =>
      [
        csvEscape(t.title),
        csvEscape(t.status),
        csvEscape(`P${t.priority || 2}`),
        csvEscape(t.scheduledDate),
        csvEscape(t.originalDate),
        csvEscape(t.completedDate || ""),
        csvEscape(t.carryoverCount || 0),
        csvEscape(t.xp?.earned || t.xpAwarded || 0),
        csvEscape(t.reflection?.learned || ""),
        csvEscape(t.reflection?.accomplished || ""),
        csvEscape(t.reflection?.problemsFaced || ""),
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="stride-tasks-export.csv"');
    return res.send(csv);
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: req.user.toPublic(),
    tasks,
    xpEvents,
    seasonScores,
    obstacles,
    checkIns,
    slips,
  };
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="stride-account-export.json"');
  return res.send(JSON.stringify(payload, null, 2));
});

accountRouter.delete("/", async (req, res) => {
  const { confirmText = "", password = "" } = req.body || {};
  if (String(confirmText).trim() !== "DELETE") {
    return res.status(400).json({ error: 'Type "DELETE" to confirm account deletion' });
  }
  if (!password) {
    return res.status(400).json({ error: "Password is required to delete your account" });
  }
  const ok = await bcrypt.compare(String(password), req.user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Incorrect password" });
  }

  const userId = req.user._id;
  await Promise.all([
    Task.deleteMany({ user: userId }),
    XpEvent.deleteMany({ user: userId }),
    SeasonScore.deleteMany({ user: userId }),
    Friendship.deleteMany({ $or: [{ requester: userId }, { addressee: userId }] }),
    Message.deleteMany({ user: userId }),
    Obstacle.deleteMany({ user: userId }),
    FocusSession.deleteMany({ user: userId }),
    DailyCheckIn.deleteMany({ user: userId }),
    SlipLog.deleteMany({ user: userId }),
  ]);
  await User.deleteOne({ _id: userId });

  res.json({ ok: true });
});
