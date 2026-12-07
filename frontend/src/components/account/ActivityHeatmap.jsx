export default function ActivityHeatmap({ heatmap = [], totalActiveDays = 0 }) {
  if (!heatmap.length || totalActiveDays === 0) {
    return (
      <div className="empty-box">
        <p className="muted" style={{ margin: 0 }}>
          No activity logged in the last 12 weeks yet. Complete a quest or reflection to light up your first tile.
        </p>
      </div>
    );
  }

  // Pad leading empty slots so the first day aligns to its day-of-week row (Sun=0..Sat=6)
  const firstDow = new Date(`${heatmap[0].date}T12:00:00Z`).getUTCDay();
  const cells = [
    ...Array.from({ length: firstDow }, (_, idx) => ({ empty: true, key: `pad-${idx}` })),
    ...heatmap.map((cell) => ({ ...cell, key: cell.date })),
  ];

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <div>
      <div className="heatmap-scroll" role="region" aria-label="12-week daily activity heatmap">
        <div className="heatmap-dow-labels" aria-hidden="true">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>
        <div className="heatmap-weeks">
          {weeks.map((week, wi) => (
            <div key={`w-${wi}`} className="heatmap-col">
              {week.map((cell) => {
                if (cell.empty) {
                  return <span key={cell.key} className="hm-cell empty" aria-hidden="true" />;
                }
                const label = `${cell.date}: ${cell.tasksDone} task${cell.tasksDone === 1 ? "" : "s"}, ${cell.xp} XP`;
                return (
                  <span
                    key={cell.key}
                    className={`hm-cell lv${cell.intensity}`}
                    title={label}
                    aria-label={label}
                    tabIndex={0}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 10 }}>
        <span className="muted tiny">Last 12 weeks ({heatmap[0]?.date} → {heatmap[heatmap.length - 1]?.date})</span>
        <div className="row" style={{ gap: 4 }} aria-hidden="true">
          <span className="muted tiny">Less</span>
          {[0, 1, 2, 3, 4].map((lv) => (
            <span key={lv} className={`hm-cell lv${lv}`} style={{ width: 11, height: 11 }} />
          ))}
          <span className="muted tiny">More</span>
        </div>
      </div>
    </div>
  );
}
