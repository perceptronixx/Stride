import { useEffect, useState } from "react";
import { api } from "../api.js";
import ReflectionModal from "../components/ReflectionModal.jsx";

export default function Archive({ onReward }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [data, setData] = useState({ items: [], total: 0, page: 1 });
  const [reflectingTask, setReflectingTask] = useState(null);

  async function load(page = 1) {
    const params = new URLSearchParams({ page });
    if (q) params.set("q", q);
    if (status !== "all") params.set("status", status);
    setData(await api(`/api/tasks/archive?${params}`));
  }

  useEffect(() => {
    load(1).catch(() => {});
  }, [status]);

  async function remove(task) {
    const payload = await api(`/api/tasks/${task._id}`, { method: "DELETE" });
    onReward?.(payload);
    await load(data.page);
  }

  return (
    <section className="card">
      <h2>Full record</h2>
      <p className="muted">Completed work, carry-overs, and learning reflections stay here. Nothing is dropped.</p>
      <form className="row" style={{ margin: "16px 0" }} onSubmit={(e) => { e.preventDefault(); load(1); }}>
        <input placeholder="Search title" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="all">All</option>
          <option value="undone">Undone</option>
          <option value="done">Done</option>
        </select>
        <button className="primary" type="submit">Search</button>
      </form>
      {data.items.map((task) => {
        const isDone = task.status === "done" || task.status === "completed";
        const hasXp = Boolean(task.xp?.awarded || task.xpAwarded > 0);
        const earnedXp = task.xp?.earned || task.xpAwarded || 0;

        return (
          <article key={task._id} className={`task ${task.status}`}>
            <span className={`prio p${task.priority}`}>P{task.priority}</span>
            <div>
              <div className="title" style={{ fontWeight: 700 }}>{task.title}</div>
              <div className="muted tiny">
                {task.status} · on {task.scheduledDate} · originally {task.originalDate}
                {task.carryoverCount ? ` · carried ${task.carryoverCount}×` : ""}
                {hasXp ? ` · +${earnedXp} XP (Reflected ✓)` : isDone ? " · 0 XP (Reflection pending)" : ""}
              </div>

              {task.reflection?.learned && (
                <div
                  style={{
                    marginTop: 6,
                    padding: "4px 8px",
                    background: "rgba(94, 234, 212, 0.05)",
                    borderLeft: "2px solid var(--mint)",
                    borderRadius: 4,
                    fontSize: 12,
                    color: "#cbd5e1",
                  }}
                >
                  <b>Learned:</b> {task.reflection.learned}
                </div>
              )}

              <div className="row" style={{ marginTop: 8 }}>
                {isDone && !hasXp && (
                  <button
                    className="chip"
                    type="button"
                    onClick={() => setReflectingTask(task)}
                    style={{ fontSize: 11, color: "var(--gold)", borderColor: "rgba(245, 193, 92, 0.4)", fontWeight: 600 }}
                  >
                    ✦ Add Reflection for XP
                  </button>
                )}
                {isDone && hasXp && (
                  <button
                    className="chip"
                    type="button"
                    onClick={() => setReflectingTask(task)}
                    style={{ fontSize: 11, color: "var(--mint)", borderColor: "rgba(94, 234, 212, 0.3)" }}
                  >
                    View / Edit Reflection
                  </button>
                )}
                <button className="danger" type="button" onClick={() => remove(task)}>Delete</button>
              </div>
            </div>
          </article>
        );
      })}
      <p className="muted">{data.total} stored task{data.total === 1 ? "" : "s"}</p>

      {reflectingTask && (
        <ReflectionModal
          task={reflectingTask}
          onClose={() => setReflectingTask(null)}
          onReward={(payload) => {
            onReward?.(payload);
            load(data.page);
          }}
          onTaskUpdated={(updated) => {
            setData((prev) => ({
              ...prev,
              items: prev.items.map((t) => (t._id === updated._id ? updated : t)),
            }));
            setReflectingTask(updated);
          }}
        />
      )}
    </section>
  );
}
