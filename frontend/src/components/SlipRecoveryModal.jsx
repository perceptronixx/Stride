import { useState } from "react";
import { api } from "../api.js";

const FEELINGS = ["tired", "stressed", "bored", "overwhelmed", "anxious", "distracted"];

export default function SlipRecoveryModal({ obstacles = [], onClose, onLogged }) {
  const [obstacleId, setObstacleId] = useState(obstacles[0]?._id || "");
  const [feeling, setFeeling] = useState("tired");
  const [context, setContext] = useState("");
  const [createComebackTask, setCreateComebackTask] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = await api("/api/obstacles/slips", {
        method: "POST",
        body: {
          obstacleId: obstacleId || null,
          feeling,
          context,
          createComebackTask,
        },
      });
      setResult(data);
      onLogged?.(data);
    } catch (err) {
      setError(err.message || "Could not log slip.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slip-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="pill">Zero-Guilt Reset</span>
            <h3 id="slip-modal-title" className="modal-title" style={{ marginTop: 8 }}>
              Slips are data, not failure
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close slip modal">
            ✕
          </button>
        </div>

        {error && <div className="banner" role="alert">{error}</div>}

        {result ? (
          <div style={{ display: "grid", gap: 14 }}>
            <div className="starter-box">
              <p style={{ margin: "0 0 8px", fontWeight: 600 }}>{result.supportiveMessage}</p>
              <p className="muted tiny" style={{ margin: 0 }}>
                Suggested comeback: {result.slip?.comebackSuggestion}
              </p>
            </div>
            {result.comebackTask && (
              <div className="muted tiny">
                Added to Today: <b>{result.comebackTask.title}</b>
              </div>
            )}
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="primary" onClick={onClose}>
                Back to Today
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            <p className="muted" style={{ margin: 0 }}>
              Log what triggered it so you can spot patterns—and bounce back within 1 hour for a{" "}
              <b>Comeback Kid (+25 XP)</b> bonus.
            </p>

            {obstacles.length > 0 && (
              <label>
                Which obstacle showed up?
                <select value={obstacleId} onChange={(e) => setObstacleId(e.target.value)}>
                  {obstacles.map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div>
              <span className="tiny muted" style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                How were you feeling right before?
              </span>
              <div className="row">
                {FEELINGS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={feeling === f ? "primary" : "ghost"}
                    onClick={() => setFeeling(f)}
                    aria-pressed={feeling === f}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <label>
              Quick context (optional, private)
              <input
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. Opened Reels right after finishing dinner"
                maxLength={300}
              />
            </label>

            <label className="row" style={{ fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={createComebackTask}
                onChange={(e) => setCreateComebackTask(e.target.checked)}
                style={{ width: 18 }}
              />
              Add a tiny 2-minute comeback task to Today
            </label>

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="ghost" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? "Logging…" : "Log & Get Comeback Step"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
