import mongoose from "mongoose";

const friendshipSchema = new mongoose.Schema(
  {
    pairKey: { type: String, required: true, unique: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    addressee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending" },
  },
  { timestamps: true }
);

friendshipSchema.index({ requester: 1, status: 1 });
friendshipSchema.index({ addressee: 1, status: 1 });

export const Friendship = mongoose.model("Friendship", friendshipSchema);

export function pairKey(a, b) {
  return [String(a), String(b)].sort().join(":");
}
