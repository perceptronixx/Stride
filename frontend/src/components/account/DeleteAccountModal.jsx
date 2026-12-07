import { useState } from "react";
import { api } from "../../api.js";

export default function DeleteAccountModal({ onClose, onDeleted }) {
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const ready = confirmText.trim() === "DELETE" && password.length > 0;

  async function submit(e) {
    e.preventDefault();
    if (!ready) return;
    setDeleting(true);
    setError("");
    try {
      await api("/api/account", {
        method: "DELETE",
        body: { confirmText: confirmText.trim(), password },
      });
      onDeleted?.();
    } catch (err) {
      setError(err.message || "Could not delete account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="delete-account-title" className="modal-title" style={{ color: "var(--rose)" }}>
            Delete account
          </h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          This permanently removes your profile, quests, XP history, badges, friends, and private logs. This cannot be undone.
        </p>

        {error && <div className="banner" role="alert">{error}</div>}

        <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
          <label>
            Type DELETE to confirm
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              autoComplete="off"
            />
          </label>
          <label>
            Current password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" className="ghost" onClick={onClose} disabled={deleting}>
              Cancel
            </button>
            <button type="submit" className="danger" disabled={!ready || deleting}>
              {deleting ? "Deleting…" : "Permanently Delete Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
