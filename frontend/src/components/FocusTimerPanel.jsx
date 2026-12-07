import { useEffect, useState } from "react";
import { api } from "../api.js";

function formatMMSS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

const PRESETS = [
  { mins: 15, xp: 18 },
  { mins: 25, xp: 30 },
  { mins: 50, xp: 55 },
];

export default function FocusTimerPanel({
  obstacles = [],
  tasks = [],
  initialTaskId = "",
  activeSession,
  dailyUsage,
  onSessionChange,
  onReward,
}) {
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [taskId, setTaskId] = useState(initialTaskId);
  const [obstacleId, setObstacleId] = useState(obstacles[0]?._id || "");
  const [nowMs, setNowMs] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialTaskId) setTaskId(initialTaskId);
  }, [initialTaskId]);

  useEffect(() => {
    if (!obstacleId && obstacles[0]?._id) setObstacleId(obstacles[0]._id);
  }, [obstacles, obstacleId]);

  const isFocusActive = activeSession?.kind === "focus" && activeSession?.status === "active";

  useEffect(() => {
    if (!isFocusActive) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isFocusActive]);

  const elapsedSeconds = isFocusActive
    ? Math.max(0, Math.floor((nowMs - new Date(activeSession.startedAt).getTime()) / 1000))
    : 0;
  const totalSeconds = activeSession?.durationSeconds || durationMinutes * 60;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const canComplete = isFocusActive && elapsedSeconds >= Math.floor(totalSeconds * 0.8);

  async function startFocus() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api("/api/obstacles/focus/start", {
        method: "POST",
        body: {
          durationMinutes,
          taskId: taskId || null,
          obstacleId: obstacleId || null,
        },
      });
      if (data.rateNotice) setNotice(data.rateNotice);
      onSessionChange?.(data.session);
    } catch (err) {
      setError(err.message || "Could not start focus timer.");
    } finally {
      setBusy(false);
    }
  }

  async function completeFocus() {
    if (!activeSession?._id) return;
    setBusy(true);
    setError("");
    try {
      const data = await api(`/api/obstacles/focus/${activeSession._id}/complete`, {
        method: "POST",
      });
      onSessionChange?.(null);
      setNotice(data.capNotice || `Focus block done! +${data.xp} XP`);
      onReward?.({ user: data.user, xp: data.xp, newBadges: data.newBadges });
    } catch (err) {
      setError(err.message || "Could not complete focus session.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelFocus() {
    if (!activeSession?._id) return;
    setBusy(true);
    try {
      await api(`/api/obstacles/sessions/${activeSession._id}/cancel`, { method: "POST" });
      onSessionChange?.(null);
    } catch (err) {
      setError(err.message || "Could not stop timer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="focus-heading">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2 id="focus-heading" style={{ margin: 0 }}>Focus Mode</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Link a Pomodoro block to a task to chip away obstacle HP and build momentum.
          </p>
        </div>
        <span className="xp-chip">
          {dailyUsage?.focusSessions?.used || 0}/{dailyUsage?.focusSessions?.cap || 8} XP today
        </span>
      </div>

      {error && <div className="banner" role="alert" style={{ marginTop: 12 }}>{error}</div>}
      {notice && (
        <div
          className="banner"
          style={{
            marginTop: 12,
            background: "rgba(94, 234, 212, 0.1)",
            borderColor: "rgba(94, 234, 212, 0.35)",
            color: "var(--mint)",
          }}
        >
          {notice}
        </div>
      )}

      <div style={{ marginTop: 14, display: "grid", gap: 12 }}>
        <div className="row" role="group" aria-label="Focus duration">
          {PRESETS.map((p) => (
            <button
              key={p.mins}
              type="button"
              className={durationMinutes === p.mins ? "primary" : "ghost"}
              onClick={() => setDurationMinutes(p.mins)}
              disabled={isFocusActive}
            >
              {p.mins}m · +{p.xp} XP
            </button>
          ))}
        </div>

        <label>
          Link to today&apos;s task (optional)
          <select value={taskId} onChange={(e) => setTaskId(e.target.value)} disabled={isFocusActive}>
            <option value="">General deep work</option>
            {tasks.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        {obstacles.length > 0 && (
          <label>
            Obstacle to damage
            <select value={obstacleId} onChange={(e) => setObstacleId(e.target.value)} disabled={isFocusActive}>
              {obstacles.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.name} ({o.hp}/{o.maxHp} HP)
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="timer-stage">
          <div
            className="focus-clock"
            role="timer"
            aria-label={`Focus timer ${formatMMSS(isFocusActive ? remainingSeconds : durationMinutes * 60)}`}
          >
            <strong className="timer-digits">
              {formatMMSS(isFocusActive ? remainingSeconds : durationMinutes * 60)}
            </strong>
            <span className="muted tiny">
              {isFocusActive ? "Single-tasking in progress" : "Ready when you are"}
            </span>
          </div>

          <div className="row" style={{ justifyContent: "center" }}>
            {!isFocusActive ? (
              <button type="button" className="primary" onClick={startFocus} disabled={busy}>
                {busy ? "Starting…" : `Start ${durationMinutes}m Focus`}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  onClick={completeFocus}
                  disabled={busy || !canComplete}
                >
                  {canComplete ? "Complete Focus & Claim XP" : `Focusing (${formatMMSS(remainingSeconds)} left)`}
                </button>
                <button type="button" className="danger" onClick={cancelFocus} disabled={busy}>
                  End early
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
