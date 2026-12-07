import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { OBSTACLE_PRESETS } from "../src/config/obstacleConfig.js";
import { dateInTimezone, shiftIsoDate } from "../src/lib/dates.js";
import { DailyCheckIn } from "../src/models/DailyCheckIn.js";
import { FocusSession } from "../src/models/FocusSession.js";
import { Obstacle } from "../src/models/Obstacle.js";
import { SlipLog } from "../src/models/SlipLog.js";
import { Task } from "../src/models/Task.js";
import { User } from "../src/models/User.js";

dotenv.config();

const MONGO_URI = (process.env.MONGO_URI || "mongodb://127.0.0.1:27017/stride").trim();

async function seed() {
  await mongoose.connect(MONGO_URI);
  try {
    const email = "slayer-demo@stride.local";
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: "Demo Slayer",
        email,
        passwordHash: await bcrypt.hash("stride-demo-123", 10),
        timezone: "Asia/Kolkata",
        totalXp: 140,
        currentStreak: 3,
        longestStreak: 5,
        streakFreezes: 1,
        obstacleOnboardingDone: true,
        obstacleStats: {
          obstaclesDefeated: 1,
          urgeSurfsCompleted: 2,
          focusSessionsCompleted: 3,
          focusMinutesTotal: 75,
          fastRecoveries: 1,
        },
      });
    }

    const existingObstacles = await Obstacle.countDocuments({ user: user._id });
    let primaryObstacle = null;
    if (existingObstacles === 0) {
      const picks = OBSTACLE_PRESETS.filter((p) => ["doom_scrolling", "procrastination", "avoidance"].includes(p.key));
      const created = await Obstacle.insertMany(
        picks.map((p, idx) => ({
          user: user._id,
          key: p.key,
          name: p.name,
          category: p.category,
          hp: idx === 0 ? 55 : idx === 1 ? 70 : 85,
          maxHp: p.defaultHp,
          defeatsCount: idx === 0 ? 1 : 0,
          totalDamageDealt: idx === 0 ? 145 : 30,
          ifThenPlans: p.defaultIfThen,
        }))
      );
      primaryObstacle = created[0];
    } else {
      primaryObstacle = await Obstacle.findOne({ user: user._id });
    }

    const today = dateInTimezone(user.timezone || "Asia/Kolkata");
    for (let i = 6; i >= 0; i -= 1) {
      const date = shiftIsoDate(today, -i);
      await DailyCheckIn.updateOne(
        { user: user._id, date },
        {
          $setOnInsert: {
            user: user._id,
            date,
            shortVideoHours: i % 2 === 0 ? 1.5 : 0.5,
            phoneHours: i % 2 === 0 ? 4.2 : 2.8,
            slipsCount: i === 2 || i === 5 ? 1 : 0,
            mood: i % 2 === 0 ? 3 : 4,
            energy: i % 2 === 0 ? 3 : 4,
            obstacleInWay: i % 2 === 0 ? "Reels after dinner" : "Morning inertia",
            tomorrowPlan: "Leave phone in living room after 9:30 pm",
            xpAwarded: 15,
          },
        },
        { upsert: true }
      );
    }

    const existingTasks = await Task.countDocuments({ user: user._id });
    if (existingTasks === 0) {
      await Task.create({
        user: user._id,
        title: "Finish weekly study notes",
        notes: "Seeded sample task with 2-minute breakdown",
        priority: 1,
        scheduledDate: today,
        originalDate: today,
        status: "undone",
        starterStep: "Open the document and write a 1-line heading (2 min)",
        microSteps: [
          { text: "Open your notes app or editor", done: false },
          { text: "Write 3 bullet headings for the main sections", done: false },
          { text: "Draft one rough paragraph without editing", done: false },
        ],
        obstacle: primaryObstacle?._id || null,
      });
    }

    const existingSlips = await SlipLog.countDocuments({ user: user._id });
    if (existingSlips === 0 && primaryObstacle) {
      const occurredAt = new Date(Date.now() - 45 * 60 * 1000);
      await SlipLog.create({
        user: user._id,
        obstacle: primaryObstacle._id,
        obstacleKey: primaryObstacle.key,
        occurredAt,
        date: today,
        hourOfDay: 22,
        timeOfDay: "late_night",
        feeling: "tired",
        context: "Opened Shorts right after skipping evening review",
        comebackSuggestion: "Put phone face down and drink a glass of water",
      });
    }

    const existingSessions = await FocusSession.countDocuments({ user: user._id });
    if (existingSessions === 0 && primaryObstacle) {
      await FocusSession.create({
        user: user._id,
        kind: "urge_surf",
        obstacle: primaryObstacle._id,
        durationSeconds: 600,
        startedAt: new Date(Date.now() - 3600 * 1000),
        endedAt: new Date(Date.now() - 3000 * 1000),
        elapsedSeconds: 600,
        status: "completed",
        xpAwarded: 25,
        damageDealt: 25,
        date: today,
        hourOfDay: 21,
      });
    }

    console.log("Obstacle Slayer seed complete for:", email);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
