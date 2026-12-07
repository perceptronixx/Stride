import assert from "node:assert/strict";
import http from "node:http";
import test, { afterEach, mock } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { signToken } from "../middleware/auth.js";
import { DailyCheckIn } from "../models/DailyCheckIn.js";
import { FocusSession } from "../models/FocusSession.js";
import { Message } from "../models/Message.js";
import { Obstacle } from "../models/Obstacle.js";
import { Season } from "../models/Season.js";
import { SeasonScore } from "../models/SeasonScore.js";
import { SlipLog } from "../models/SlipLog.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { XpEvent } from "../models/XpEvent.js";
import { obstaclesRouter } from "./obstacles.js";
import { tasksRouter } from "./tasks.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-obstacle-slayer";

function makeTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/obstacles", obstaclesRouter);
  app.use("/api/tasks", tasksRouter);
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

function makeUserDoc() {
  const userId = new mongoose.Types.ObjectId();
  const doc = new User({
    _id: userId,
    name: "Test Slayer",
    email: "slayer@example.com",
    passwordHash: "hashed",
    timezone: "Asia/Kolkata",
    totalXp: 0,
    currentStreak: 1,
    longestStreak: 1,
    streakFreezes: 1,
    badges: [],
    obstacleStats: {
      obstaclesDefeated: 0,
      urgeSurfsCompleted: 0,
      focusSessionsCompleted: 0,
      focusMinutesTotal: 0,
      fastRecoveries: 0,
    },
  });
  doc.save = async () => doc;
  return doc;
}

function stubCoreGamification(userDoc) {
  mock.method(User, "findById", async (id) => (String(id) === String(userDoc._id) ? userDoc : null));
  mock.method(Season, "findOneAndUpdate", async () => ({
    key: "2026-12",
    name: "December 2026 Season",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
  }));
  mock.method(SeasonScore, "findOneAndUpdate", async (_q, update) => ({
    xp: Math.max(0, update?.$inc?.xp || 0),
    tasksCompleted: 0,
  }));
  mock.method(XpEvent, "create", async (data) => data);
  mock.method(Message, "create", async (data) => data);
}

afterEach(() => {
  mock.restoreAll();
});

test("GET /api/obstacles requires authentication and /config returns presets", async () => {
  const userDoc = makeUserDoc();
  stubCoreGamification(userDoc);
  const token = signToken(userDoc);

  await withServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/obstacles/config`);
    assert.equal(unauth.status, 401);

    const authed = await fetch(`${baseUrl}/api/obstacles/config`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(authed.status, 200);
    const body = await authed.json();
    assert.ok(Array.isArray(body.presets));
    assert.ok(body.presets.some((p) => p.key === "doom_scrolling"));
  });
});

test("POST /api/obstacles/onboard validates input and creates user obstacles", async () => {
  const userDoc = makeUserDoc();
  stubCoreGamification(userDoc);
  const store = [];
  mock.method(Obstacle, "findOne", async ({ key }) => store.find((o) => o.key === key) || null);
  mock.method(Obstacle, "create", async (data) => {
    const doc = new Obstacle(data);
    doc.save = async () => doc;
    store.push(doc);
    return doc;
  });
  mock.method(Obstacle, "find", () => ({
    sort: async () => store,
  }));

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const emptyRes = await fetch(`${baseUrl}/api/obstacles/onboard`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ obstacles: [] }),
    });
    assert.equal(emptyRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/obstacles/onboard`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ obstacles: ["doom_scrolling", "procrastination"] }),
    });
    assert.equal(okRes.status, 201);
    const data = await okRes.json();
    assert.equal(data.obstacles.length, 2);
    assert.equal(data.user.obstacleOnboardingDone, true);
  });
});

