import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    dueTime: { type: String, default: "" },
    priority: { type: Number, min: 1, max: 5, default: 2 },
    scheduledDate: { type: String, required: true, index: true },
    originalDate: { type: String, required: true },
    status: { type: String, enum: ["undone", "done", "completed"], default: "undone", index: true },
    carryoverCount: { type: Number, default: 0 },
    completedAt: { type: Date, default: null },
    completedDate: { type: String, default: "" },
    xpAwarded: { type: Number, default: 0 },
    reminderSentDate: { type: String, default: "" },
    reflection: {
      learned: { type: String, default: "" },
      accomplished: { type: String, default: "" },
      problemsFaced: { type: String, default: "" },
      submittedAt: { type: Date, default: null },
    },
    xp: {
      base: { type: Number, default: 0 },
      earned: { type: Number, default: 0 },
      awarded: { type: Boolean, default: false },
    },
    starterStep: { type: String, default: "" },
    microSteps: {
      type: [
        {
          text: { type: String, required: true, trim: true },
          done: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    startedAt: { type: Date, default: null },
    starterXpAwarded: { type: Boolean, default: false },
    isComebackTask: { type: Boolean, default: false },
    parentSlipId: { type: mongoose.Schema.Types.ObjectId, ref: "SlipLog", default: null },
    obstacle: { type: mongoose.Schema.Types.ObjectId, ref: "Obstacle", default: null },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, scheduledDate: 1, status: 1 });
taskSchema.index({ user: 1, completedDate: 1 });

export const Task = mongoose.model("Task", taskSchema);
