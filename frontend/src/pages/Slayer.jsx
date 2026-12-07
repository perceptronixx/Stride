import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { todayIso } from "../gameMeta.js";
import DailyCheckInCard from "../components/DailyCheckInCard.jsx";
import FocusTimerPanel from "../components/FocusTimerPanel.jsx";
import ObstacleOnboardingModal from "../components/ObstacleOnboardingModal.jsx";
import SlipRecoveryModal from "../components/SlipRecoveryModal.jsx";
import UrgeSurfPanel from "../components/UrgeSurfPanel.jsx";

export default function Slayer({ onReward }) {
  const [params] = useSearchParams();
  const requestedTab = params.get("tab");
  const initialTab =
    requestedTab === "checkin" || requestedTab === "insights" ? requestedTab : "timers";
  const initialTaskId = params.get("taskId") || "";

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [presets, setPresets] = useState([]);
  const [state, setState] = useState({
    obstacles: [],
    onboardingDone: false,
    activeSession: null,
    todayCheckIn: null,
    recentSlips: [],
    dailyUsage: null,
  });
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState(null);
  const [showOnboard, setShowOnboard] = useState(false);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [recoveringId, setRecoveringId] = useState("");

  async function loadAll() {
    setError("");
    try {
      const [cfg, obs, todayTasks, weekly] = await Promise.all([
        api("/api/obstacles/config"),
        api("/api/obstacles"),
        api(`/api/tasks?date=${todayIso()}`),
        api("/api/obstacles/insights"),
      ]);
      setPresets(cfg.presets || []);
      setState(obs);
      setTasks((todayTasks.tasks || []).filter((t) => t.status === "undone"));
      setInsights(weekly);
      if (!obs.onboardingDone && (obs.obstacles || []).length === 0) {
        setShowOnboard(true);
      }
    } catch (err) {
      setError(err.message || "Could not load Obstacle Slayer.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleReward(payload = {}) {
    onReward?.(payload);
    await loadAll();
  }

  async function recoverSlip(slipId) {
    setRecoveringId(slipId);
    try {
      const data = await api(`/api/obstacles/slips/${slipId}/recover`, { method: "POST" });
      await handleReward({ user: data.user, xp: data.xp, newBadges: data.newBadges });
    } catch (err) {
      setError(err.message || "Could not record recovery.");
    } finally {
      setRecoveringId("");
    }
  }

  async function archiveObstacle(id) {
    try {
      await api(`/api/obstacles/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err.message || "Could not archive obstacle.");
    }
  }

  if (loading) {
    return <section className="card muted">Loading your Obstacle Slayer arena…</section>;
  }

  const unrecoveredSlips = (state.recentSlips || []).filter((s) => !s.recoveredAt);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {error && <div className="banner" role="alert">{error}</div>}

      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>Obstacle Slayer</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Chip down distraction and avoidance HP with 10-min urge surfs, focus blocks, and tiny steps.
            </p>
          </div>
          <div className="row">
            <button type="button" className="ghost" onClick={() => setShowOnboard(true)}>
              + Pick Obstacles
            </button>
            <button type="button" className="danger" onClick={() => setShowSlipModal(true)}>
              I Slipped (No Guilt)
            </button>
          </div>
        </div>

        {unrecoveredSlips.length > 0 && (
          <div className="slip-card" style={{ marginTop: 14 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <strong>Active comeback window</strong>
                <div className="muted tiny">
                  {unrecoveredSlips[0].comebackSuggestion}
                </div>
              </div>
              <button
                type="button"
                className="primary"
                disabled={recoveringId === unrecoveredSlips[0]._id}
                onClick={() => recoverSlip(unrecoveredSlips[0]._id)}
              >
                {recoveringId === unrecoveredSlips[0]._id
                  ? "Saving…"
                  : "I'm back on track! (Claim Comeback)"}
              </button>
            </div>
          </div>
        )}

        {state.obstacles.length === 0 ? (
          <div style={{ marginTop: 16 }}>
            <p className="muted">No active obstacles yet. Pick 1–3 obstacles to track their HP.</p>
            <button type="button" className="primary" onClick={() => setShowOnboard(true)}>
              Choose Your Obstacles
            </button>
          </div>
        ) : (
          <div className="obstacle-grid" style={{ marginTop: 16 }}>
            {state.obstacles.map((obs) => {
              const pct = obs.maxHp ? Math.round((obs.hp / obs.maxHp) * 100) : 0;
              return (
                <article key={obs._id} className="obstacle-card">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <strong>{obs.name}</strong>
                    <span className="pill">{obs.defeatsCount || 0} defeated</span>
                  </div>
                  <div className="hp-meta">
                    <span className="tiny muted">HP</span>
                    <span className="tiny" style={{ fontWeight: 700 }}>
                      {obs.hp}/{obs.maxHp}
                    </span>
                  </div>
                  <div className="hp-bar" role="progressbar" aria-valuenow={obs.hp} aria-valuemin={0} aria-valuemax={obs.maxHp} aria-label={`${obs.name} HP`}>
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <div className="row" style={{ justifyContent: "space-between", marginTop: 10 }}>
                    <span className="muted tiny">{obs.totalDamageDealt || 0} total dmg</span>
                    <button
                      type="button"
                      className="ghost tiny"
                      style={{ padding: "4px 10px" }}
                      onClick={() => archiveObstacle(obs._id)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="row" role="tablist" aria-label="Obstacle Slayer tools">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "timers"}
          className={tab === "timers" ? "primary" : "ghost"}
          onClick={() => setTab("timers")}
        >
          Urge Surf & Focus
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "checkin"}
          className={tab === "checkin" ? "primary" : "ghost"}
          onClick={() => setTab("checkin")}
        >
          Daily Check-In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "insights"}
          className={tab === "insights" ? "primary" : "ghost"}
          onClick={() => setTab("insights")}
        >
          Weekly Patterns
        </button>
      </div>

      {tab === "timers" && (
        <div className="grid-2">
          <UrgeSurfPanel
            obstacles={state.obstacles}
            activeSession={state.activeSession}
            dailyUsage={state.dailyUsage}
            onSessionChange={(session) => setState((prev) => ({ ...prev, activeSession: session }))}
            onReward={handleReward}
          />
          <FocusTimerPanel
            obstacles={state.obstacles}
            tasks={tasks}
            initialTaskId={initialTaskId}
            activeSession={state.activeSession}
            dailyUsage={state.dailyUsage}
            onSessionChange={(session) => setState((prev) => ({ ...prev, activeSession: session }))}
            onReward={handleReward}
          />
        </div>
      )}

      {tab === "checkin" && (
        <DailyCheckInCard
          todayCheckIn={state.todayCheckIn}
          onSaved={(data) => handleReward({ user: data.user, xp: data.xp, newBadges: data.newBadges })}
        />
      )}

      {tab === "insights" && insights && (
        <div className="grid-2">
          <section className="card">
            <h2 style={{ marginTop: 0 }}>7-Day Averages (Private)</h2>
            <div className="hud" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 14 }}>
              <div className="stat">
                <span className="muted tiny">Short video / day</span>
                <b>{insights.summary.avgShortVideoHours}h</b>
              </div>
              <div className="stat">
                <span className="muted tiny">Phone / day</span>
                <b>{insights.summary.avgPhoneHours}h</b>
              </div>
              <div className="stat">
                <span className="muted tiny">Avg mood / energy</span>
                <b>{insights.summary.avgMood || "—"} / {insights.summary.avgEnergy || "—"}</b>
              </div>
              <div className="stat">
                <span className="muted tiny">Focus / Urge surfs</span>
                <b>{insights.summary.totalFocusMinutes}m · {insights.summary.totalUrgeSurfs}</b>
              </div>
            </div>
            <h3>Short-video hours (last 7 days)</h3>
            <div className="bars">
              {insights.days.map((d) => {
                const hrs = d.shortVideoHours ?? 0;
                const width = Math.min(100, Math.round((hrs / 6) * 100));
                return (
                  <div key={d.date} className="bar-row" style={{ gridTemplateColumns: "88px 1fr 48px" }}>
                    <span className="muted tiny">{d.date.slice(5)}</span>
                    <div className="bar"><span style={{ width: `${width}%` }} /></div>
                    <span className="muted tiny">{d.shortVideoHours == null ? "—" : `${hrs}h`}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Patterns Spotted</h2>
            <ul className="step-list">
              {(insights.patterns || []).map((pat, i) => (
                <li key={i} className="ifthen-item">
                  <span>{pat}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {showOnboard && (
        <ObstacleOnboardingModal
          presets={presets}
          onClose={() => setShowOnboard(false)}
          onComplete={async (data) => {
            setShowOnboard(false);
            if (data.user) onReward?.({ user: data.user });
            await loadAll();
          }}
        />
      )}

      {showSlipModal && (
        <SlipRecoveryModal
          obstacles={state.obstacles}
          onClose={() => setShowSlipModal(false)}
          onLogged={() => loadAll()}
        />
      )}
    </div>
  );
}
