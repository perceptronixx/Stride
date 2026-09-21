import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { todayIso } from "../gameMeta.js";

function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => new Date());
  const [days, setDays] = useState({});
  const navigate = useNavigate();
  const key = monthKey(cursor);

  useEffect(() => {
    api(`/api/tasks/month?month=${key}`).then((d) => setDays(d.days)).catch(() => setDays({}));
  }, [key]);

  const cells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < first; i += 1) out.push(null);
    for (let d = 1; d <= count; d += 1) out.push(d);
    return out;
  }, [cursor]);

  const today = todayIso();

  function iso(day) {
    return `${key}-${String(day).padStart(2, "0")}`;
  }

  return (
    <section className="card">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0 }}>{cursor.toLocaleString(undefined, { month: "long", year: "numeric" })}</h2>
          <p className="muted">Open a day to plan or complete. Gold marks XP already banked.</p>
        </div>
        <div className="row">
          <button className="ghost" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>Prev</button>
          <button className="ghost" onClick={() => setCursor(new Date())}>This month</button>
          <button className="ghost" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>Next</button>
        </div>
      </div>
      <div className="cal">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="dow">{d}</div>
        ))}
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} className="day empty" />;
          const id = iso(day);
          const stats = days[id];
          return (
            <button key={id} className={`day ${id === today ? "today" : ""}`} onClick={() => navigate(`/?date=${id}`)}>
              <strong>{day}</strong>
              {stats && (
                <>
                  <div className="dots">
                    {stats.undone > 0 && <span className="dot undone" />}
                    {stats.done > 0 && <span className="dot done" />}
                  </div>
                  {stats.xp > 0 && <div className="xp">{stats.xp} XP</div>}
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
