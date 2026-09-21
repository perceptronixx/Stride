// Demonstration data structured for easy future replacement with backend API
const DEMO_LEADERBOARD = [
  { rank: 1, name: "Alex", xp: 8420, streak: 28, level: 14, badge: "🥇" },
  { rank: 2, name: "Sarah", xp: 8120, streak: 24, level: 13, badge: "🥈" },
  { rank: 3, name: "Rahul", xp: 7890, streak: 31, level: 13, badge: "🥉" },
  { rank: 4, name: "Maya", xp: 7540, streak: 19, level: 12, badge: "✦" },
  { rank: 5, name: "Jordan", xp: 6980, streak: 15, level: 11, badge: "✦" },
];

export default function LeaderboardPreview({ data = DEMO_LEADERBOARD, title = "Monthly Arena Leaderboard" }) {
  return (
    <div className="leaderboard-card">
      <div className="leaderboard-header">
        <div>
          <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--mint)", fontWeight: 700 }}>
            Season 4 Arena Standings
          </span>
          <h3 style={{ marginTop: 2 }}>{title}</h3>
        </div>
        <span className="pill" style={{ background: "rgba(94, 234, 212, 0.12)", color: "var(--mint)" }}>
          Demo Data
        </span>
      </div>

      <div className="leaderboard-list">
        {data.map((item) => (
          <div key={item.rank} className={`leaderboard-row rank-${item.rank}`}>
            <div className="leaderboard-user">
              <span className="leaderboard-rank">
                {item.rank <= 3 ? item.badge : `#${item.rank}`}
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>
                  Level {item.level} &bull; 🔥 {item.streak}d streak
                </div>
              </div>
            </div>
            <div className="leaderboard-xp">
              {item.xp.toLocaleString()} XP
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>
        Monthly seasons reset on the 1st. Climb ranks to earn seasonal badge forms.
      </div>
    </div>
  );
}
