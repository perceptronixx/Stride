import mongoose from "mongoose";

const seasonScoreSchema = new mongoose.Schema(
  {
    seasonKey: { type: String, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    xp: { type: Number, default: 0 },
    tasksCompleted: { type: Number, default: 0 },
  },
  { timestamps: true }
);

seasonScoreSchema.index({ seasonKey: 1, user: 1 }, { unique: true });
seasonScoreSchema.index({ seasonKey: 1, xp: -1 });

export const SeasonScore = mongoose.model("SeasonScore", seasonScoreSchema);
