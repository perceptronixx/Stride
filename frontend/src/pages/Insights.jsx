import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";

export default function Insights() {
  const [stats, setStats] = useState(null);
  const [obstacleInsights, setObstacleInsights] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/game/stats").then(setStats).catch((err) => setError(err.message || "Could not load insights."));
    api("/api/obstacles/insights").then(setObstacleInsights).catch(() => {});
  }, []);

  const heat = useMemo(() => {
    if (!stats) return [];
    const days = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      days.push({ iso, xp: stats.byDay[iso] || 0 });
    }
    return days;
  }, [stats]);

  if (error) return <section className="card"><div className="banner" role="alert">{error}</div></section>;
  if (!stats) return <section className="card muted">Reading your season…</section>;

  const maxP = Math.max(1, ...stats.priority.map((p) => p.count));
  const total = (stats.counts.done || 0) + (stats.counts.undone || 0);
  const rate = total ? Math.round((stats.counts.done / total) * 100) : 0;
  const maxXp = Math.max(1, ...heat.map((d) => d.xp));

  return (
    <div className="grid-2">
      <section className="card">
        <h2>Season pulse</h2>
        <p className="muted">{stats.season.name} · rank #{stats.rank}</p>
        <div className="hud" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
          <div className="stat"><span className="muted tiny">Season XP</span><b>{stats.seasonXp}</b></div>
          <div className="stat"><span className="muted tiny">Clear rate</span><b>{rate}%</b></div>
          <div className="stat"><span className="muted tiny">Open</span><b>{stats.counts.undone || 0}</b></div>
        </div>
        <h3>Last 30 days XP</h3>
        <div className="heat" title="XP heat">
          {heat.map((d) => {
            const t = d.xp / maxXp;
            const cls = d.xp === 0 ? "" : t > 0.66 ? "s3" : t > 0.33 ? "s2" : "s1";
            return <i key={d.iso} className={cls} title={`${d.iso}: ${d.xp} XP`} />;
          })}
        </div>
      </section>
      <section className="card">
        <h2>Priority mix</h2>
        <div className="bars">
          {[1, 2, 3, 4, 5].map((p) => {
            const row = stats.priority.find((x) => x._id === p) || { count: 0, xp: 0 };
            return (
              <div key={p} className="bar-row">
                <span className={`prio p${p}`}>P{p}</span>
                <div className="bar"><span style={{ width: `${(row.count / maxP) * 100}%` }} /></div>
                <span className="muted">{row.count}</span>
              </div>
            );
          })}
        </div>
        <p className="muted" style={{ marginTop: 16 }}>
          Higher priorities pay more XP. Carry-over still scores, but on-time clears earn a bonus.
        </p>
      </section>

      {obstacleInsights && (
        <section className="card" style={{ gridColumn: "1 / -1" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Weekly Obstacle &amp; Screen-Time Patterns (Private)</h2>
            <span className="pill">
              Avg {obstacleInsights.summary.avgShortVideoHours}h short video · {obstacleInsights.summary.totalFocusMinutes}m focus
            </span>
          </div>
          <div className="grid-2" style={{ marginTop: 14 }}>
            <div className="bars">
              {obstacleInsights.days.map((d) => {
                const hrs = d.shortVideoHours ?? 0;
                const width = Math.min(100, Math.round((hrs / 6) * 100));
                return (
                  <div key={d.date} className="bar-row" style={{ gridTemplateColumns: "88px 1fr 48px" }}>
                    <span className="muted tiny">{d.date.slice(5)}</span>
                    <div className="bar"><span style={{ width: `${width}%` }} /></div>
                    <span className="muted tiny">{d.shortVideoHours == null ? "—" : `${hrs}h`}</span>
                  </div>
                );
              })}
            </div>
            <ul className="step-list">
              {(obstacleInsights.patterns || []).map((pat, idx) => (
                <li key={idx} className="ifthen-item">
                  <span>{pat}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
