# Day Scheduler

Personal day planner: priority tasks on a calendar, email/SMS/in-app reminders, and unfinished work that never disappears.

## What it does

- Add tasks by date, time, and priority (P1 first → P5 later).
- Mark a task done in the web app; done tasks stay in Archive.
- If you do **not** mark a task done, a midnight job moves it to the next day as **priority 1** and keeps it **undone**.
- Reminders fire before due time as in-app messages, email (SMTP), and SMS (Twilio) when those are configured.

## Stack

React (Vite) · Node.js · Express · MongoDB · node-cron · Nodemailer · Twilio (optional)

## Run locally

1. Start MongoDB on `127.0.0.1:27017`.
2. Backend:

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

3. Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), register, and add a task.

## Email and SMS

Edit `backend/.env`:

- **Email:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (Gmail app password works).
- **SMS:** Twilio `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, plus your phone on Settings.

Without those keys, reminders still show under **Messages**.
