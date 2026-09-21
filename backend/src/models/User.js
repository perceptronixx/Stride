import mongoose from "mongoose";
import { progressFromXp } from "../lib/game.js";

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
    badges: { type: [badgeSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  const progress = progressFromXp(this.totalXp || 0);
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    timezone: this.timezone,
    notifyEmail: this.notifyEmail,
    notifySms: this.notifySms,
    notifyInApp: this.notifyInApp,
    reminderMinutesBefore: this.reminderMinutesBefore,
    totalXp: progress.totalXp,
    level: progress.level,
    xpIntoLevel: progress.xpIntoLevel,
    xpForNext: progress.xpForNext,
    tasksCompleted: this.tasksCompleted || 0,
    onTimeCount: this.onTimeCount || 0,
    currentStreak: this.currentStreak || 0,
    longestStreak: this.longestStreak || 0,
    lastActiveDate: this.lastActiveDate || "",
    badges: this.badges || [],
  };
};

export const User = mongoose.model("User", userSchema);
