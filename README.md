# Stride

**Turn your plans into real progress.**

Stride is a gamified productivity and learning platform. Instead of just checking tasks off a list, users plan their work, complete it, reflect on what they learned and accomplished, and earn XP for genuine progress — building streaks, leveling up, and competing on leaderboards along the way.

> Plan → Execute → Reflect → Earn → Improve

---

## ✨ Why Stride

Most productivity apps reward you for checking a box. Stride rewards you for *understanding what the work actually gave you*.

Completing a task is always allowed with no friction. But **XP is only awarded when you reflect** on what you did — turning your task list into a long-term learning journal, not just a to-do list.

---

## 🧩 Core Features

### Planning
- Task management with priority and scheduling
- Calendar view, deadlines, recurring tasks
- Automatic task carry-over

### Execution
- Focus sessions / timers
- Daily progress tracking
- Streaks for consistency

### Reflection (the differentiator)
- **What did you learn?** — required for XP
- **What did you accomplish?** — required for XP
- **Problems faced?** — optional
- Task completion and XP eligibility are treated as **separate concepts** — you're never blocked from marking a task complete
- Permanent learning history tied to every completed task

### Gamification
- XP, levels, and streaks
- Badges and achievements
- Monthly leaderboards and seasonal competitions

### Analytics
- Completion rate & on-time completion
- XP and streak history
- Productivity trends and learning history

---

## 🕹️ Try It Without an Account

The `/demo` page lets anyone experience the full loop — create a sample task, complete it, submit a reflection, and see XP calculated — without registering. Demo progress is not persisted and does not affect the real leaderboard.

---

## 🌐 Public Pages

| Route | Description |
|---|---|
| `/` | Home — hero, core concept overview, CTAs |
| `/how-it-works` | Step-by-step walkthrough of Plan → Execute → Reflect → Earn → Grow |
| `/features` | Full feature breakdown by category |
| `/community` | Leaderboard preview, testimonials, social proof |
| `/demo` | Interactive, no-login-required product demo |
| `/login` | Existing authentication (sign in) |
| `/register` | Existing authentication (sign up) |

The public site follows a dark navy/black theme with teal/cyan accents, subtle gradients, and glassmorphism — matching the existing authentication UI as the design system's foundation.

---

## 🏆 How XP Works

1. Mark a task **Complete** — this happens instantly, no reflection required.
2. A reflection form appears:
   - **What did you learn?** *(required)*
   - **What did you accomplish?** *(required)*
   - **Problems faced?** *(optional)*
3. XP is awarded **only** when both required fields contain meaningful content (minimum length enforced, e.g. 20+ characters — configurable).
4. XP is calculated server-side from a dedicated XP service, and can factor in:
   - Base XP
   - Priority multiplier
   - Difficulty multiplier
   - Timeliness multiplier
   - Streak bonus
5. XP is awarded **exactly once per task** (`xp.awarded` flag) — editing a reflection or resubmitting never grants XP twice.

Reflections can be edited later at any time, purely to keep the learning history accurate — this never re-triggers XP.

---

## 🔌 API Overview

```
PATCH /api/tasks/:id/complete
```
Marks a task as completed. No reflection required.

```
PATCH /api/tasks/:id/reflection
```
Body:
```json
{
  "learned": "...",
  "accomplished": "...",
  "problemsFaced": "..."
}
```

Behavior:
1. Verifies the authenticated user owns the task
2. Verifies the task is completed
3. Validates the two required fields
4. Saves the reflection
5. Determines XP eligibility
6. Awards XP once (if eligible and not already awarded)
7. Returns the updated task + XP result

Response (eligible):
```json
{
  "task": { "...": "..." },
  "xp": { "awarded": true, "earned": 85 }
}
```

Response (incomplete reflection):
```json
{
  "task": { "...": "..." },
  "xp": { "awarded": false, "earned": 0, "reason": "Reflection incomplete" }
}
```

> All XP calculation and awarding happens **server-side**. The client can never set or modify XP directly.

---

## 🗄️ Data Model (Task, excerpt)

