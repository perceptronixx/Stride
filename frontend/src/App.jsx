import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { api, getToken, setToken } from "./api.js";
import Account from "./pages/Account.jsx";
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

function NavIcon({ name }) {
  const props = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  switch (name) {
    case "today":
      return <svg {...props}><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    case "slayer":
      return <svg {...props}><path d="M14.5 17.5L3 6V3h3l11.5 11.5" /><path d="M13 19l6-6" /></svg>;
    case "calendar":
      return <svg {...props}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
    case "archive":
      return <svg {...props}><rect x="2" y="4" width="20" height="5" rx="1" /><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" /><path d="M10 13h4" /></svg>;
    case "arena":
      return <svg {...props}><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" /></svg>;
    case "friends":
      return <svg {...props}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "insights":
      return <svg {...props}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>;
    case "alerts":
      return <svg {...props}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>;
    case "account":
      return <svg {...props}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
    default:
      return <svg {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 0 1 0 4h-.09c-.74-.02-1.25.4-1.51 1z" /></svg>;
  }
}

const links = [
  { to: "/", label: "Today", icon: "today", end: true },
  { to: "/slayer", label: "Slayer", icon: "slayer" },
  { to: "/calendar", label: "Calendar", icon: "calendar" },
  { to: "/archive", label: "Archive", icon: "archive" },
  { to: "/arena", label: "Arena", icon: "arena" },
  { to: "/friends", label: "Friends", icon: "friends" },
  { to: "/insights", label: "Insights", icon: "insights" },
  { to: "/alerts", label: "Alerts", icon: "alerts" },
  { to: "/account", label: "Account", icon: "account" },
  { to: "/settings", label: "Settings", icon: "settings" },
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
        <nav aria-label="Main navigation">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              <span className="rail-link-inner">
                <NavIcon name={l.icon} />
                <span>{l.label}</span>
              </span>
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
          <Route path="/account" element={<Account setUser={setUser} onAccountDeleted={logout} />} />
          <Route path="/settings" element={<Settings user={user} setUser={setUser} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
