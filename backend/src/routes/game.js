import { Router } from "express";
import { BADGES } from "../lib/game.js";
import { currentSeason } from "../lib/progress.js";
import { requireAuth } from "../middleware/auth.js";
import { Friendship } from "../models/Friendship.js";
import { Season } from "../models/Season.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { Task } from "../models/Task.js";
import { XpEvent } from "../models/XpEvent.js";

export const gameRouter = Router();
gameRouter.use(requireAuth);

function publicRow(score, meId) {
  const user = score.user;
  return {
    userId: user._id,
    name: user.name,
    xp: score.xp,
    tasksCompleted: score.tasksCompleted,
    level: user.toPublic ? user.toPublic().level : undefined,
    isYou: String(user._id) === String(meId),
    currentStreak: user.currentStreak || 0,
  };
}

gameRouter.get("/season", async (req, res) => {
  const season = await currentSeason();
  const mine = await SeasonScore.findOne({ seasonKey: season.key, user: req.user._id });
  const better = mine
    ? await SeasonScore.countDocuments({ seasonKey: season.key, xp: { $gt: mine.xp } })
    : await SeasonScore.countDocuments({ seasonKey: season.key });
  res.json({
    season,
    mine: mine || { xp: 0, tasksCompleted: 0 },
    rank: (mine ? better : better) + 1,
    badges: BADGES.map((b) => ({
      ...b,
      earned: (req.user.badges || []).some((x) => x.key === b.key),
      earnedAt: (req.user.badges || []).find((x) => x.key === b.key)?.earnedAt || null,
    })),
  });
});

gameRouter.get("/seasons", async (_req, res) => {
  const seasons = await Season.find().sort({ key: -1 }).limit(12);
  res.json({ seasons });
});

gameRouter.get("/leaderboard", async (req, res) => {
  const season = await currentSeason();
  const key = String(req.query.season || season.key);
  const scope = req.query.scope === "friends" ? "friends" : "global";
  const filter = { seasonKey: key };
  if (scope === "friends") {
    const links = await Friendship.find({
      status: "accepted",
      $or: [{ requester: req.user._id }, { addressee: req.user._id }],
    });
    const ids = new Set([String(req.user._id)]);
    for (const f of links) {
      ids.add(String(f.requester));
      ids.add(String(f.addressee));
    }
    filter.user = { $in: [...ids] };
  }
  const rows = await SeasonScore.find(filter).sort({ xp: -1, updatedAt: 1 }).limit(50).populate("user");
  res.json({
    seasonKey: key,
    scope,
    board: rows.filter((r) => r.user).map((r, i) => ({ rank: i + 1, ...publicRow(r, req.user._id) })),
  });
});

gameRouter.get("/stats", async (req, res) => {
  const season = await currentSeason();
  const mine = await SeasonScore.findOne({ seasonKey: season.key, user: req.user._id });
  const better = mine
    ? await SeasonScore.countDocuments({ seasonKey: season.key, xp: { $gt: mine.xp } })
    : await SeasonScore.countDocuments({ seasonKey: season.key });
  const since = new Date();
  since.setDate(since.getDate() - 29);
  const sinceIso = since.toISOString().slice(0, 10);
  const events = await XpEvent.find({ user: req.user._id, date: { $gte: sinceIso }, amount: { $gt: 0 } });
  const byDay = {};
  for (const ev of events) {
    byDay[ev.date] = (byDay[ev.date] || 0) + ev.amount;
  }
  const priority = await Task.aggregate([
    { $match: { user: req.user._id, status: "done" } },
    { $group: { _id: "$priority", count: { $sum: 1 }, xp: { $sum: "$xpAwarded" } } },
    { $sort: { _id: 1 } },
  ]);
  const totals = await Task.aggregate([
    { $match: { user: req.user._id } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);
  const counts = { undone: 0, done: 0 };
  for (const row of totals) counts[row._id] = row.count;
  res.json({
    user: req.user.toPublic(),
    season,
    seasonXp: mine?.xp || 0,
    seasonTasks: mine?.tasksCompleted || 0,
    rank: better + 1,
    byDay,
    priority,
    counts,
  });
});
