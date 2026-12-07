import bcrypt from "bcryptjs";
import { Router } from "express";
import { isValidTimeZone } from "../lib/dates.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { User } from "../models/User.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const { name, email, password, phone = "" } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required" });
  }
  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) return res.status(409).json({ error: "Email already registered" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user) return res.status(401).json({ error: "Invalid email or password" });
  const ok = await bcrypt.compare(password || "", user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid email or password" });
  res.json({ token: signToken(user), user: user.toPublic() });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

authRouter.patch("/me", requireAuth, async (req, res) => {
  if (req.body?.timezone !== undefined && !isValidTimeZone(String(req.body.timezone).trim())) {
    return res.status(400).json({ error: "Invalid IANA timezone (e.g. Asia/Kolkata or America/New_York)" });
  }
  const allowed = [
    "name",
    "phone",
    "timezone",
    "notifyEmail",
    "notifySms",
    "notifyInApp",
    "reminderMinutesBefore",
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      req.user[key] = key === "timezone" ? String(req.body[key]).trim() : req.body[key];
    }
  }
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});
