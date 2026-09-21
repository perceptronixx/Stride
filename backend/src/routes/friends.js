import { Router } from "express";
import { grantBadges } from "../lib/progress.js";
import { notifyUser } from "../lib/notify.js";
import { requireAuth } from "../middleware/auth.js";
import { Friendship, pairKey } from "../models/Friendship.js";
import { User } from "../models/User.js";

export const friendsRouter = Router();
friendsRouter.use(requireAuth);

friendsRouter.get("/", async (req, res) => {
  const links = await Friendship.find({
    $or: [{ requester: req.user._id }, { addressee: req.user._id }],
  }).populate("requester addressee");
  const friends = [];
  const incoming = [];
  const outgoing = [];
  for (const link of links) {
    const other = String(link.requester._id) === String(req.user._id) ? link.addressee : link.requester;
    const card = { id: link._id, user: other.toPublic(), status: link.status };
    if (link.status === "accepted") friends.push(card);
    else if (String(link.addressee._id) === String(req.user._id)) incoming.push(card);
    else outgoing.push(card);
  }
  res.json({ friends, incoming, outgoing });
});

friendsRouter.get("/search", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) return res.json({ users: [] });
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ],
  }).limit(8);
  res.json({ users: users.map((u) => ({ _id: u._id, name: u.name, email: u.email, ...u.toPublic() })) });
});

friendsRouter.post("/request", async (req, res) => {
  const targetId = req.body.userId;
  if (!targetId || String(targetId) === String(req.user._id)) {
    return res.status(400).json({ error: "Pick another player" });
  }
  const target = await User.findById(targetId);
  if (!target) return res.status(404).json({ error: "User not found" });
  const key = pairKey(req.user._id, target._id);
  let link = await Friendship.findOne({ pairKey: key });
  if (link?.status === "accepted") return res.status(409).json({ error: "Already friends" });
  if (link?.status === "pending") return res.status(409).json({ error: "Request already open" });
  link = await Friendship.create({
    pairKey: key,
    requester: req.user._id,
    addressee: target._id,
    status: "pending",
  });
  await notifyUser(target, {
    title: `${req.user.name} challenged you to a season`,
    body: "Open Friends to accept and compete on the same leaderboard.",
    kind: "friend",
  });
  res.status(201).json({ ok: true, id: link._id });
});

friendsRouter.post("/:id/accept", async (req, res) => {
  const link = await Friendship.findOne({ _id: req.params.id, addressee: req.user._id, status: "pending" });
  if (!link) return res.status(404).json({ error: "Request not found" });
  link.status = "accepted";
  await link.save();
  const other = await User.findById(link.requester);
  await grantBadges(req.user, { hasFriend: true, level: req.user.toPublic().level });
  await req.user.save();
  if (other) {
    await grantBadges(other, { hasFriend: true, level: other.toPublic().level });
    await other.save();
    await notifyUser(other, {
      title: `${req.user.name} accepted`,
      body: "You are now competing in the same season circle.",
      kind: "friend",
    });
  }
  res.json({ ok: true, user: req.user.toPublic() });
});

friendsRouter.post("/:id/decline", async (req, res) => {
  await Friendship.deleteOne({
    _id: req.params.id,
    $or: [{ addressee: req.user._id }, { requester: req.user._id }],
    status: "pending",
  });
  res.json({ ok: true });
});

friendsRouter.delete("/:id", async (req, res) => {
  await Friendship.deleteOne({
    _id: req.params.id,
    status: "accepted",
    $or: [{ addressee: req.user._id }, { requester: req.user._id }],
  });
  res.json({ ok: true });
});
