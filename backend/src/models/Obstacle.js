import mongoose from "mongoose";
import { OBSTACLE_KEYS } from "../config/obstacleConfig.js";

const ifThenSchema = new mongoose.Schema(
  {
    trigger: { type: String, required: true, trim: true, maxlength: 180 },
    action: { type: String, required: true, trim: true, maxlength: 220 },
  },
  { _id: true }
);

const obstacleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    key: { type: String, enum: OBSTACLE_KEYS, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: {
      type: String,
      enum: ["digital", "execution", "emotional", "energy", "mindset", "custom"],
      default: "custom",
    },
    hp: { type: Number, default: 100, min: 0 },
    maxHp: { type: Number, default: 100, min: 10 },
    defeatsCount: { type: Number, default: 0, min: 0 },
    totalDamageDealt: { type: Number, default: 0, min: 0 },
    ifThenPlans: { type: [ifThenSchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    lastDamagedAt: { type: Date, default: null },
    lastDefeatedAt: { type: Date, default: null },
    // Extensible fields for future boss weeks, skill trees, and buddy accountability
    tier: { type: String, enum: ["standard", "boss"], default: "standard" },
    skillNode: { type: String, default: "" },
    sharedWithBuddy: { type: Boolean, default: false },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    schemaVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

obstacleSchema.index({ user: 1, isActive: 1, createdAt: 1 });
obstacleSchema.index({ user: 1, key: 1 });

export const Obstacle = mongoose.model("Obstacle", obstacleSchema);
