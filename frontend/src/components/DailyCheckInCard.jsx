import { useEffect, useState } from "react";
import { api } from "../api.js";

const SCALE = [1, 2, 3, 4, 5];

export default function DailyCheckInCard({ todayCheckIn, onSaved }) {
  const [form, setForm] = useState({
    shortVideoHours: todayCheckIn?.shortVideoHours ?? 0,
    phoneHours: todayCheckIn?.phoneHours ?? 0,
    slipsCount: todayCheckIn?.slipsCount ?? 0,
    mood: todayCheckIn?.mood ?? 3,
    energy: todayCheckIn?.energy ?? 3,
    obstacleInWay: todayCheckIn?.obstacleInWay ?? "",
    tomorrowPlan: todayCheckIn?.tomorrowPlan ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!todayCheckIn) return;
    setForm({
      shortVideoHours: todayCheckIn.shortVideoHours ?? 0,
      phoneHours: todayCheckIn.phoneHours ?? 0,
      slipsCount: todayCheckIn.slipsCount ?? 0,
      mood: todayCheckIn.mood ?? 3,
      energy: todayCheckIn.energy ?? 3,
      obstacleInWay: todayCheckIn.obstacleInWay ?? "",
      tomorrowPlan: todayCheckIn.tomorrowPlan ?? "",
    });
  }, [todayCheckIn]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSavedMsg("");
    try {
      const data = await api("/api/obstacles/check-in", {
        method: "POST",
        body: {
          ...form,
          shortVideoHours: Number(form.shortVideoHours),
          phoneHours: Number(form.phoneHours),
          slipsCount: Number(form.slipsCount),
        },
      });
      setSavedMsg(
        data.xp > 0
          ? `Check-in saved! +${data.xp} XP & -10 obstacle HP.`
          : "Today's check-in updated."
      );
      onSaved?.(data);
    } catch (err) {
      setError(err.message || "Could not save check-in.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" aria-labelledby="checkin-heading">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 id="checkin-heading" style={{ margin: 0 }}>Private Daily Check-In</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Honest tracking powers your weekly insights. This stays 100% private to you.
          </p>
        </div>
        <span className="xp-chip">{todayCheckIn ? "Logged today ✓" : "+15 XP once/day"}</span>
      </div>

      {error && <div className="banner" role="alert" style={{ marginTop: 12 }}>{error}</div>}
      {savedMsg && (
        <div
          className="banner"
          style={{
            marginTop: 12,
            background: "rgba(94, 234, 212, 0.1)",
            borderColor: "rgba(94, 234, 212, 0.35)",
            color: "var(--mint)",
          }}
        >
          {savedMsg}
        </div>
      )}

      <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 14 }}>
        <div className="row">
          <label style={{ flex: 1, minWidth: 140 }}>
            Short-video hours (Reels/Shorts/TikTok)
            <input
              type="number"
              min="0"
              max="24"
              step="0.25"
              value={form.shortVideoHours}
              onChange={(e) => setForm({ ...form, shortVideoHours: e.target.value })}
            />
          </label>
          <label style={{ flex: 1, minWidth: 140 }}>
            Total phone hours
            <input
              type="number"
              min="0"
              max="24"
              step="0.25"
              value={form.phoneHours}
              onChange={(e) => setForm({ ...form, phoneHours: e.target.value })}
            />
          </label>
          <label style={{ flex: 1, minWidth: 120 }}>
            Slips today
            <input
              type="number"
              min="0"
              max="100"
              value={form.slipsCount}
              onChange={(e) => setForm({ ...form, slipsCount: e.target.value })}
            />
          </label>
        </div>

        <div className="row" style={{ gap: 20 }}>
          <div>
            <span className="tiny muted" style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
              Mood (1 low – 5 great)
            </span>
            <div className="row" role="group" aria-label="Mood rating">
              {SCALE.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={form.mood === n ? "primary" : "ghost"}
                  onClick={() => setForm({ ...form, mood: n })}
                  aria-pressed={form.mood === n}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="tiny muted" style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
              Energy (1 drained – 5 charged)
            </span>
            <div className="row" role="group" aria-label="Energy rating">
              {SCALE.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={form.energy === n ? "primary" : "ghost"}
                  onClick={() => setForm({ ...form, energy: n })}
                  aria-pressed={form.energy === n}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label>
          What got in the way today?
          <textarea
            rows={2}
            placeholder="e.g. Opened Shorts after feeling stuck on a bug at 10 pm…"
            value={form.obstacleInWay}
            onChange={(e) => setForm({ ...form, obstacleInWay: e.target.value })}
          />
        </label>

        <label>
          What will you try tomorrow?
          <textarea
            rows={2}
            placeholder="e.g. Leave my phone charging in another room after 9:30 pm."
            value={form.tomorrowPlan}
            onChange={(e) => setForm({ ...form, tomorrowPlan: e.target.value })}
          />
        </label>

        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "Saving…" : todayCheckIn ? "Update check-in" : "Save Check-In (+15 XP)"}
          </button>
        </div>
      </form>
    </section>
  );
}
