import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Messages({ onRead }) {
  const [data, setData] = useState({ items: [], unread: 0 });

  async function load() {
    setData(await api("/api/messages"));
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function markAll() {
    await api("/api/messages/read-all", { method: "POST" });
    onRead?.();
    await load();
  }

  return (
    <section className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Alerts</h2>
        <button className="ghost" onClick={markAll}>Mark all read</button>
      </div>
      <p className="muted">{data.unread} unread · due times, carry-overs, badges, and friend invites land here.</p>
      {data.items.length === 0 && <p className="muted">Quiet for now. Complete a task or add a friend to stir the board.</p>}
      {data.items.map((m) => (
        <article key={m._id} className={`msg ${m.read ? "" : "unread"}`}>
          <div className="row"><strong>{m.title}</strong><span className="pill">{m.kind}</span></div>
          <div className="muted" style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
          <div className="muted tiny">{new Date(m.createdAt).toLocaleString()}</div>
        </article>
      ))}
    </section>
  );
}
