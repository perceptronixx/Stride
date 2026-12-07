import dotenv from "dotenv";
import mongoose from "mongoose";
import { STREAK_FREEZE } from "../src/config/obstacleConfig.js";
import { DailyCheckIn } from "../src/models/DailyCheckIn.js";
import { FocusSession } from "../src/models/FocusSession.js";
import { Obstacle } from "../src/models/Obstacle.js";
import { SlipLog } from "../src/models/SlipLog.js";
import { Task } from "../src/models/Task.js";
import { User } from "../src/models/User.js";

dotenv.config();

const MONGO_URI = (process.env.MONGO_URI || "mongodb://127.0.0.1:27017/stride").trim();

export async function runMigration() {
  const userUpdates = await Promise.all([
    User.updateMany(
      { streakFreezes: { $exists: false } },
      { $set: { streakFreezes: STREAK_FREEZE.initialFreezes } }
    ),
    User.updateMany(
      { lastFreezeUsedDate: { $exists: false } },
      { $set: { lastFreezeUsedDate: "" } }
    ),
    User.updateMany(
      { lastFreezeEarnedStreak: { $exists: false } },
      { $set: { lastFreezeEarnedStreak: 0 } }
    ),
    User.updateMany(
      { obstacleOnboardingDone: { $exists: false } },
      { $set: { obstacleOnboardingDone: false } }
    ),
    User.updateMany(
      { obstacleStats: { $exists: false } },
      {
        $set: {
          obstacleStats: {
            obstaclesDefeated: 0,
            urgeSurfsCompleted: 0,
            focusSessionsCompleted: 0,
            focusMinutesTotal: 0,
            fastRecoveries: 0,
          },
        },
      }
    ),
  ]);

  const taskUpdates = await Promise.all([
    Task.updateMany({ starterStep: { $exists: false } }, { $set: { starterStep: "" } }),
    Task.updateMany({ microSteps: { $exists: false } }, { $set: { microSteps: [] } }),
    Task.updateMany({ startedAt: { $exists: false } }, { $set: { startedAt: null } }),
    Task.updateMany({ starterXpAwarded: { $exists: false } }, { $set: { starterXpAwarded: false } }),
    Task.updateMany({ isComebackTask: { $exists: false } }, { $set: { isComebackTask: false } }),
    Task.updateMany({ parentSlipId: { $exists: false } }, { $set: { parentSlipId: null } }),
    Task.updateMany({ obstacle: { $exists: false } }, { $set: { obstacle: null } }),
  ]);

  await Promise.all([
    Obstacle.syncIndexes(),
    FocusSession.syncIndexes(),
    DailyCheckIn.syncIndexes(),
    SlipLog.syncIndexes(),
    User.syncIndexes(),
    Task.syncIndexes(),
  ]);

  return {
    usersModified: userUpdates.reduce((sum, r) => sum + (r.modifiedCount || 0), 0),
    tasksModified: taskUpdates.reduce((sum, r) => sum + (r.modifiedCount || 0), 0),
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("migrate_obstacle_slayer.js")) {
  await mongoose.connect(MONGO_URI);
  try {
    const summary = await runMigration();
    console.log("Obstacle Slayer migration complete:", summary);
  } finally {
    await mongoose.disconnect();
  }
}
