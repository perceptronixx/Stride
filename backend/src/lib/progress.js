import { monthKeyFromDate, seasonMeta } from "./dates.js";
import { BADGES } from "./game.js";
import { notifyUser } from "./notify.js";
import { Season } from "../models/Season.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { XpEvent } from "../models/XpEvent.js";

export async function ensureCurrentSeason(now = new Date()) {
  const key = monthKeyFromDate(now);
  const meta = seasonMeta(key);
  return Season.findOneAndUpdate({ key }, meta, { upsert: true, new: true, setDefaultsOnInsert: true });
}

export async function currentSeason() {
  return ensureCurrentSeason();
}

export async function addSeasonXp(userId, seasonKey, amount, completedDelta) {
  return SeasonScore.findOneAndUpdate(
    { seasonKey, user: userId },
    { $inc: { xp: amount, tasksCompleted: completedDelta } },
    { upsert: true, new: true }
  );
}

export async function grantBadges(user, extra = {}) {
  const have = new Set((user.badges || []).map((b) => b.key));
  const unlocked = [];
  const obsStats = user.obstacleStats || {};
  const checks = {
    first_clear: (user.tasksCompleted || 0) >= 1,
    on_time_five: (user.onTimeCount || 0) >= 5,
    streak_7: (user.currentStreak || 0) >= 7 || (user.longestStreak || 0) >= 7,
    streak_30: (user.currentStreak || 0) >= 30 || (user.longestStreak || 0) >= 30,
    p1_ten: (user.p1Completed || 0) >= 10,
    centurion: (user.tasksCompleted || 0) >= 100,
    level_5: (extra.level || 0) >= 5,
    level_10: (extra.level || 0) >= 10,
    socialite: Boolean(extra.hasFriend),
    season_50: (extra.seasonXp || 0) >= 50,
    first_blood: (obsStats.obstaclesDefeated || 0) >= 1,
    urge_surfer: (obsStats.urgeSurfsCompleted || 0) >= 5,
    comeback_kid: (obsStats.fastRecoveries || 0) >= 1,
    clear_path_7:
      ((user.currentStreak || 0) >= 7 || (user.longestStreak || 0) >= 7) &&
      Boolean(user.obstacleOnboardingDone || (obsStats.urgeSurfsCompleted || 0) > 0 || (obsStats.focusSessionsCompleted || 0) > 0),
  };
  for (const def of BADGES) {
    if (have.has(def.key) || !checks[def.key]) continue;
    user.badges.push({ key: def.key, earnedAt: new Date() });
    unlocked.push(def);
    await notifyUser(user, {
      title: `Badge unlocked: ${def.name}`,
      body: def.blurb,
      kind: "badge",
    });
  }
  return unlocked;
}