test("Urge surf enforces minimum elapsed time and awards XP + HP damage once ready", async () => {
  const userDoc = makeUserDoc();
  stubCoreGamification(userDoc);

  const obstacle = new Obstacle({
    _id: new mongoose.Types.ObjectId(),
    user: userDoc._id,
    key: "doom_scrolling",
    name: "Doom-Scrolling",
    hp: 100,
    maxHp: 100,
  });
  obstacle.save = async () => obstacle;

  let activeSession = null;
  mock.method(Obstacle, "findOne", async () => obstacle);
  mock.method(FocusSession, "updateMany", async () => ({ modifiedCount: 0 }));
  mock.method(FocusSession, "countDocuments", async () => 0);
  mock.method(FocusSession, "findOne", (query) => {
    if (query?._id) {
      return activeSession;
    }
    return { sort: async () => null };
  });
  mock.method(FocusSession, "create", async (data) => {
    activeSession = new FocusSession(data);
    activeSession.save = async () => activeSession;
    return activeSession;
  });

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const startRes = await fetch(`${baseUrl}/api/obstacles/urge-surf/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ obstacleId: String(obstacle._id) }),
    });
    assert.equal(startRes.status, 201);
    const { session } = await startRes.json();

    // Immediate completion should be blocked
    const tooEarly = await fetch(`${baseUrl}/api/obstacles/urge-surf/${session._id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    });
    assert.equal(tooEarly.status, 400);

    // Simulate 10 minutes elapsed
    activeSession.startedAt = new Date(Date.now() - 600 * 1000);
    const doneRes = await fetch(`${baseUrl}/api/obstacles/urge-surf/${session._id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    });
    assert.equal(doneRes.status, 200);
    const doneData = await doneRes.json();
    assert.equal(doneData.xp, 25);
    assert.equal(doneData.obstacle.hp, 75);
    assert.equal(doneData.user.totalXp, 25);
  });
});

test("Daily check-in validates inputs and prevents duplicate XP on same-day edit", async () => {
  const userDoc = makeUserDoc();
  stubCoreGamification(userDoc);

  let savedCheckIn = null;
  mock.method(Obstacle, "findOne", () => ({ sort: async () => null }));
  mock.method(DailyCheckIn, "findOne", async () => savedCheckIn);
  mock.method(DailyCheckIn.prototype, "save", async function saveMock() {
    savedCheckIn = this;
    return this;
  });

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const bad = await fetch(`${baseUrl}/api/obstacles/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ shortVideoHours: 30, mood: 3, energy: 3 }),
    });
    assert.equal(bad.status, 400);

    const badMood = await fetch(`${baseUrl}/api/obstacles/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ shortVideoHours: 1, mood: "abc", energy: 3 }),
    });
    assert.equal(badMood.status, 400);

    const badObjectId = await fetch(`${baseUrl}/api/obstacles/not-an-id`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(badObjectId.status, 400);

    const first = await fetch(`${baseUrl}/api/obstacles/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        date: "2026-12-07",
        shortVideoHours: 1.5,
        phoneHours: 3,
        slipsCount: 1,
        mood: 3,
        energy: 4,
        obstacleInWay: "Reels",
        tomorrowPlan: "Phone outside bedroom",
      }),
    });
    assert.equal(first.status, 201);
    const firstBody = await first.json();
    assert.equal(firstBody.xp, 15);

    const second = await fetch(`${baseUrl}/api/obstacles/check-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        date: "2026-12-07",
        shortVideoHours: 2,
        phoneHours: 3.5,
        slipsCount: 1,
        mood: 4,
        energy: 4,
      }),
    });
    assert.equal(second.status, 200);
    const secondBody = await second.json();
    assert.equal(secondBody.xp, 0);
  });
});

test("Slip + fast comeback recovery awards Comeback Kid badge and task breakdown works", async () => {
  const userDoc = makeUserDoc();
  stubCoreGamification(userDoc);

  const obstacle = new Obstacle({
    _id: new mongoose.Types.ObjectId(),
    user: userDoc._id,
    key: "procrastination",
    name: "Procrastination",
    hp: 100,
    maxHp: 100,
  });
  obstacle.save = async () => obstacle;

  let storedSlip = null;
  let storedTask = null;

  mock.method(Obstacle, "findOne", (q) => {
    if (q?._id) return obstacle;
    return { sort: async () => obstacle };
  });
  mock.method(SlipLog, "create", async (data) => {
    storedSlip = new SlipLog(data);
    storedSlip.save = async () => storedSlip;
    return storedSlip;
  });
  mock.method(SlipLog, "findOne", async () => storedSlip);
  mock.method(SlipLog, "countDocuments", async () => 0);

  mock.method(Task, "create", async (data) => {
    storedTask = new Task(data);
    storedTask.save = async () => storedTask;
    return storedTask;
  });
  mock.method(Task, "findOne", async () => storedTask);
  mock.method(Task, "countDocuments", async () => 0);

  const token = signToken(userDoc);
  await withServer(async (baseUrl) => {
    const slipRes = await fetch(`${baseUrl}/api/obstacles/slips`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ feeling: "overwhelmed", context: "Stalled on report" }),
    });
    assert.equal(slipRes.status, 201);
    const slipBody = await slipRes.json();
    assert.ok(slipBody.comebackTask);
    assert.match(slipBody.supportiveMessage, /data, not failure/i);

    const breakdownRes = await fetch(`${baseUrl}/api/tasks/${slipBody.comebackTask._id}/breakdown`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
    assert.equal(breakdownRes.status, 200);
    const bdBody = await breakdownRes.json();
    assert.ok(bdBody.breakdown.microSteps.length >= 3);

    const startRes = await fetch(`${baseUrl}/api/tasks/${slipBody.comebackTask._id}/start-step`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
    assert.equal(startRes.status, 200);
    const startBody = await startRes.json();
    assert.equal(startBody.xp, 35); // 10 starterStep + 25 fast recovery
    assert.ok(startBody.newBadges.some((b) => b.key === "comeback_kid"));
  });
});
