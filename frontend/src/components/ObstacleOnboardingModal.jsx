import { useState } from "react";
import { api } from "../api.js";

export default function ObstacleOnboardingModal({ presets = [], onComplete, onClose }) {
  const [selected, setSelected] = useState(["doom_scrolling", "procrastination"]);
  const [customName, setCustomName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function toggleKey(key) {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (selected.length === 0) {
      setError("Pick at least one obstacle to battle.");
      return;
    }
    if (selected.includes("custom") && !customName.trim()) {
      setError("Give your custom obstacle a short name.");
      return;
    }
    setSaving(true);
    try {
      const payload = selected.map((key) =>
        key === "custom" ? { key, name: customName.trim() } : { key }
      );
      const data = await api("/api/obstacles/onboard", {
        method: "POST",
        body: { obstacles: payload },
      });
      onComplete?.(data);
    } catch (err) {
      setError(err.message || "Could not save your obstacles.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboard-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="pill">Obstacle Slayer · Setup</span>
            <h2 id="onboard-title" style={{ margin: "8px 0 4px" }}>
              Pick the obstacles in your path
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Every urge you surf, 2-minute step you start, and focus block you finish lowers their HP.
            </p>
          </div>
          {onClose && (
            <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close onboarding">
              ✕
            </button>
          )}
        </div>

        {error && <div className="banner" role="alert">{error}</div>}

        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <div className="preset-grid">
            {presets.map((p) => {
              const active = selected.includes(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  className={`preset-card ${active ? "selected" : ""}`}
                  onClick={() => toggleKey(p.key)}
                  aria-pressed={active}
                >
                  <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
                    <strong>{p.name}</strong>
                    <span className="pill">{active ? "Selected" : p.category}</span>
                  </div>
                  <span className="muted tiny" style={{ textAlign: "left" }}>{p.blurb}</span>
                </button>
              );
            })}
          </div>

          {selected.includes("custom") && (
            <label>
              Custom obstacle name
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Late-night YouTube rabbit holes"
                maxLength={80}
              />
            </label>
          )}

          <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
            {onClose && (
              <button type="button" className="ghost" onClick={onClose} disabled={saving}>
                Later
              </button>
            )}
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Setting up…" : `Start with ${selected.length} obstacle${selected.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
