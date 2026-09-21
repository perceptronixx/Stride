import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import PublicLayout from "../components/public/PublicLayout.jsx";

export default function Auth({ mode, onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const path = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      onAuth(await api(path, { method: "POST", body: form }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PublicLayout>
      <div className="auth-wrap" style={{ minHeight: "70vh", padding: "48px 24px" }}>
        <div className="auth card">
          <h1 className="brand">Stride</h1>
          <p className="muted">
            {mode === "register"
              ? "Create your player account to start earning XP, building streaks, and competing on leaderboards."
              : "A seasonal arena for finishing real work. XP, streaks, friends, and a monthly board."}
          </p>
          {error && <div className="banner">{error}</div>}
          <form onSubmit={submit} className="row" style={{ flexDirection: "column", alignItems: "stretch", marginTop: 16 }}>
            {mode === "register" && (
              <label>
                Name
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your display name"
                  required
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                required
              />
            </label>
            {mode === "register" && (
              <label>
                Phone for SMS (optional)
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1... or +91..."
                />
              </label>
            )}
            <button className="primary" type="submit" style={{ marginTop: 8 }}>
              {mode === "register" ? "Enter the season" : "Sign in"}
            </button>
          </form>
          <div style={{ marginTop: 18, textAlign: "center" }}>
            <p className="muted" style={{ margin: 0 }}>
              {mode === "register" ? (
                <>Already competing? <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link></>
              ) : (
                <>New player? <Link to="/register" style={{ fontWeight: 600 }}>Create an account</Link></>
              )}
            </p>
            <div style={{ marginTop: 12 }}>
              <Link to="/demo" style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none" }}>
                Want to test first? <span style={{ color: "var(--mint)" }}>Try Interactive Demo &rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
