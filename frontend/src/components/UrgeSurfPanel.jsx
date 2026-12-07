import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";

function formatMMSS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function UrgeSurfPanel({
  obstacles = [],
  activeSession,
  dailyUsage,
  onSessionChange,
  onReward,
}) {
  const [selectedObstacleId, setSelectedObstacleId] = useState(obstacles[0]?._id || "");
  const [nowMs, setNowMs] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [triggerInput, setTriggerInput] = useState("");
  const [actionInput, setActionInput] = useState("");

  useEffect(() => {
    if (!selectedObstacleId && obstacles[0]?._id) {
      setSelectedObstacleId(obstacles[0]._id);
    }
  }, [obstacles, selectedObstacleId]);

  const isUrgeActive = activeSession?.kind === "urge_surf" && activeSession?.status === "active";

  useEffect(() => {
    if (!isUrgeActive) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isUrgeActive]);

  const selectedObstacle = useMemo(
    () => obstacles.find((o) => o._id === selectedObstacleId) || obstacles[0] || null,
    [obstacles, selectedObstacleId]
  );

  const elapsedSeconds = isUrgeActive
    ? Math.max(0, Math.floor((nowMs - new Date(activeSession.startedAt).getTime()) / 1000))
    : 0;
  const totalSeconds = activeSession?.durationSeconds || 600;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const canClaimXp = isUrgeActive && elapsedSeconds >= 540;

  const breathPhase = useMemo(() => {
    const cycle = elapsedSeconds % 12;
    if (cycle < 4) return "Breathe in slowly…";
    if (cycle < 8) return "Hold gently…";
    return "Exhale and let the urge pass…";
  }, [elapsedSeconds]);

  async function startSurf() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api("/api/obstacles/urge-surf/start", {
        method: "POST",
        body: { obstacleId: selectedObstacle?._id || null },
      });
      if (data.rateNotice) setNotice(data.rateNotice);
      onSessionChange?.(data.session);
    } catch (err) {
      setError(err.message || "Could not start urge surf.");
    } finally {
      setBusy(false);
    }
  }

  async function completeSurf(earlyResisted = false) {
    if (!activeSession?._id) return;
    setBusy(true);
    setError("");
    try {
      const data = await api(`/api/obstacles/urge-surf/${activeSession._id}/complete`, {
        method: "POST",
        body: { earlyResisted },
      });
      onSessionChange?.(null);
      if (data.capNotice) setNotice(data.capNotice);
      else setNotice(`Wave surfed! +${data.xp} XP`);
      onReward?.({ user: data.user, xp: data.xp, newBadges: data.newBadges });
    } catch (err) {
      setError(err.message || "Could not complete urge surf.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelSurf() {
    if (!activeSession?._id) return;
    setBusy(true);
    try {
      await api(`/api/obstacles/sessions/${activeSession._id}/cancel`, { method: "POST" });
      onSessionChange?.(null);
    } catch (err) {
      setError(err.message || "Could not cancel timer.");
    } finally {
      setBusy(false);
    }
  }

  async function addIfThen(e) {
    e.preventDefault();
    if (!selectedObstacle) return;
    if (!triggerInput.trim() || !actionInput.trim()) {
      setError("Fill in both the 'If' trigger and 'I will' action.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const nextPlans = [
        ...(selectedObstacle.ifThenPlans || []),
        { trigger: triggerInput.trim(), action: actionInput.trim() },
      ];
      await api(`/api/obstacles/${selectedObstacle._id}`, {
        method: "PATCH",
        body: { ifThenPlans: nextPlans },
      });
      setTriggerInput("");
      setActionInput("");
      onReward?.({});
    } catch (err) {
      setError(err.message || "Could not save If-Then plan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="urge-surf-heading">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2 id="urge-surf-heading" style={{ margin: 0 }}>Urge Surf Timer</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Most cravings peak and fade within 10 minutes. Ride the wave instead of fighting it.
          </p>
        </div>
        <span className="xp-chip">
          {dailyUsage?.urgeSurfs?.used || 0}/{dailyUsage?.urgeSurfs?.cap || 4} XP today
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

      <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
        {obstacles.length > 0 && (
          <label>
            Target obstacle
            <select
              value={selectedObstacle?._id || ""}
              onChange={(e) => setSelectedObstacleId(e.target.value)}
              disabled={isUrgeActive}
            >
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
            className={`breathing-ring ${isUrgeActive ? "active" : ""}`}
            role="timer"
            aria-live="off"
            aria-label={`Urge surf countdown ${formatMMSS(isUrgeActive ? remainingSeconds : 600)}`}
          >
            <strong className="timer-digits">
              {formatMMSS(isUrgeActive ? remainingSeconds : 600)}
            </strong>
            <span className="muted tiny">
              {isUrgeActive ? breathPhase : "10:00 urge wave"}
            </span>
          </div>

          <div className="row" style={{ justifyContent: "center" }}>
            {!isUrgeActive ? (
              <button type="button" className="primary" onClick={startSurf} disabled={busy}>
                {busy ? "Starting…" : "Start 10-min Urge Surf"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  onClick={() => completeSurf(false)}
                  disabled={busy || !canClaimXp}
                  title={canClaimXp ? "Claim +25 XP and damage obstacle" : "Available at 9+ minutes"}
                >
                  {canClaimXp ? "Claim Victory (+25 XP)" : `Surfin' (${formatMMSS(remainingSeconds)} left)`}
                </button>
                <button type="button" className="ghost" onClick={() => completeSurf(true)} disabled={busy}>
                  Urge passed early
                </button>
                <button type="button" className="danger" onClick={cancelSurf} disabled={busy}>
                  Stop
                </button>
              </>
            )}
          </div>
        </div>

        {selectedObstacle && (
          <div className="ifthen-box">
            <strong style={{ fontSize: 13 }}>Your If-Then alternatives for {selectedObstacle.name}</strong>
            <ul className="step-list" style={{ marginTop: 8 }}>
              {(selectedObstacle.ifThenPlans || []).map((plan, idx) => (
                <li key={plan._id || idx} className="ifthen-item">
                  <span>
                    <b>If</b> {plan.trigger}, <b>I will</b> {plan.action}.
                  </span>
                </li>
              ))}
              {(!selectedObstacle.ifThenPlans || selectedObstacle.ifThenPlans.length === 0) && (
                <li className="muted tiny">No If-Then plan yet. Add one below!</li>
              )}
            </ul>

            <form onSubmit={addIfThen} className="row" style={{ marginTop: 10 }}>
              <input
                aria-label="If trigger"
                placeholder="If I want to open Instagram…"
                value={triggerInput}
                onChange={(e) => setTriggerInput(e.target.value)}
                style={{ flex: 1, minWidth: 160 }}
              />
              <input
                aria-label="Then action"
                placeholder="I will drink water or do 10 pushups"
                value={actionInput}
                onChange={(e) => setActionInput(e.target.value)}
                style={{ flex: 1, minWidth: 180 }}
              />
              <button type="submit" className="ghost" disabled={busy}>
                + Add If-Then
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
