import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { Message } from "../models/Message.js";

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

messagesRouter.get("/", async (req, res) => {
  const items = await Message.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  const unread = await Message.countDocuments({ user: req.user._id, read: false });
  res.json({ items, unread });
});

messagesRouter.get("/unread-count", async (req, res) => {
  const unread = await Message.countDocuments({ user: req.user._id, read: false });
  res.json({ unread });
});

messagesRouter.post("/read-all", async (req, res) => {
  await Message.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ ok: true });
});
