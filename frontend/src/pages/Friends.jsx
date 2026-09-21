import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Friends({ setUser }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState([]);
  const [data, setData] = useState({ friends: [], incoming: [], outgoing: [] });
  const [error, setError] = useState("");

  async function load() {
    setData(await api("/api/friends"));
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function search(e) {
    e.preventDefault();
    setFound((await api(`/api/friends/search?q=${encodeURIComponent(q)}`)).users);
  }

  async function request(userId) {
    setError("");
    try {
      await api("/api/friends/request", { method: "POST", body: { userId } });
      setFound([]);
      setQ("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function accept(id) {
    const res = await api(`/api/friends/${id}/accept`, { method: "POST" });
    if (res.user) setUser(res.user);
    await load();
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h2>Find players</h2>
        <p className="muted">Add friends to share a private season board.</p>
        {error && <div className="banner">{error}</div>}
        <form className="row" onSubmit={search}>
          <input placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="primary" type="submit">Search</button>
        </form>
        {found.map((u) => (
          <article key={u._id} className="task">
            <div>
              <div className="title" style={{ fontWeight: 700 }}>{u.name}</div>
              <div className="muted tiny">Lv {u.level} · {u.totalXp} XP</div>
            </div>
            <button className="primary" type="button" onClick={() => request(u._id)}>Invite</button>
          </article>
        ))}
        {data.incoming.length > 0 && <h3>Incoming</h3>}
        {data.incoming.map((f) => (
          <article key={f.id} className="task">
            <div>
              <div className="title" style={{ fontWeight: 700 }}>{f.user.name}</div>
              <div className="muted tiny">wants to compete with you</div>
            </div>
            <div className="row">
              <button className="primary" type="button" onClick={() => accept(f.id)}>Accept</button>
              <button className="ghost" type="button" onClick={() => api(`/api/friends/${f.id}/decline`, { method: "POST" }).then(load)}>Decline</button>
            </div>
          </article>
        ))}
      </section>
      <section className="card">
        <h2>Circle</h2>
        {data.friends.length === 0 && <p className="muted">No friends yet. Invite someone and race this month’s season.</p>}
        {data.friends.map((f) => (
          <article key={f.id} className="task">
            <div>
              <div className="title" style={{ fontWeight: 700 }}>{f.user.name}</div>
              <div className="muted tiny">Lv {f.user.level} · streak {f.user.currentStreak}d · {f.user.totalXp} XP</div>
            </div>
            <button className="danger" type="button" onClick={() => api(`/api/friends/${f.id}`, { method: "DELETE" }).then(load)}>Remove</button>
          </article>
        ))}
        {data.outgoing.length > 0 && <p className="muted">{data.outgoing.length} pending invite{data.outgoing.length === 1 ? "" : "s"}</p>}
      </section>
    </div>
  );
}
