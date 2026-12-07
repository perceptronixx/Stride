import mongoose from "mongoose";

const focusSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["focus", "urge_surf", "starter"], required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    obstacle: { type: mongoose.Schema.Types.ObjectId, ref: "Obstacle", default: null },
    durationSeconds: { type: Number, required: true, min: 30, max: 7200 },
    startedAt: { type: Date, required: true, default: Date.now },
    endedAt: { type: Date, default: null },
    elapsedSeconds: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["active", "completed", "cancelled"], default: "active", index: true },
    xpAwarded: { type: Number, default: 0, min: 0 },
    damageDealt: { type: Number, default: 0, min: 0 },
    date: { type: String, required: true },
    hourOfDay: { type: Number, min: 0, max: 23, default: null },
    note: { type: String, default: "", maxlength: 400 },
    schemaVersion: { type: Number, default: 1 },
  },
  { timestamps: true }
);

focusSessionSchema.index({ user: 1, kind: 1, status: 1, startedAt: -1 });
focusSessionSchema.index({ user: 1, date: 1, kind: 1 });

export const FocusSession = mongoose.model("FocusSession", focusSessionSchema);
