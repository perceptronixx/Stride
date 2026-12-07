import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api.js";

export default function Settings({ user, setUser }) {
  const location = useLocation();
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || "",
    timezone: user.timezone || "Asia/Kolkata",
    notifyEmail: user.notifyEmail,
    notifySms: user.notifySms,
    notifyInApp: user.notifyInApp,
    reminderMinutesBefore: user.reminderMinutesBefore ?? 15,
  });
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  useEffect(() => {
    if (location.hash === "#password") {
      const el = document.getElementById("password");
      if (el) {
        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    }
  }, [location.hash]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaved("");
    try {
      const data = await api("/api/auth/me", { method: "PATCH", body: form });
      setUser(data.user);
      setSaved("Saved.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }
    try {
      await api("/api/account/password", {
        method: "POST",
        body: {
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        },
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwMsg("Password updated.");
    } catch (err) {
      setPwErr(err.message || "Could not update password.");
    }
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h2>Notifications &amp; profile</h2>
        <p className="muted">In-app alerts always work. Email and SMS need SMTP/Twilio on the server.</p>
        {error && <div className="banner">{error}</div>}
        {saved && <div className="banner">{saved}</div>}
        <form onSubmit={save} style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <label>Name<input value={form.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label>Phone for SMS<input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91..." /></label>
          <label>Timezone<input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} /></label>
          <label>
            Remind this many minutes before due time
            <input type="number" min="0" max="180" value={form.reminderMinutesBefore} onChange={(e) => set("reminderMinutesBefore", Number(e.target.value))} />
          </label>
          <label className="row" style={{ fontWeight: 500 }}>
            <input type="checkbox" checked={form.notifyInApp} onChange={(e) => set("notifyInApp", e.target.checked)} style={{ width: 18 }} />
            In-app alerts
          </label>
          <label className="row" style={{ fontWeight: 500 }}>
            <input type="checkbox" checked={form.notifyEmail} onChange={(e) => set("notifyEmail", e.target.checked)} style={{ width: 18 }} />
            Email
          </label>
          <label className="row" style={{ fontWeight: 500 }}>
            <input type="checkbox" checked={form.notifySms} onChange={(e) => set("notifySms", e.target.checked)} style={{ width: 18 }} />
            SMS
          </label>
          <button className="primary" type="submit">Save settings</button>
        </form>
      </section>

      <section id="password" className="card">
        <h2>Password &amp; security</h2>
        <p className="muted">Update your sign-in password. Use at least 6 characters.</p>
        {pwErr && <div className="banner" role="alert">{pwErr}</div>}
        {pwMsg && <div className="banner">{pwMsg}</div>}
        <form onSubmit={savePassword} style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <label>
            Current password
            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
          </label>
          <button className="primary" type="submit">Update password</button>
        </form>
      </section>
    </div>
  );
}
