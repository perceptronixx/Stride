import mongoose from "mongoose";

// Strictly private to the owning user. Never expose in leaderboards, friends, or User.toPublic().
const dailyCheckInSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },
    shortVideoHours: { type: Number, min: 0, max: 24, default: 0 },
    phoneHours: { type: Number, min: 0, max: 24, default: 0 },
    slipsCount: { type: Number, min: 0, max: 100, default: 0 },
    mood: { type: Number, min: 1, max: 5, default: 3 },
    energy: { type: Number, min: 1, max: 5, default: 3 },
    obstacleInWay: { type: String, default: "", trim: true, maxlength: 600 },
    tomorrowPlan: { type: String, default: "", trim: true, maxlength: 600 },
    xpAwarded: { type: Number, default: 0, min: 0 },
    schemaVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

dailyCheckInSchema.index({ user: 1, date: 1 }, { unique: true });
dailyCheckInSchema.index({ user: 1, date: -1 });

export const DailyCheckIn = mongoose.model("DailyCheckIn", dailyCheckInSchema);
