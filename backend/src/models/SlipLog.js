import mongoose from "mongoose";

// Strictly private to the owning user. Never expose in leaderboards, friends, or User.toPublic().
const slipLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    obstacle: { type: mongoose.Schema.Types.ObjectId, ref: "Obstacle", default: null },
    obstacleKey: { type: String, default: "" },
    occurredAt: { type: Date, default: Date.now, required: true },
    date: { type: String, required: true },
    hourOfDay: { type: Number, min: 0, max: 23, required: true },
    timeOfDay: {
      type: String,
      enum: ["morning", "afternoon", "evening", "late_night"],
      required: true,
    },
    feeling: { type: String, default: "", trim: true, maxlength: 160 },
    context: { type: String, default: "", trim: true, maxlength: 300 },
    comebackTask: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    comebackSuggestion: { type: String, default: "", trim: true, maxlength: 220 },
    recoveredAt: { type: Date, default: null },
    recoveryMinutes: { type: Number, default: null, min: 0 },
    recoveryXpAwarded: { type: Number, default: 0, min: 0 },
    schemaVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

slipLogSchema.index({ user: 1, occurredAt: -1 });
slipLogSchema.index({ user: 1, date: -1 });

export const SlipLog = mongoose.model("SlipLog", slipLogSchema);
