import assert from "node:assert/strict";
import http from "node:http";
import test, { afterEach, mock } from "node:test";
import bcrypt from "bcryptjs";
import express from "express";
import mongoose from "mongoose";
import { signToken } from "../middleware/auth.js";
import { DailyCheckIn } from "../models/DailyCheckIn.js";
import { FocusSession } from "../models/FocusSession.js";
import { Friendship } from "../models/Friendship.js";
import { Message } from "../models/Message.js";
import { Obstacle } from "../models/Obstacle.js";
import { Season } from "../models/Season.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { SlipLog } from "../models/SlipLog.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { XpEvent } from "../models/XpEvent.js";
import { accountRouter } from "./account.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-account";

function makeTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/account", accountRouter);
  app.use((err, _req, res, _next) => {
    res.status(500).json({ error: err.message });
  });
  return app;
}

async function withServer(fn) {
  const server = http.createServer(makeTestApp());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function makeUserDoc(passwordHash = "hashed") {
  const userId = new mongoose.Types.ObjectId();
  const doc = new User({
    _id: userId,
    name: "Account Tester",
    email: "acct@example.com",
    passwordHash,
    timezone: "Asia/Kolkata",
    totalXp: 150,
    tasksCompleted: 2,
    onTimeCount: 1,
    currentStreak: 2,
    longestStreak: 2,
    streakFreezes: 1,
    badges: [{ key: "first_clear", earnedAt: new Date("2026-12-01T10:00:00Z") }],
  });
  doc.save = async () => doc;
  return doc;
}

afterEach(() => {
  mock.restoreAll();
});

test("GET /api/account/summary requires auth and returns full summary", async () => {
  const userDoc = makeUserDoc();
  mock.method(User, "findById", async (id) => (String(id) === String(userDoc._id) ? userDoc : null));
  mock.method(Season, "findOneAndUpdate", async () => ({
    key: "2026-12",
    name: "December 2026 Season",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
  }));
  mock.method(Task, "find", () => ({
    select: () => ({
      lean: async () => [
        {
          priority: 1,
          status: "done",
          originalDate: "2026-12-07",
          completedDate: "2026-12-07",
          carryoverCount: 0,
          completedAt: new Date("2026-12-07T10:00:00Z"),
          xp: { base: 55, earned: 75, awarded: true },
        },
      ],
    }),
  }));
  mock.method(XpEvent, "find", () => ({
    select: () => ({
      lean: async () => [{ amount: 75, reason: "complete", date: "2026-12-07" }],
    }),
  }));
  mock.method(SeasonScore, "find", () => ({
    lean: async () => [{ seasonKey: "2026-12", xp: 75, tasksCompleted: 1 }],
  }));
  mock.method(SeasonScore, "countDocuments", async () => 3);
  mock.method(Friendship, "countDocuments", async () => 2);

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/account/summary`);
    assert.equal(unauth.status, 401);

    const res = await fetch(`${baseUrl}/api/account/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.profile.name, "Account Tester");
    assert.equal(body.stats.totalXp, 150);
    assert.equal(body.arenaAndFriends.currentRank, 4);
    assert.equal(body.arenaAndFriends.friendsCount, 2);
    assert.equal(body.streaks.heatmap.length, 84);
  });
});

test("PATCH /api/account/profile validates username & avatar and updates user", async () => {
  const userDoc = makeUserDoc();
  mock.method(User, "findById", async (id) => (String(id) === String(userDoc._id) ? userDoc : null));
  mock.method(User, "findOne", async ({ username }) =>
    username === "taken_name" ? { _id: new mongoose.Types.ObjectId() } : null
  );

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const badUser = await fetch(`${baseUrl}/api/account/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username: "x!" }),
    });
    assert.equal(badUser.status, 400);

    const takenUser = await fetch(`${baseUrl}/api/account/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username: "taken_name" }),
    });
    assert.equal(takenUser.status, 409);

    const badAvatar = await fetch(`${baseUrl}/api/account/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ avatar: "https://not-allowed-data.example/x.png" }),
    });
    assert.equal(badAvatar.status, 400);

    const ok = await fetch(`${baseUrl}/api/account/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: "Aria Updated",
        username: "aria_ok",
        avatar: "data:image/png;base64,AAAA",
      }),
    });
    assert.equal(ok.status, 200);
    const data = await ok.json();
    assert.equal(data.user.name, "Aria Updated");
    assert.equal(data.user.username, "aria_ok");

    userDoc.save = async () => {
      const err = new Error("duplicate");
      err.code = 11000;
      throw err;
    };
    const raceDup = await fetch(`${baseUrl}/api/account/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username: "aria_race" }),
    });
    assert.equal(raceDup.status, 409);
  });
});

test("POST /api/account/password, GET /export, and DELETE /api/account work safely", async () => {
  const hash = await bcrypt.hash("old-pass-123", 10);
  const userDoc = makeUserDoc(hash);
  mock.method(User, "findById", async (id) => (String(id) === String(userDoc._id) ? userDoc : null));
  mock.method(Task, "find", () => ({
    sort: () => ({
      lean: async () => [{ title: "=FormulaTask", status: "done", priority: 1, scheduledDate: "2026-12-07", originalDate: "2026-12-07" }],
    }),
  }));
  mock.method(XpEvent, "find", () => ({ sort: () => ({ lean: async () => [] }) }));
  mock.method(SeasonScore, "find", () => ({ lean: async () => [] }));
  mock.method(Obstacle, "find", () => ({ lean: async () => [] }));
  mock.method(DailyCheckIn, "find", () => ({ sort: () => ({ lean: async () => [] }) }));
  mock.method(SlipLog, "find", () => ({ sort: () => ({ lean: async () => [] }) }));

  for (const Model of [Task, XpEvent, SeasonScore, Friendship, Message, Obstacle, FocusSession, DailyCheckIn, SlipLog]) {
    mock.method(Model, "deleteMany", async () => ({ deletedCount: 1 }));
  }
  let deletedUser = false;
  mock.method(User, "deleteOne", async () => {
    deletedUser = true;
    return { deletedCount: 1 };
  });

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const csvRes = await fetch(`${baseUrl}/api/account/export?format=csv`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.match(csvText, /"'=FormulaTask"/);

    const wrongPw = await fetch(`${baseUrl}/api/account/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword: "wrong", newPassword: "new-pass-456" }),
    });
    assert.equal(wrongPw.status, 401);

    const okPw = await fetch(`${baseUrl}/api/account/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword: "old-pass-123", newPassword: "new-pass-456" }),
    });
    assert.equal(okPw.status, 200);

    const badConfirm = await fetch(`${baseUrl}/api/account`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ confirmText: "nope", password: "new-pass-456" }),
    });
    assert.equal(badConfirm.status, 400);

    const okDel = await fetch(`${baseUrl}/api/account`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ confirmText: "DELETE", password: "new-pass-456" }),
    });
    assert.equal(okDel.status, 200);
    assert.equal(deletedUser, true);
  });
});
