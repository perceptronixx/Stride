import { useState } from "react";
import { api } from "../api.js";

export default function Settings({ user, setUser }) {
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

  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <h2>Notifications & profile</h2>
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
  );
}
