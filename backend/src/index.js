import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { connectDb } from "./db.js";
import { startJobs } from "./jobs/scheduler.js";
import { ensureCurrentSeason } from "./lib/progress.js";
import { accountRouter } from "./routes/account.js";
import { authRouter } from "./routes/auth.js";
import { friendsRouter } from "./routes/friends.js";
import { gameRouter } from "./routes/game.js";
import { messagesRouter } from "./routes/messages.js";
import { obstaclesRouter } from "./routes/obstacles.js";
import { tasksRouter } from "./routes/tasks.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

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

if (!process.env.MONGO_URI) {
  console.error("Set MONGO_URI in backend/.env");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error("Set JWT_SECRET in backend/.env");
  process.exit(1);
}

await connectDb(process.env.MONGO_URI);
await ensureCurrentSeason();
startJobs();
app.listen(port, () => {
  console.log(`API on http://localhost:${port}`);
});
