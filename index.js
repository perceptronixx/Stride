import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { connectDb } from "./backend/src/db.js";
import { startJobs } from "./backend/src/jobs/scheduler.js";
import { ensureCurrentSeason } from "./backend/src/lib/progress.js";
import { accountRouter } from "./backend/src/routes/account.js";
import { authRouter } from "./backend/src/routes/auth.js";
import { friendsRouter } from "./backend/src/routes/friends.js";
import { gameRouter } from "./backend/src/routes/game.js";
import { messagesRouter } from "./backend/src/routes/messages.js";
import { obstaclesRouter } from "./backend/src/routes/obstacles.js";
import { tasksRouter } from "./backend/src/routes/tasks.js";

dotenv.config();

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const app = express();
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error("Not allowed by CORS"));
          },
        }
      : undefined
  )
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "stride-api" });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/messages", messagesRouter);
app.use("/api/friends", friendsRouter);
app.use("/api/game", gameRouter);
app.use("/api/obstacles", obstaclesRouter);
app.use("/api/account", accountRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const port = Number(process.env.PORT) || 5000;
const mongoUri = (process.env.MONGO_URI || "").trim();
const jwtSecret = (process.env.JWT_SECRET || "").trim();

if (!mongoUri) {
  console.error("Missing MONGO_URI environment variable.");
  process.exit(1);
}

if (process.env.RENDER && /127\.0\.0\.1|localhost/i.test(mongoUri)) {
  console.error("MONGO_URI points to localhost/127.0.0.1, which is unreachable on Render. Use your MongoDB Atlas URI.");
  process.exit(1);
}

if (!jwtSecret) {
  console.error("Missing JWT_SECRET environment variable.");
  process.exit(1);
}

try {
  await connectDb(mongoUri);
  await ensureCurrentSeason();
  startJobs();
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
} catch (err) {
  console.error("Startup failed:", err?.message || err);
  process.exit(1);
}
