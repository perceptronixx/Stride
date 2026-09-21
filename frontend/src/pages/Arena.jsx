import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Arena() {
  const [tab, setTab] = useState("board");
  const [scope, setScope] = useState("global");
  const [season, setSeason] = useState(null);
  const [board, setBoard] = useState([]);

  async function load() {
    const s = await api("/api/game/season");
    const b = await api(`/api/game/leaderboard?scope=${scope}`);
    setSeason(s);
    setBoard(b.board);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [scope]);

  return (
    <div className="grid-2">
      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>{season?.season?.name || "Season"}</h2>
            <p className="muted">Compete by completing tasks. Monthly board resets with the new season.</p>
          </div>
          <span className="xp-chip">Rank #{season?.rank || "—"}</span>
        </div>
        <div className="hud" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 16 }}>
          <div className="stat"><span className="muted tiny">Season XP</span><b>{season?.mine?.xp || 0}</b></div>
          <div className="stat"><span className="muted tiny">Season clears</span><b>{season?.mine?.tasksCompleted || 0}</b></div>
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className={tab === "board" ? "primary" : "ghost"} onClick={() => setTab("board")}>Leaderboard</button>
          <button className={tab === "badges" ? "primary" : "ghost"} onClick={() => setTab("badges")}>Badges</button>
        </div>
      </section>
      <section className="card">
        {tab === "board" ? (
          <>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0 }}>Board</h2>
              <select value={scope} onChange={(e) => setScope(e.target.value)} style={{ maxWidth: 160 }}>
                <option value="global">Everyone</option>
                <option value="friends">Friends</option>
              </select>
            </div>
            {board.length === 0 && <p className="muted">No scores yet. Complete a task to place.</p>}
            {board.map((row) => (
              <div key={row.userId} className={`board-row ${row.isYou ? "you" : ""}`}>
                <strong>#{row.rank}</strong>
                <div>
                  {row.name} {row.isYou && <span className="pill">you</span>}
                  <div className="muted tiny">Lv {row.level} · {row.currentStreak}d streak</div>
                </div>
                <span className="xp-chip">{row.xp} XP</span>
                <span className="muted tiny">{row.tasksCompleted} clears</span>
              </div>
            ))}
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 0 }}>Badge case</h2>
            <div className="badge-grid">
              {(season?.badges || []).map((b) => (
                <div key={b.key} className={`badge ${b.earned ? "" : "off"}`}>
                  <div style={{ fontSize: 22 }}>{b.icon}</div>
                  <strong>{b.name}</strong>
                  <div className="muted tiny">{b.blurb}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
