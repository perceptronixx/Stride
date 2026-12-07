import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { api, getToken, setToken } from "./api.js";
import Archive from "./pages/Archive.jsx";
import Arena from "./pages/Arena.jsx";
import Auth from "./pages/Auth.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import Friends from "./pages/Friends.jsx";
import Insights from "./pages/Insights.jsx";
import Messages from "./pages/Messages.jsx";
import Settings from "./pages/Settings.jsx";
import Slayer from "./pages/Slayer.jsx";
import Today from "./pages/Today.jsx";
import PublicLayout from "./components/public/PublicLayout.jsx";
import Home from "./pages/public/Home.jsx";
import HowItWorks from "./pages/public/HowItWorks.jsx";
import Features from "./pages/public/Features.jsx";
import Community from "./pages/public/Community.jsx";
import Demo from "./pages/public/Demo.jsx";

const links = [
  { to: "/", label: "Today", end: true },
  { to: "/slayer", label: "Slayer" },
  { to: "/calendar", label: "Calendar" },
  { to: "/archive", label: "Archive" },
  { to: "/arena", label: "Arena" },
  { to: "/friends", label: "Friends" },
  { to: "/insights", label: "Insights" },
  { to: "/alerts", label: "Alerts" },
  { to: "/settings", label: "Settings" },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function boot() {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const data = await api("/api/auth/me");
        setUser(data.user);
        const notes = await api("/api/messages/unread-count");
        setUnread(notes.unread);
      } catch {
        setToken(null);
      } finally {
        setReady(true);
      }
    }
    boot();
  }, []);

  function flash(text) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2400);
  }

  function applyUser(next) {
    if (next) setUser(next);
  }

  function onReward(payload) {
    applyUser(payload.user);
    if (payload.newBadges?.length) flash(`Badge: ${payload.newBadges[0].name}`);
    else if (payload.xp) flash(`+${payload.xp} XP`);
  }

  function onAuth(payload) {
    setToken(payload.token);
    setUser(payload.user);
    navigate("/");
  }

  function logout() {
    setToken(null);
    setUser(null);
    navigate("/login");
  }

  if (!ready) return <div className="auth-wrap muted">Opening the arena…</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/how-it-works" element={<PublicLayout><HowItWorks /></PublicLayout>} />
        <Route path="/features" element={<PublicLayout><Features /></PublicLayout>} />
        <Route path="/community" element={<PublicLayout><Community /></PublicLayout>} />
        <Route path="/demo" element={<PublicLayout><Demo /></PublicLayout>} />
        <Route path="/login" element={<Auth mode="login" onAuth={onAuth} />} />
        <Route path="/register" element={<Auth mode="register" onAuth={onAuth} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  const fill = user.xpForNext ? Math.round((user.xpIntoLevel / user.xpForNext) * 100) : 0;

  return (
    <div className="app">
      <aside className="rail">
        <h1 className="brand">Stride</h1>
        <p className="tagline">Finish tasks. Climb the season.</p>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.label}
              {l.to === "/alerts" && unread > 0 ? <span className="pill">{unread}</span> : null}
            </NavLink>
          ))}
          <button className="ghost" onClick={logout}>Sign out</button>
        </nav>
      </aside>
      <div className="stage">
        <section className="hud">
          <div className="stat">
            <span className="muted tiny">Level {user.level}</span>
            <b>{user.totalXp} XP</b>
            <div className="xpbar"><span style={{ width: `${fill}%` }} /></div>
            <div className="muted tiny">{user.xpIntoLevel}/{user.xpForNext} to next form</div>
          </div>
          <div className="stat">
            <span className="muted tiny">Streak</span>
            <b>{user.currentStreak}d</b>
            <span className="muted tiny">
              best {user.longestStreak}d · ❄ {user.streakFreezes ?? 1} freeze
            </span>
          </div>
          <div className="stat"><span className="muted tiny">Clears</span><b>{user.tasksCompleted}</b><span className="muted tiny">{user.onTimeCount} on time</span></div>
          <div className="stat"><span className="muted tiny">Badges</span><b>{user.badges?.length || 0}</b><span className="muted tiny">season climb</span></div>
        </section>
        <Routes>
          <Route path="/" element={<Today user={user} onReward={onReward} />} />
          <Route path="/slayer" element={<Slayer onReward={onReward} />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/archive" element={<Archive onReward={onReward} />} />
          <Route path="/arena" element={<Arena />} />
          <Route path="/friends" element={<Friends setUser={setUser} />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/alerts" element={<Messages onRead={() => setUnread(0)} />} />
          <Route path="/settings" element={<Settings user={user} setUser={setUser} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
