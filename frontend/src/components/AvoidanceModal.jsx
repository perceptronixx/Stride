import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function AvoidanceModal({ task, onClose, onTaskUpdated, onReward }) {
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [localTask, setLocalTask] = useState(task);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadBreakdown() {
      setLoading(true);
      setError("");
      try {
        const data = await api(`/api/tasks/${task._id}/breakdown`, { method: "POST" });
        if (active && data.task) {
          setLocalTask(data.task);
          onTaskUpdated?.(data.task);
        }
      } catch (err) {
        if (active) setError(err.message || "Could not break down this task.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBreakdown();
    return () => {
      active = false;
    };
  }, [task._id]);

  async function regenerate() {
    setLoading(true);
    setError("");
    try {
      const data = await api(`/api/tasks/${task._id}/breakdown`, {
        method: "POST",
        body: { refresh: true },
      });
      if (data.task) {
        setLocalTask(data.task);
        onTaskUpdated?.(data.task);
      }
    } catch (err) {
      setError(err.message || "Could not refresh steps.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleStep(idx) {
    try {
      const data = await api(`/api/tasks/${localTask._id}/micro-steps/${idx}`, {
        method: "PATCH",
      });
      if (data.task) {
        setLocalTask(data.task);
        onTaskUpdated?.(data.task);
      }
    } catch (err) {
      setError(err.message || "Could not update step.");
    }
  }

  async function startTwoMinuteStep() {
    setStarting(true);
    setError("");
    setNotice("");
    try {
      const data = await api(`/api/tasks/${localTask._id}/start-step`, { method: "POST" });
      if (data.task) {
        setLocalTask(data.task);
        onTaskUpdated?.(data.task);
      }
      if (data.recovery?.fastRecovery) {
        setNotice(`Comeback Kid! Back on track in ${data.recovery.recoveryMinutes}m (+${data.xp} XP).`);
      } else if (data.capNotice) {
        setNotice(data.capNotice);
      } else if (data.xp > 0) {
        setNotice(`2-minute step started! +${data.xp} XP`);
      }
      if (data.user) {
        onReward?.({ user: data.user, xp: data.xp, newBadges: data.newBadges });
      }
    } catch (err) {
      setError(err.message || "Could not start step.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avoidance-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="pill" style={{ background: "rgba(94, 234, 212, 0.14)", color: "var(--mint)" }}>
              2-Minute Unblock
            </span>
            <h3 id="avoidance-title" className="modal-title" style={{ marginTop: 8 }}>
              {localTask.title}
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close task breakdown">
            ✕
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          You don&apos;t have to finish the whole thing right now—just shrink the first move until it feels effortless.
        </p>

        {error && <div className="banner" role="alert">{error}</div>}
        {notice && (
          <div
            className="banner"
            style={{
              background: "rgba(94, 234, 212, 0.1)",
              borderColor: "rgba(94, 234, 212, 0.35)",
              color: "var(--mint)",
            }}
          >
            {notice}
          </div>
        )}

        {loading ? (
          <div className="muted" style={{ padding: "18px 0" }}>Shrinking this quest into tiny steps…</div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            <div className="starter-box">
              <div className="tiny muted" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Your 2-minute first step
              </div>
              <p style={{ margin: "6px 0 12px", fontWeight: 600 }}>{localTask.starterStep}</p>
              <div className="row">
                <button
                  type="button"
                  className="primary"
                  onClick={startTwoMinuteStep}
                  disabled={starting}
                >
                  {localTask.starterXpAwarded
                    ? "✓ 2-min starter logged"
                    : starting
                    ? "Starting…"
                    : "Start this 2-min step (+10 XP)"}
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    onClose();
                    navigate(`/slayer?tab=focus&taskId=${localTask._id}`);
                  }}
                >
                  Open in 15m Focus →
                </button>
              </div>
            </div>

            <div>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}>Micro-steps ({localTask.microSteps?.length || 0})</strong>
                <button type="button" className="chip tiny" onClick={regenerate}>
                  ↻ Re-roll steps
                </button>
              </div>
              <ul className="step-list">
                {(localTask.microSteps || []).map((step, idx) => (
                  <li key={`${idx}-${step.text}`} className={step.done ? "done" : ""}>
                    <label className="step-row">
                      <input
                        type="checkbox"
                        checked={Boolean(step.done)}
                        onChange={() => toggleStep(idx)}
                        aria-label={`Mark step ${idx + 1} done: ${step.text}`}
                      />
                      <span>{step.text}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