```js
reflection: {
  learned:      { type: String, default: "" },
  accomplished: { type: String, default: "" },
  problemsFaced:{ type: String, default: "" },
  submittedAt:  { type: Date,   default: null }
},
xp: {
  base:    { type: Number,  default: 0 },
  earned:  { type: Number,  default: 0 },
  awarded: { type: Boolean, default: false }
}
```

`learned` and `accomplished` are intentionally **not** `required: true` at the schema level — completing a task without reflecting must always be allowed. XP eligibility is enforced in the service/controller layer via a `canEarnXP(task)` check.

---

## 🏗️ Project Structure

```
components/
  Navbar
  Footer
  Hero
  CTAButton
  FeatureCard
  FeatureSection
  StepSection
  TestimonialCard
  LeaderboardPreview
  AppPreview
  ReflectionPreview
```

---

## 🔒 Security

- Every XP calculation and award happens on the backend — never trusted from the client
- Ownership, task status, reflection validity, and duplicate-award checks are all verified server-side before any XP is granted
- Users cannot manipulate their own XP via the API

---

## 🚀 Getting Started

> Update this section with your project's actual install/run commands once the stack is finalized.

```bash
# Clone the repo
git clone https://github.com/<your-org>/stride.git
cd stride

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Run the app
npm run dev
```

---

## 🧪 Testing Checklist

- [ ] Complete task without reflection → task completed, 0 XP
- [ ] Complete + only "learned" filled → 0 XP
- [ ] Complete + only "accomplished" filled → 0 XP
- [ ] Complete + both fields filled → XP awarded
- [ ] Complete + both fields, no "problems faced" → XP awarded normally
- [ ] Complete + both fields + problems faced → XP awarded
- [ ] Submit reflection twice → XP awarded only once
- [ ] Edit reflection after XP awarded → no additional XP
- [ ] User cannot access or modify another user's task
- [ ] User cannot manipulate XP directly from the frontend

---

## ⚔️ Obstacle Slayer

**Obstacle Slayer** helps users overcome short-video doom-scrolling, phone overuse, procrastination, avoidance, low energy, and perfectionism by turning each obstacle into an enemy with an HP bar—never with guilt or shaming.

### Core Capabilities
- **Obstacle Selection & HP Bars (`/slayer`)**: Pick preset or custom obstacles (`doom_scrolling`, `procrastination`, `avoidance`, `laziness`, `distraction`, `perfectionism`, `custom`) with editable **If-Then** plans. Completing starter steps, urge surfs, focus blocks, check-ins, and reflection-verified tasks reduces obstacle HP and triggers a defeat bonus + respawn when HP hits `0`.
- **"I'm avoiding this" (2-Minute Unblock on `/`)**: Shrinks any undone task into a 2-minute starter step (`+10 XP`) plus 3–5 checkable micro-steps. Uses fast deterministic rules by default, with an optional AI generator behind `ENABLE_AI_MICROSTEPS=true` (requires `AI_API_KEY`, optional `AI_API_URL` and `AI_MODEL`, automatically falling back to rules on failure).
- **10-Minute Urge Surf Timer**: Guided breathing circle (respects `prefers-reduced-motion`) paired with the user's If-Then alternatives. Server-side elapsed-time verification awards `+25 XP` and `-25 HP`.
- **Focus Mode**: Pomodoro blocks (`15m`, `25m`, `50m`) linked to a task and obstacle.
- **Private Daily Check-In & Compassionate "I Slipped" Flow**: Tracks short-video hours, phone hours, mood/energy (`1–5`), and reflection prompts privately (never exposed on leaderboards or `User.toPublic()`). Logging a slip creates a tiny 2-minute comeback task and rewards recovering within 60 minutes (`Comeback Kid` badge + `+25 XP`).
- **Streak Freeze & Badges**: Users start with `1` Streak Freeze (and earn another every 7-day streak up to `2`) to protect against a single missed day. New badges: **First Blood**, **Urge Surfer**, **Comeback Kid**, and **7-Day Clear Path**.
- **Weekly Insights**: 7-day screen-time trend bars and plain-language pattern detection (e.g., late-night slips on days with open evening tasks, mood/energy correlations).

