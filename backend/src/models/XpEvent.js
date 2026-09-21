import mongoose from "mongoose";

const xpEventSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    seasonKey: { type: String, default: "" },
    amount: { type: Number, required: true },
    reason: { type: String, default: "complete" },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

xpEventSchema.index({ user: 1, date: 1 });

export const XpEvent = mongoose.model("XpEvent", xpEventSchema);
