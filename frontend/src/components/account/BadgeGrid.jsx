export default function BadgeGrid({ badges = [] }) {
  if (!badges.length) {
    return <p className="muted">Complete your first quest to start unlocking badges.</p>;
  }

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div>
      <p className="muted tiny" style={{ marginTop: 0 }}>
        {earnedCount} of {badges.length} unlocked
      </p>
      <div className="badge-grid">
        {badges.map((b) => (
          <article
            key={b.key}
            className={`badge ${b.earned ? "" : "off"}`}
            aria-label={`${b.name}: ${b.earned ? "Earned" : `Locked, ${b.current} of ${b.target}`}`}
          >
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span style={{ fontSize: 22 }} aria-hidden="true">{b.icon}</span>
              {b.earned ? (
                <span className="pill" style={{ background: "rgba(94, 234, 212, 0.16)", color: "var(--mint)" }}>
                  Earned
                </span>
              ) : (
                <span className="pill">Locked</span>
              )}
            </div>
            <strong style={{ display: "block", marginTop: 6 }}>{b.name}</strong>
            <div className="muted tiny" style={{ marginTop: 2 }}>
              {b.earned ? b.blurb : b.requirement}
            </div>
            {b.earned ? (
              <div className="muted tiny" style={{ marginTop: 8, color: "var(--mint)" }}>
                {b.earnedAt ? `Unlocked ${new Date(b.earnedAt).toLocaleDateString()}` : "Unlocked"}
              </div>
            ) : (
              <div style={{ marginTop: 8 }}>
                <div className="xpbar" style={{ height: 6, marginTop: 0 }}>
                  <span style={{ width: `${b.pct}%` }} />
                </div>
                <div className="muted tiny" style={{ marginTop: 4 }}>
                  {b.current}/{b.target}
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