### Tuning Config (`backend/src/config/obstacleConfig.js`)
All balance values live in one place:
- `HP_DAMAGE`: `urgeSurf` (`25`), `focusByMinutes` (`15m: 20`, `25m: 30`, `50m: 50`), `starterStep` (`15`), `taskCompleted` (`20`), `comebackRecovery` (`20`), `dailyCheckIn` (`10`)
- `XP_REWARDS`: `urgeSurf` (`25`), `focusByMinutes` (`15m: 18`, `25m: 30`, `50m: 55`), `starterStep` (`10`), `dailyCheckIn` (`15`), `comebackFastRecovery` (`25`), `obstacleDefeatBonus` (`35`)
- `LIMITS_AND_COOLDOWNS`: server-enforced min elapsed time (`540s` for urge surf, `80%` for focus), cooldowns (`5m` urge surf, `2m` focus), and daily XP caps (`4` urge surfs, `8` focus blocks, `6` starter steps, `1` check-in, `3` comeback recoveries)
- `STREAK_FREEZE`: `initialFreezes` (`1`), `maxFreezes` (`2`), `earnEveryStreakDays` (`7`)

### Migrations, Seed & Tests
```bash
# Backfill new fields on existing User/Task docs and sync indexes (idempotent)
npm run migrate:obstacles

# Optional local demo seed (slayer-demo@stride.local / stride-demo-123)
npm run seed:obstacles

# Run all unit and HTTP integration tests
npm test
```

### Extending & Follow-Up Ideas
Schemas include `tier`, `skillNode`, `sharedWithBuddy`, `meta`, and `schemaVersion` fields so future phases can plug in cleanly without breaking migrations:
1. **Buddy System**: Opt-in accountability check-ins between accepted `Friendship` pairs (keeping raw slip/mood logs private unless explicitly shared).
2. **Boss Weeks**: Weekly `tier: "boss"` multi-user or personal mega-obstacles (e.g., "Weekend Scroll Boss" with 500 HP).
3. **Skill Tree**: Unlockable perks via `skillNode` (e.g., extra streak freeze slot, custom breathing cadence, custom Pomodoro lengths).
4. **Proactive Notifications**: Scheduled evening wind-down nudges via `notifyUser` when late-night slip patterns are detected.

---

## 👤 Account Page (`/account` & `/api/account`)

The **Account** page consolidates identity, all-time stats, 12-week heatmap, XP breakdown (`7D` / `30D` / `All`), badge progress, Arena & Friends summary, records/milestones, and self-service actions (edit profile/avatar, change password, JSON/CSV export, delete account).

### API Endpoints
- `GET /api/account/summary` — Single aggregated endpoint reusing [`progressFromXp`](backend/src/lib/game.js), [`BADGES`](backend/src/lib/game.js), and [`dateInTimezone`](backend/src/lib/dates.js) for a single source of truth.
- `PATCH /api/account/profile` — Update display `name`, `username`, and base64 `avatar` (`<= 200 KB`).
- `POST /api/account/password` — Verify current password and update `passwordHash`.
- `GET /api/account/export?format=json|csv` — Download personal data export.
- `DELETE /api/account` — Requires typed `"DELETE"` confirmation + password check; cascades owned records.

### Adding New Account Stats Later
1. Add any new incremental counter to [`User.js`](backend/src/models/User.js) (or query indexed fields via `Promise.all` inside [`getAccountSummaryForUser`](backend/src/services/accountService.js)).
2. Compute and return the new field inside the pure [`computeAccountStats`](backend/src/services/accountService.js) helper (keeping zero-data fallbacks so nothing produces `NaN`).
3. Render it in [`Account.jsx`](frontend/src/pages/Account.jsx) using [`StatCard`](frontend/src/components/account/StatCard.jsx) and cover it in [`accountService.test.js`](backend/src/services/accountService.test.js).

### Follow-Up Ideas
- **Shareable Profile Card**: Opt-in public/friend snapshot card with badges, rank title, and 12-week heatmap (excluding private check-in/slip data).
- **Yearly Recap**: End-of-year "Stride Wrapped" summary of top months, favorite quest tags, and total XP climbed.
- **Level Titles & Custom Flairs**: Unlockable title cosmetics as players advance past *Apex Strider*.
- **Personal Goals**: Weekly XP or on-time rate targets tracked right inside the Account stats grid.

---

## 📄 License

Add your license here (e.g. MIT).