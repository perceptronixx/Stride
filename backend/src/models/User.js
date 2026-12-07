import mongoose from "mongoose";
import { levelTitle, progressFromXp } from "../lib/game.js";

const badgeSchema = new mongoose.Schema(
  {
    key: String,
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
      maxlength: 32,
    },
    avatar: { type: String, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: "" },
    timezone: { type: String, default: "Asia/Kolkata" },
    notifyEmail: { type: Boolean, default: false },
    notifySms: { type: Boolean, default: false },
    notifyInApp: { type: Boolean, default: true },
    reminderMinutesBefore: { type: Number, default: 15, min: 0, max: 180 },
    lastCarryoverDate: { type: String, default: "" },
    totalXp: { type: Number, default: 0 },
    tasksCompleted: { type: Number, default: 0 },
    onTimeCount: { type: Number, default: 0 },
    p1Completed: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: "" },
    streakFreezes: { type: Number, default: 1, min: 0, max: 5 },
    lastFreezeUsedDate: { type: String, default: "" },
    lastFreezeEarnedStreak: { type: Number, default: 0 },
    obstacleOnboardingDone: { type: Boolean, default: false },
    obstacleStats: {
      obstaclesDefeated: { type: Number, default: 0 },
      urgeSurfsCompleted: { type: Number, default: 0 },
      focusSessionsCompleted: { type: Number, default: 0 },
      focusMinutesTotal: { type: Number, default: 0 },
      fastRecoveries: { type: Number, default: 0 },
    },
    badges: { type: [badgeSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  const progress = progressFromXp(this.totalXp || 0);
  const stats = this.obstacleStats || {};
  return {
    _id: this._id,
    name: this.name,
    username: this.username || "",
    avatar: this.avatar || "",
    email: this.email,
    phone: this.phone,
    timezone: this.timezone,
    notifyEmail: this.notifyEmail,
    notifySms: this.notifySms,
    notifyInApp: this.notifyInApp,
    reminderMinutesBefore: this.reminderMinutesBefore,
    totalXp: progress.totalXp,
    level: progress.level,
    levelTitle: levelTitle(progress.level),
    xpIntoLevel: progress.xpIntoLevel,
    xpForNext: progress.xpForNext,
    createdAt: this.createdAt || null,
    tasksCompleted: this.tasksCompleted || 0,
    onTimeCount: this.onTimeCount || 0,
    currentStreak: this.currentStreak || 0,
    longestStreak: this.longestStreak || 0,
    lastActiveDate: this.lastActiveDate || "",
    streakFreezes: this.streakFreezes ?? 1,
    lastFreezeUsedDate: this.lastFreezeUsedDate || "",
    obstacleOnboardingDone: Boolean(this.obstacleOnboardingDone),
    obstacleStats: {
      obstaclesDefeated: stats.obstaclesDefeated || 0,
      urgeSurfsCompleted: stats.urgeSurfsCompleted || 0,
      focusSessionsCompleted: stats.focusSessionsCompleted || 0,
      focusMinutesTotal: stats.focusMinutesTotal || 0,
      fastRecoveries: stats.fastRecoveries || 0,
    },
    badges: this.badges || [],
  };
};

export const User = mongoose.model("User", userSchema);
