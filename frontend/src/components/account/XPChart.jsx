import { useMemo, useState } from "react";

const RANGES = [
  { key: "d7", label: "7D" },
  { key: "d30", label: "30D" },
  { key: "all", label: "All" },
];

export default function XPChart({ xpBreakdown }) {
  const [range, setRange] = useState("d7");

  const points = useMemo(() => {
    if (!xpBreakdown?.series) return [];
    return xpBreakdown.series[range] || [];
  }, [xpBreakdown, range]);

  const maxXp = useMemo(
    () => Math.max(1, ...points.map((p) => p.xp || 0)),
    [points]
  );

  const byPriority = xpBreakdown?.byPriority || [];
  const maxPriorityXp = Math.max(1, ...byPriority.map((p) => p.xp || 0));
  const hasAnyXp =
    points.some((p) => p.xp > 0) ||
    byPriority.some((p) => p.xp > 0) ||
    (xpBreakdown?.otherXp || 0) > 0;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>XP over time</strong>
          <div className="row" role="group" aria-label="XP chart range">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={range === r.key ? "primary" : "ghost"}
                style={{ padding: "5px 12px", fontSize: 12 }}
                onClick={() => setRange(r.key)}
                aria-pressed={range === r.key}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {!hasAnyXp || points.length === 0 ? (
          <div className="empty-box">
            <p className="muted" style={{ margin: 0 }}>
              Complete your first quest and submit a reflection to see your XP curve grow.
            </p>
          </div>
        ) : (
          <div
            className={`xp-chart ${range === "d30" ? "compact" : ""}`}
            role="img"
            aria-label={`XP bar chart for ${range}`}
          >
            {points.map((pt, idx) => {
              const heightPct = pt.xp > 0 ? Math.max(6, Math.round((pt.xp / maxXp) * 100)) : 2;
              const showLabel =
                range !== "d30" || idx === 0 || idx === points.length - 1 || idx % 5 === 0;
              return (
                <div key={pt.date} className="xp-col" title={`${pt.date}: ${pt.xp} XP`}>
                  <div className="xp-col-track">
                    <span
                      className={`xp-col-fill ${pt.xp > 0 ? "has" : ""}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="xp-col-label">{showLabel ? pt.label : ""}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>XP by priority &amp; bonuses</strong>
          <span className="xp-chip">
            +{xpBreakdown?.onTimeBonusXp || 0} on-time bonus XP
          </span>
        </div>
        <div className="bars">
          {byPriority.map((row) => {
            const pct = row.xp > 0 ? Math.round((row.xp / maxPriorityXp) * 100) : 0;
            return (
              <div
                key={row.priority}
                className="bar-row"
                style={{ gridTemplateColumns: "48px 1fr 96px" }}
              >
                <span className={`prio p${row.priority}`}>{row.label}</span>
                <div className="bar">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <span className="muted tiny" style={{ textAlign: "right" }}>
                  {row.xp} XP ({row.count})
                </span>
              </div>
            );
          })}
        </div>
        {(xpBreakdown?.otherXp || 0) > 0 && (
          <p className="muted tiny" style={{ marginTop: 10, marginBottom: 0 }}>
            Includes <b>{xpBreakdown.otherXp} XP</b> from Obstacle Slayer timers, check-ins, and comeback resets.
          </p>
        )}
      </div>
    </div>
  );
}
