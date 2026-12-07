import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    kind: {
      type: String,
      enum: ["reminder", "carryover", "system", "badge", "friend", "season", "xp", "streak_freeze", "obstacle"],
      default: "system",
    },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.index({ user: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);
