import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getToken } from "../api.js";
import ActivityHeatmap from "../components/account/ActivityHeatmap.jsx";
import BadgeGrid from "../components/account/BadgeGrid.jsx";
import DeleteAccountModal from "../components/account/DeleteAccountModal.jsx";
import EditProfileModal from "../components/account/EditProfileModal.jsx";
import StatCard from "../components/account/StatCard.jsx";
import XPChart from "../components/account/XPChart.jsx";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function AccountSkeleton() {
  return (
    <div style={{ display: "grid", gap: 18 }} aria-busy="true" aria-label="Loading account profile">
      <div className="card skeleton" style={{ height: 124 }} />
      <div className="account-stats-grid">
        <div className="stat skeleton" style={{ height: 92 }} />
        <div className="stat skeleton" style={{ height: 92 }} />
        <div className="stat skeleton" style={{ height: 92 }} />
        <div className="stat skeleton" style={{ height: 92 }} />
      </div>
      <div className="grid-2">
        <div className="card skeleton" style={{ height: 240 }} />
        <div className="card skeleton" style={{ height: 240 }} />
      </div>
    </div>
  );
}

export default function Account({ setUser, onAccountDeleted }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState("");
  const [actionError, setActionError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/account/summary");
      setSummary(data);
    } catch (err) {
      setError(err.message || "Could not load your account summary.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function downloadExport(format) {
    setExporting(format);
    setActionError("");
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/account/export?format=${format}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = format === "csv" ? "stride-tasks-export.csv" : "stride-account-export.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err.message || "Could not export your data.");
    } finally {
      setExporting("");
    }
  }

  if (loading) return <AccountSkeleton />;

  if (error || !summary) {
    return (
      <section className="card" role="alert">
        <h2 style={{ marginTop: 0 }}>Could not load Account</h2>
        <p className="muted">{error || "Something went wrong."}</p>
        <button type="button" className="primary" onClick={load}>
          Retry
        </button>
      </section>
    );
  }

  const { profile, stats, streaks, xpBreakdown, badges, arenaAndFriends, records } = summary;
  const levelPct = stats.xpForNext
    ? Math.round((stats.xpIntoLevel / stats.xpForNext) * 100)
    : 0;
  const initials = (profile.name || "S").trim().slice(0, 2).toUpperCase();

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* 1. Profile Header */}
      <section className="card" aria-labelledby="account-profile-heading">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div className="row" style={{ gap: 16 }}>
            <div className="avatar-circle" aria-label={`${profile.name} avatar`}>
              {profile.avatar ? (
                <img src={profile.avatar} alt={`${profile.name} avatar`} />
              ) : (
                initials
              )}
            </div>
            <div>
              <div className="row" style={{ gap: 8 }}>
                <h2 id="account-profile-heading" style={{ margin: 0 }}>
                  {profile.name}
                </h2>
                <span className="xp-chip">
                  Lv {profile.level} · {profile.levelTitle}
                </span>
              </div>
              <div className="muted tiny" style={{ marginTop: 4 }}>
                {profile.username ? `@${profile.username} · ` : ""}
                {profile.email}
              </div>
              <div className="muted tiny" style={{ marginTop: 2 }}>
                Member since {profile.memberSinceDate} · Timezone {profile.timezone}
              </div>
            </div>
          </div>
          <button type="button" className="primary" onClick={() => setEditing(true)}>
            Edit profile
          </button>
        </div>
      </section>

      {/* 2. All-Time Stats */}
      <section aria-labelledby="all-time-heading">
        <h2 id="all-time-heading" className="sr-only">All-time stats</h2>
        {stats.totalTasksCreated === 0 && stats.totalXp === 0 && (
          <div className="banner" style={{ marginBottom: 12 }}>
            Complete your first quest to start your journey—your stats, heatmap, and records will light up here.
          </div>
        )}
        <div className="account-stats-grid">
          <StatCard
            label={`Level ${stats.level} · ${stats.levelTitle}`}
            value={`${stats.totalXp} XP`}
            progressPct={levelPct}
            sub={`${stats.xpIntoLevel}/${stats.xpForNext} XP to Level ${stats.level + 1}`}
          />
          <StatCard
            label="Quests created / cleared"
            value={`${stats.totalCompleted} / ${stats.totalTasksCreated}`}
            sub={`${stats.avgTasksPerDay} completed / day avg`}
          />
          <StatCard
            label="On-time clears"
            value={stats.totalOnTimeClears}
            sub={`${stats.onTimeRate}% on-time rate`}
            accent="var(--mint)"
          />
          <StatCard
            label="Active days"
            value={streaks.totalActiveDays}
            sub={`Current ${streaks.currentStreak}d · Best ${streaks.longestStreak}d`}
            accent="var(--gold)"
          />
        </div>
      </section>

      {/* 3. Streaks & 12-Week Heatmap */}
      <section className="card" aria-labelledby="streaks-heading">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <div>
            <h2 id="streaks-heading" style={{ margin: 0 }}>Streaks &amp; 12-Week Activity</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Daily clears and XP earned in your {profile.timezone} timezone.
            </p>
          </div>
          <div className="row">
            <span className="pill">Current: {streaks.currentStreak}d</span>
            <span className="pill">Best: {streaks.longestStreak}d</span>
            <span className="pill">❄ {streaks.streakFreezes} freeze</span>
          </div>
        </div>
        <ActivityHeatmap heatmap={streaks.heatmap} totalActiveDays={streaks.totalActiveDays} />
      </section>

      {/* 4 & 6. XP Breakdown + Arena & Friends Summary */}
      <div className="grid-2">
        <section className="card" aria-labelledby="xp-breakdown-heading">
          <h2 id="xp-breakdown-heading" style={{ marginTop: 0 }}>XP Breakdown</h2>
          <XPChart xpBreakdown={xpBreakdown} />
        </section>

        <div style={{ display: "grid", gap: 18 }}>
          <section className="card" aria-labelledby="arena-friends-heading">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 id="arena-friends-heading" style={{ margin: 0 }}>Arena &amp; Friends</h2>
              <span className="xp-chip">Rank #{arenaAndFriends.currentRank}</span>
            </div>
            <p className="muted" style={{ marginTop: 4 }}>
              {arenaAndFriends.seasonName}
            </p>
            <div className="hud" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 14 }}>
              <div className="stat">
                <span className="muted tiny">Season XP</span>
                <b>{arenaAndFriends.currentSeasonXp}</b>
                <span className="muted tiny">{arenaAndFriends.currentSeasonClears} clears</span>
              </div>
              <div className="stat">
                <span className="muted tiny">All-time season pts</span>
                <b>{arenaAndFriends.allTimeSeasonPoints}</b>
                <span className="muted tiny">{arenaAndFriends.seasonsPlayed} season{arenaAndFriends.seasonsPlayed === 1 ? "" : "s"}</span>
              </div>
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="muted">
                <b>{arenaAndFriends.friendsCount}</b> friend{arenaAndFriends.friendsCount === 1 ? "" : "s"} in your circle
              </span>
              <div className="row">
                <Link to="/arena" className="ghost" style={{ textDecoration: "none", padding: "6px 12px" }}>
                  Open Arena →
                </Link>
                <Link to="/friends" className="ghost" style={{ textDecoration: "none", padding: "6px 12px" }}>
                  Friends →
                </Link>
              </div>
            </div>
          </section>

          {/* 7. Records & Fun Facts */}
          <section className="card" aria-labelledby="records-heading">
            <h2 id="records-heading" style={{ marginTop: 0 }}>Records &amp; Fun Facts</h2>
            <div className="records-grid">
              <div className="record-item">
                <span className="muted tiny">Best day</span>
                <strong>
                  {records.bestDay
                    ? `${records.bestDay.date} (${records.bestDay.xp} XP · ${records.bestDay.tasks} tasks)`
                    : "No activity yet"}
                </strong>
              </div>
              <div className="record-item">
                <span className="muted tiny">Most productive weekday</span>
                <strong>
                  {records.mostProductiveWeekday
                    ? `${records.mostProductiveWeekday.weekday} (${records.mostProductiveWeekday.count} clears)`
                    : "Not enough data"}
                </strong>
              </div>
              <div className="record-item">
                <span className="muted tiny">Longest on-time chain</span>
                <strong>{records.longestOnTimeChain} quest{records.longestOnTimeChain === 1 ? "" : "s"}</strong>
              </div>
              <div className="record-item">
                <span className="muted tiny">First quest logged</span>
                <strong>{records.firstTaskDate || "None yet"}</strong>
              </div>
            </div>

            <h3 style={{ marginBottom: 8 }}>Journey so far</h3>
            <ul className="timeline">
              {(records.milestones || []).map((m) => (
                <li key={m.key}>
                  <span className="timeline-dot" aria-hidden="true" />
                  <div>
                    <strong>{m.title}</strong>
                    <div className="muted tiny">{m.detail} · {m.date}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* 5. Badges */}
      <section className="card" aria-labelledby="badges-heading">
        <h2 id="badges-heading" style={{ marginTop: 0 }}>Badges</h2>
        <BadgeGrid badges={badges} />
      </section>

      {/* 8. Account Actions */}
      <section className="card" aria-labelledby="actions-heading">
        <h2 id="actions-heading" style={{ marginTop: 0 }}>Account Actions</h2>
        <p className="muted">
          Manage your password, download a personal copy of your quests and history, or close your account.
        </p>
        {actionError && <div className="banner" role="alert">{actionError}</div>}
        <div className="row">
          <Link to="/settings#password" className="ghost" style={{ textDecoration: "none" }}>
            Change password
          </Link>
          <button
            type="button"
            className="ghost"
            onClick={() => downloadExport("json")}
            disabled={Boolean(exporting)}
          >
            {exporting === "json" ? "Exporting JSON…" : "Export JSON"}
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => downloadExport("csv")}
            disabled={Boolean(exporting)}
          >
            {exporting === "csv" ? "Exporting CSV…" : "Export CSV"}
          </button>
          <button type="button" className="danger" onClick={() => setDeleting(true)}>
            Delete account
          </button>
        </div>
      </section>

      {editing && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={async (updatedUser) => {
            if (updatedUser) setUser?.(updatedUser);
            await load();
          }}
        />
      )}

      {deleting && (
        <DeleteAccountModal
          onClose={() => setDeleting(false)}
          onDeleted={() => onAccountDeleted?.()}
        />
      )}
    </div>
  );
}
