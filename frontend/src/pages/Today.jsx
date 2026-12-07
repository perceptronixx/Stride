import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { PRIORITY_LABEL, todayIso, xpHint } from "../gameMeta.js";
import AvoidanceModal from "../components/AvoidanceModal.jsx";
import ReflectionModal from "../components/ReflectionModal.jsx";
import SlipRecoveryModal from "../components/SlipRecoveryModal.jsx";

export default function Today({ onReward }) {
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get("date") || todayIso());
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ title: "", notes: "", dueTime: "", priority: 2 });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [reflectingTask, setReflectingTask] = useState(null);
  const [avoidingTask, setAvoidingTask] = useState(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [obstacles, setObstacles] = useState([]);

  const undone = useMemo(() => tasks.filter((t) => t.status === "undone"), [tasks]);

  async function load(d = date) {
    setTasks((await api(`/api/tasks?date=${d}`)).tasks);
  }

  useEffect(() => {
    const fromUrl = params.get("date");
    if (fromUrl && fromUrl !== date) setDate(fromUrl);
  }, [params]);

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [date]);

  useEffect(() => {
    api("/api/obstacles")
      .then((d) => setObstacles(d.obstacles || []))
      .catch(() => {});
  }, []);

  async function add(e) {
    e.preventDefault();
    setError("");
    try {
      if (editing) {
        await api(`/api/tasks/${editing}`, { method: "PATCH", body: { ...form, priority: Number(form.priority) } });
        setEditing(null);
      } else {
        await api("/api/tasks", {
          method: "POST",
          body: { ...form, scheduledDate: date, priority: Number(form.priority) },
        });
      }
      setForm({ title: "", notes: "", dueTime: "", priority: 2 });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggle(task) {
    setError("");
    try {
      const isCompleted = task.status === "done" || task.status === "completed";
      if (isCompleted) {
        const data = await api(`/api/tasks/${task._id}/reopen`, { method: "POST" });
        onReward?.(data);
        await load();
      } else {
        const data = await api(`/api/tasks/${task._id}/complete`, { method: "POST" });
        await load();
        // Open reflection modal to prompt user for reflection, but user can close without XP
        setReflectingTask(data.task || { ...task, status: "done" });
      }
    } catch (err) {
      setError(err.message || "Could not update task.");
    }
  }

  async function remove(task) {
    setError("");
    try {
      const data = await api(`/api/tasks/${task._id}`, { method: "DELETE" });
      onReward?.(data);
      await load();
    } catch (err) {
      setError(err.message || "Could not delete task.");
    }
  }

  return (
    <div className="grid">
      <section className="card">
        <h2>{editing ? "Edit task" : "Log a quest"}</h2>
        <p className="muted">Undone work carries to tomorrow as P1. Finish on time for a +20 XP bonus.</p>
        {error && <div className="banner">{error}</div>}
        <form onSubmit={add} style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          <div className="row">
            <label style={{ flex: 1 }}>
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setParams({ date: e.target.value });
                }}
              />
            </label>
            <label style={{ flex: 1 }}>Time<input type="time" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} /></label>
          </div>
          <label>
            Priority · {xpHint(Number(form.priority))}
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{PRIORITY_LABEL[n]}</option>
              ))}
            </select>
          </label>
          <div className="row">
            <button className="primary" type="submit">{editing ? "Save changes" : "Pin to this day"}</button>
            {editing && (
              <button className="ghost" type="button" onClick={() => { setEditing(null); setForm({ title: "", notes: "", dueTime: "", priority: 2 }); }}>Cancel</button>
            )}
          </div>
        </form>
      </section>
      <section className="card">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{date}</h2>
          <div className="row">
            <span className="muted">{undone.length} still open</span>
            <Link to="/slayer" className="chip" style={{ textDecoration: "none", fontSize: 12 }}>
              Urge Surf
            </Link>
            <button
              type="button"
              className="ghost"
              style={{ fontSize: 12, padding: "6px 12px" }}
              onClick={() => setShowSlipModal(true)}
            >
              I Slipped
            </button>
          </div>
        </div>
        {tasks.length === 0 && <p className="muted">No quests on this date yet.</p>}
        {tasks.map((task) => {
          const isDone = task.status === "done" || task.status === "completed";
          const hasXp = Boolean(task.xp?.awarded || task.xpAwarded > 0);
          const earnedXp = task.xp?.earned || task.xpAwarded || 0;

          return (
            <article key={task._id} className={`task ${task.status}`}>
              <button className="check" onClick={() => toggle(task)} aria-label="toggle done" />
              <div>
                <div className="title" style={{ fontWeight: 700 }}>
                  {task.title}{" "}
                  {task.isComebackTask && <span className="pill">Comeback</span>}{" "}
                  {!isDone && task.starterXpAwarded && <span className="pill">2-min started</span>}
                </div>
                <div className="muted tiny">
                  {task.dueTime ? `at ${task.dueTime} · ` : ""}
                  {task.carryoverCount ? `carried ${task.carryoverCount}× from ${task.originalDate}` : `logged ${task.originalDate}`}
                  {hasXp ? ` · +${earnedXp} XP (Reflected ✓)` : isDone ? " · 0 XP (Reflection pending)" : ""}
                </div>
                {task.notes && <div>{task.notes}</div>}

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
                  {!isDone && (
                    <>
                      <button
                        className="chip"
                        type="button"
                        onClick={() => setAvoidingTask(task)}
                        style={{ fontSize: 12, color: "var(--mint)", borderColor: "rgba(94, 234, 212, 0.3)" }}
                      >
                        I&apos;m avoiding this
                      </button>
                      <button className="ghost" type="button" onClick={() => { setEditing(task._id); setForm({ title: task.title, notes: task.notes || "", dueTime: task.dueTime || "", priority: task.priority }); }}>Edit</button>
                    </>
                  )}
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
              <span className={`prio p${task.priority}`}>P{task.priority}</span>
            </article>
          );
        })}
      </section>

      {reflectingTask && (
        <ReflectionModal
          task={reflectingTask}
          onClose={() => setReflectingTask(null)}
          onReward={(payload) => {
            onReward?.(payload);
            load();
          }}
          onTaskUpdated={(updated) => {
            setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
            setReflectingTask(updated);
          }}
        />
      )}

      {avoidingTask && (
        <AvoidanceModal
          task={avoidingTask}
          onClose={() => setAvoidingTask(null)}
          onReward={onReward}
          onTaskUpdated={(updated) => {
            setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
            setAvoidingTask(updated);
          }}
        />
      )}

      {showSlipModal && (
        <SlipRecoveryModal
          obstacles={obstacles}
          onClose={() => setShowSlipModal(false)}
          onLogged={() => load()}
        />
      )}
    </div>
  );
}
