export default function StatCard({ label, value, sub, progressPct = null, accent = "" }) {
  return (
    <div className="stat account-stat">
      <span className="muted tiny">{label}</span>
      <b className="stat-val-anim" style={accent ? { color: accent } : undefined}>
        {value}
      </b>
      {progressPct !== null && (
        <div
          className="xpbar"
          role="progressbar"
          aria-valuenow={Math.min(100, Math.max(0, progressPct))}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label} progress`}
        >
          <span style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }} />
        </div>
      )}
      {sub && <span className="muted tiny">{sub}</span>}
    </div>
  );
}
