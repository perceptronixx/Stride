export default function AppPreview() {
  return (
    <div className="mockup-card">
      <div className="mockup-header">
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--mint)" }}>
            Live Arena Preview
          </span>
          <div style={{ fontFamily: "Syne, sans-serif", fontSize: 18, fontWeight: 700, color: "var(--white)" }}>
            Today&apos;s Quests
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span className="pill" style={{ background: "rgba(94, 234, 212, 0.15)", color: "var(--mint)" }}>
            Season 4
          </span>
        </div>
      </div>

      <div className="mockup-stats-bar">
        <div className="mockup-stat">
          <span className="muted tiny">Rank</span>
          <span className="val" style={{ color: "var(--mint)" }}>Lvl 3</span>
        </div>
        <div className="mockup-stat">
          <span className="muted tiny">Season XP</span>
          <span className="val" style={{ color: "var(--gold)" }}>340 XP</span>
        </div>
        <div className="mockup-stat">
          <span className="muted tiny">Streak</span>
          <span className="val" style={{ color: "#f87171" }}>🔥 7d</span>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
          <span className="muted">Form Progress</span>
          <span style={{ color: "var(--mint)", fontWeight: 600 }}>68% to Level 4</span>
        </div>
        <div className="xpbar" style={{ margin: 0, height: 6 }}>
          <span style={{ width: "68%" }} />
        </div>
      </div>

      <div>
        <div className="mockup-task-item completed">
          <div className="mockup-check-icon done">✓</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="task-text" style={{ fontSize: 14, fontWeight: 500 }}>
              Study Binary Search Trees
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
              09:30 AM &bull; Reflected &bull; +55 XP
            </div>
          </div>
          <span className="prio p1" style={{ fontSize: 10 }}>P1 first</span>
        </div>

        <div className="mockup-task-item">
          <div className="mockup-check-icon undone" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>
              Review System Architecture RFC
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
              02:00 PM &bull; 45m focus session
            </div>
          </div>
          <span className="prio p2" style={{ fontSize: 10 }}>P2 high</span>
        </div>

        <div className="mockup-task-item">
          <div className="mockup-check-icon undone" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>
              Refactor Database Indices
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
              05:30 PM &bull; Optional review
            </div>
          </div>
          <span className="prio p3" style={{ fontSize: 10 }}>P3 mid</span>
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          padding: "8px 12px",
          background: "rgba(94, 234, 212, 0.08)",
          borderRadius: 10,
          border: "1px dashed rgba(94, 234, 212, 0.3)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          color: "var(--mint)"
        }}
      >
        <span>✦</span>
        <span>Reflection verified &bull; Streak defended for today</span>
      </div>
    </div>
  );
}
