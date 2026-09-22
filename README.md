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

## 📄 License

Add your license here (e.g. MIT).