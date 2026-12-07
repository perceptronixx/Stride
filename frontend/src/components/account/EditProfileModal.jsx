import { useState } from "react";
import { api } from "../../api.js";

function resizeImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxSide = 160;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function EditProfileModal({ profile, onClose, onSaved }) {
  const [name, setName] = useState(profile?.name || "");
  const [username, setUsername] = useState(profile?.username || "");
  const [avatar, setAvatar] = useState(profile?.avatar || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Please choose an image smaller than 5 MB.");
      return;
    }
    setError("");
    try {
      const dataUrl = await resizeImageFile(file);
      setAvatar(dataUrl);
    } catch (err) {
      setError(err.message || "Could not process image.");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = await api("/api/account/profile", {
        method: "PATCH",
        body: { name: name.trim(), username: username.trim(), avatar },
      });
      onSaved?.(data.user);
      onClose();
    } catch (err) {
      setError(err.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="edit-profile-title" className="modal-title">Edit profile</h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        {error && <div className="banner" role="alert">{error}</div>}

        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <div className="row">
            <div className="avatar-circle" style={{ width: 56, height: 56, fontSize: 20 }}>
              {avatar ? (
                <img src={avatar} alt="Avatar preview" />
              ) : (
                (name || "S").slice(0, 2).toUpperCase()
              )}
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <label className="ghost" style={{ cursor: "pointer", padding: "6px 12px", borderRadius: 999 }}>
                Upload photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFile}
                  style={{ display: "none" }}
                />
              </label>
              {avatar && (
                <button type="button" className="ghost tiny" onClick={() => setAvatar("")}>
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <label>
            Display name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </label>

          <label>
            Username (optional, 3–24 lowercase chars)
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. arjun_strider"
              maxLength={32}
            />
          </label>

          <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" className="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
