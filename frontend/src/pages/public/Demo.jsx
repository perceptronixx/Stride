import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import CTAButton from "../../components/public/CTAButton.jsx";

const STORAGE_KEY = "stride_demo_state_v1";

const INITIAL_DEMO_TASKS = [
  {
    id: "demo-1",
    title: "Study Binary Search Trees",
    priority: 1,
    time: "09:30",
    status: "undone",
    reflection: null,
  },
  {
    id: "demo-2",
    title: "Review System Architecture RFC",
    priority: 2,
    time: "14:00",
    status: "undone",
    reflection: null,
  },
];

const INITIAL_DEMO_LEADERBOARD = [
  { rank: 1, name: "Alex", xp: 8420, streak: 28, level: 14, badge: "🥇" },
  { rank: 2, name: "Sarah", xp: 8120, streak: 24, level: 13, badge: "🥈" },
  { rank: 3, name: "Rahul", xp: 7890, streak: 31, level: 13, badge: "🥉" },
  { rank: 4, name: "Maya", xp: 7540, streak: 19, level: 12, badge: "✦" },
  { rank: 5, name: "Jordan", xp: 6980, streak: 15, level: 11, badge: "✦" },
  { rank: 6, name: "Chloe", xp: 420, streak: 5, level: 3, badge: "✦" },
  { rank: 7, name: "You (Demo Player)", xp: 45, streak: 3, level: 1, isUser: true, badge: "👤" },
];

const PRIORITY_META = {
  1: { label: "P1 first", xp: 55, class: "p1" },
  2: { label: "P2 high", xp: 40, class: "p2" },
  3: { label: "P3 mid", xp: 28, class: "p3" },
  4: { label: "P4 low", xp: 18, class: "p4" },
  5: { label: "P5 later", xp: 12, class: "p5" },
};

export default function Demo() {
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.tasks || INITIAL_DEMO_TASKS;
      }
    } catch {
      // fallback
    }
    return INITIAL_DEMO_TASKS;
  });

  const [stats, setStats] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.stats) return parsed.stats;
      }
    } catch {
      // fallback
    }
    return { level: 1, xp: 45, xpNeeded: 100, streak: 3, clears: 2 };
  });

  const [leaderboard, setLeaderboard] = useState(INITIAL_DEMO_LEADERBOARD);

  // Task form state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState(2);
  const [newTaskTime, setNewTaskTime] = useState("16:00");

  // Active task for reflection modal
  const [reflectingTask, setReflectingTask] = useState(null);
  const [learned, setLearned] = useState("");
  const [accomplished, setAccomplished] = useState("");
  const [problems, setProblems] = useState("");
  const [reflectionError, setReflectionError] = useState("");

  // Feedback banner / toast
  const [toastMessage, setToastMessage] = useState("");

  // Persist to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks, stats }));
    } catch {
      // ignore
    }
  }, [tasks, stats]);

  // Update leaderboard with player stats
  useEffect(() => {
    setLeaderboard((prev) => {
      const updated = prev.map((item) =>
        item.isUser ? { ...item, xp: stats.xp, streak: stats.streak, level: stats.level } : item
      );
      // sort by XP descending
      updated.sort((a, b) => b.xp - a.xp);
      return updated.map((item, idx) => ({ ...item, rank: idx + 1 }));
    });
  }, [stats]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const task = {
      id: "demo-" + Date.now(),
      title: newTaskTitle.trim(),
      priority: Number(newTaskPriority),
      time: newTaskTime || "12:00",
      status: "undone",
      reflection: null,
    };

    setTasks([task, ...tasks]);
    setNewTaskTitle("");
    showToast(`Quest logged: "${task.title}"`);
  };

  const handleToggleTask = (task) => {
    if (task.status === "done") {
      // Reopen task and revoke XP if it had been awarded
      const hadXp = task.xp?.awarded && task.xp?.earned > 0;
      if (hadXp) {
        setStats((prev) => ({
          ...prev,
          xp: Math.max(0, prev.xp - task.xp.earned),
          clears: Math.max(0, prev.clears - 1),
        }));
      }
      setTasks(
        tasks.map((t) =>
          t.id === task.id
            ? { ...t, status: "undone", xp: { base: 0, earned: 0, awarded: false } }
            : t
        )
      );
      showToast("Task reopened");
      return;
    }

    // Immediately mark completed WITHOUT requiring reflection and WITHOUT awarding XP
    const priorityInfo = PRIORITY_META[task.priority] || PRIORITY_META[2];
    const completedTask = {
      ...task,
      status: "done",
      xp: {
        base: priorityInfo.xp,
        earned: 0,
        awarded: false,
      },
    };

    setTasks(tasks.map((t) => (t.id === task.id ? completedTask : t)));
    showToast("Task completed! Add reflection to claim XP.");

    // Open reflection modal for prompt, but user can close it anytime!
    setReflectingTask(completedTask);
    setLearned(task.reflection?.learned || "");
    setAccomplished(task.reflection?.accomplished || "");
    setProblems(task.reflection?.problemsFaced || "");
    setReflectionError("");
  };

  const handleOpenReflection = (task) => {
    setReflectingTask(task);
    setLearned(task.reflection?.learned || "");
    setAccomplished(task.reflection?.accomplished || "");
    setProblems(task.reflection?.problemsFaced || "");
    setReflectionError("");
  };

  const handleCompleteReflection = (e) => {
    e.preventDefault();
    const learnedTrimmed = learned.trim();
    const accomplishedTrimmed = accomplished.trim();

    const isAlreadyAwarded = Boolean(reflectingTask.xp?.awarded);

    if (!isAlreadyAwarded) {
      if (learnedTrimmed.length < 20 || accomplishedTrimmed.length < 20) {
        setReflectionError(
          "Add what you learned and what you accomplished (at least 20 characters each) to earn XP."
        );
        return;
      }
    }

    const priorityInfo = PRIORITY_META[reflectingTask.priority] || PRIORITY_META[2];
    const earnedXp = priorityInfo.xp + 20; // +20 on-time bonus

    // Critical anti-duplication rule: if XP was already awarded, don't award again
    if (isAlreadyAwarded) {
      setTasks(
        tasks.map((t) =>
          t.id === reflectingTask.id
            ? {
                ...t,
                reflection: {
                  ...t.reflection,
                  learned: learnedTrimmed,
                  accomplished: accomplishedTrimmed,
                  problemsFaced: problems.trim(),
                },
              }
            : t
        )
      );
      showToast("✓ Reflection updated (XP was already awarded)");
      setReflectingTask(null);
      return;
    }

    // Award XP
    setTasks(
      tasks.map((t) =>
        t.id === reflectingTask.id
          ? {
              ...t,
              status: "done",
              reflection: {
                learned: learnedTrimmed,
                accomplished: accomplishedTrimmed,
                problemsFaced: problems.trim(),
              },
              xp: {
                base: priorityInfo.xp,
                earned: earnedXp,
                awarded: true,
              },
            }
          : t
      )
    );

    // Update stats
    let nextXp = stats.xp + earnedXp;
    let nextLevel = stats.level;
    let nextNeeded = stats.xpNeeded;

    if (nextXp >= nextNeeded) {
      nextLevel += 1;
      nextXp = nextXp - nextNeeded;
      nextNeeded = 80 + nextLevel * 40;
      showToast(`🎉 LEVEL UP! You reached Level ${nextLevel}! +${earnedXp} XP`);
    } else {
      showToast(`✦ Reflection Verified! +${earnedXp} XP (${priorityInfo.xp} + 20 on-time)`);
    }

    setStats({
      ...stats,
      xp: nextXp,
      level: nextLevel,
      xpNeeded: nextNeeded,
      streak: stats.streak + 1,
      clears: stats.clears + 1,
    });

    setReflectingTask(null);
  };

  const handleSimulateRollover = () => {
    const undoneCount = tasks.filter((t) => t.status === "undone").length;
    if (undoneCount === 0) {
      showToast("All tasks are already completed! Add an undone task to simulate midnight rollover.");
      return;
    }

    setTasks(
      tasks.map((t) => (t.status === "undone" ? { ...t, priority: 1, carried: true } : t))
    );
    showToast(`🌙 Midnight struck! ${undoneCount} uncompleted task(s) auto-promoted to P1 Urgent!`);
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setTasks(INITIAL_DEMO_TASKS);
    setStats({ level: 1, xp: 45, xpNeeded: 100, streak: 3, clears: 2 });
    showToast("Demo reset to default state");
  };

  const xpPercentage = Math.min(100, Math.round((stats.xp / stats.xpNeeded) * 100));

  return (
    <div className="section" style={{ paddingTop: 40 }}>
      <div className="public-container">
        {/* Demo Mode Top Banner */}
        <div className="demo-banner">
          <div className="demo-banner-text">
            <span className="demo-chip">Demo Mode</span>
            <span>
              <b>Demo Mode &mdash; progress won&apos;t be saved.</b> Test task creation, decoupled completion, reflection verification, and leaderboard climb.
            </span>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              type="button"
              className="ghost"
              onClick={handleResetDemo}
              style={{ fontSize: 13, padding: "6px 12px" }}
            >
              Reset Demo
            </button>
            <CTAButton to="/register" variant="primary" style={{ padding: "8px 18px", fontSize: 13 }}>
              Create Account to Save Progress
            </CTAButton>
          </div>
        </div>

        {/* HUD Statistics */}
        <div className="demo-hud">
          <div className="stat">
            <span className="muted tiny">Your Level</span>
            <b>Level {stats.level}</b>
            <div className="xpbar">
              <span style={{ width: `${xpPercentage}%` }} />
            </div>
            <div className="muted tiny" style={{ marginTop: 4 }}>
              {stats.xp} / {stats.xpNeeded} XP ({xpPercentage}%)
            </div>
          </div>

          <div className="stat">
            <span className="muted tiny">Daily Streak</span>
            <b style={{ color: "#f87171" }}>🔥 {stats.streak}d</b>
            <span className="muted tiny">compounding consistency</span>
          </div>

          <div className="stat">
            <span className="muted tiny">Verified Clears</span>
            <b style={{ color: "var(--mint)" }}>{stats.clears}</b>
            <span className="muted tiny">reflections logged</span>
          </div>

          <div className="stat">
            <span className="muted tiny">Arena Standing</span>
            <b style={{ color: "var(--gold)" }}>
              #{leaderboard.find((i) => i.isUser)?.rank || 7}
            </b>
            <span className="muted tiny">monthly scoreboard</span>
          </div>
        </div>

        {/* Main Grid: Quest Management & Leaderboard */}
        <div className="demo-arena-layout">
          {/* Left Column: Tasks & Planner */}
          <div>
            {/* Create Task Card */}
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ fontFamily: "Syne, sans-serif", fontSize: 20, margin: 0 }}>
                  Log a Quest
                </h3>
                <span style={{ fontSize: 12, color: "var(--mint)", fontWeight: 600 }}>
                  Reflect upon completion to unlock XP
                </span>
              </div>

              <form onSubmit={handleCreateTask} style={{ display: "grid", gap: 12 }}>
                <label>
                  Quest Title
                  <input
                    type="text"
                    placeholder="e.g. Implement Trie Data Structure in TypeScript"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    required
                  />
                </label>

                <div className="row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label>
                    Priority · {PRIORITY_META[newTaskPriority]?.xp}+ XP
                    <select
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(Number(e.target.value))}
                    >
                      <option value={1}>P1 first (55 XP)</option>
                      <option value={2}>P2 high (40 XP)</option>
                      <option value={3}>P3 mid (28 XP)</option>
                      <option value={4}>P4 low (18 XP)</option>
                      <option value={5}>P5 later (12 XP)</option>
                    </select>
                  </label>

                  <label>
                    Target Time
                    <input
                      type="time"
                      value={newTaskTime}
                      onChange={(e) => setNewTaskTime(e.target.value)}
                    />
                  </label>
                </div>

                <div style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                  <button type="submit" className="primary" style={{ padding: "9px 20px" }}>
                    Add Quest to Today
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={handleSimulateRollover}
                    title="Simulates what happens at midnight when tasks are left undone"
                    style={{ fontSize: 12 }}
                  >
                    🌙 Test Midnight Rollover
                  </button>
                </div>
              </form>
            </div>

            {/* Tasks Queue */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ fontFamily: "Syne, sans-serif", fontSize: 20, margin: 0 }}>
                  Today&apos;s Quests ({tasks.length})
                </h3>
                <span className="muted tiny">
                  Click checkbox to complete &amp; reflect
                </span>
              </div>

              {tasks.length === 0 ? (
                <div className="muted" style={{ padding: "20px 0", textAlign: "center" }}>
                  No quests logged. Use the form above to add your first task!
                </div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {tasks.map((task) => {
                    const prio = PRIORITY_META[task.priority] || PRIORITY_META[2];
                    const hasXp = Boolean(task.xp?.awarded);
                    const earnedXp = task.xp?.earned || 0;

                    return (
                      <div
                        key={task.id}
                        className={`mockup-task-item ${isDone ? "completed" : ""}`}
                        style={{ padding: "12px 14px" }}
                      >
                        <button
                          type="button"
                          className={`mockup-check-icon ${isDone ? "done" : "undone"}`}
                          onClick={() => handleToggleTask(task)}
                          title={isDone ? "Click to reopen" : "Click to complete task (0 XP until reflected)"}
                          style={{ cursor: "pointer" }}
                        >
                          {isDone ? "✓" : ""}
                        </button>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            className="task-text"
                            style={{
                              fontSize: 15,
                              fontWeight: 600,
                              color: isDone ? "var(--muted)" : "var(--white)",
                            }}
                          >
                            {task.title}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                            {task.time} &bull; {prio.xp} Base XP{" "}
                            {hasXp
                              ? `· +${earnedXp} XP (Reflected ✓)`
                              : isDone
                              ? "· 0 XP (Reflection pending)"
                              : "· Complete & Reflect to earn"}
                            {task.carried && <span style={{ color: "var(--rose)", marginLeft: 6 }}>[Rolled Over]</span>}
                          </div>

                          {/* If done, show brief reflection snippet */}
                          {task.reflection?.learned && (
                            <div
                              style={{
                                marginTop: 6,
                                padding: "6px 10px",
                                background: "rgba(94, 234, 212, 0.05)",
                                borderLeft: "2px solid var(--mint)",
                                borderRadius: 4,
                                fontSize: 12,
                                color: "#cbd5e1"
                              }}
                            >
                              <b>Learned:</b> {task.reflection.learned}
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                          <span className={`prio ${prio.class}`}>{prio.label}</span>
                          {!isDone && (
                            <button
                              type="button"
                              onClick={() => handleToggleTask(task)}
                              className="chip"
                              style={{ fontSize: 11, padding: "3px 10px", color: "var(--mint)", borderColor: "rgba(94, 234, 212, 0.3)" }}
                            >
                              Complete Task
                            </button>
                          )}
                          {isDone && !hasXp && (
                            <button
                              type="button"
                              onClick={() => handleOpenReflection(task)}
                              className="chip"
                              style={{ fontSize: 11, padding: "3px 10px", color: "var(--gold)", borderColor: "rgba(245, 193, 92, 0.4)", fontWeight: 600 }}
                            >
                              ✦ Add Reflection for XP
                            </button>
                          )}
                          {isDone && hasXp && (
                            <button
                              type="button"
                              onClick={() => handleOpenReflection(task)}
                              className="chip"
                              style={{ fontSize: 11, padding: "3px 10px", color: "var(--mint)", borderColor: "rgba(94, 234, 212, 0.3)" }}
                            >
                              View / Edit Reflection
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Simulated Leaderboard & Persistence Pitch */}
          <div>
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--mint)", fontWeight: 700 }}>
                    Live Demo Standings
                  </span>
                  <h3 style={{ fontFamily: "Syne, sans-serif", fontSize: 20, margin: "2px 0 0" }}>
                    Monthly Leaderboard
                  </h3>
                </div>
                <span className="pill" style={{ background: "rgba(94, 234, 212, 0.15)", color: "var(--mint)" }}>
                  Live Reacting
                </span>
              </div>

              <div className="leaderboard-list">
                {leaderboard.map((item) => {
                  const isPlayer = item.isUser;
                  return (
                    <div
                      key={item.rank + item.name}
                      className={`leaderboard-row rank-${item.rank} ${isPlayer ? "board-row you" : ""}`}
                      style={
                        isPlayer
                          ? { border: "2px solid var(--mint)", background: "rgba(94, 234, 212, 0.12)" }
                          : {}
                      }
                    >
                      <div className="leaderboard-user">
                        <span className="leaderboard-rank">
                          {item.rank === 1 ? "🥇" : item.rank === 2 ? "🥈" : item.rank === 3 ? "🥉" : `#${item.rank}`}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14, color: isPlayer ? "var(--mint)" : "var(--white)" }}>
                            {item.name} {isPlayer && "(You)"}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>
                            Lvl {item.level} &bull; 🔥 {item.streak}d streak
                          </div>
                        </div>
                      </div>
                      <div className="leaderboard-xp">
                        {item.xp.toLocaleString()} XP
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Save Progress Card */}
            <div
              className="card"
              style={{
                background: "linear-gradient(180deg, rgba(139, 124, 255, 0.14), rgba(7, 9, 20, 0.8))",
                border: "1px solid rgba(139, 124, 255, 0.3)"
              }}
            >
              <h4 style={{ fontFamily: "Syne, sans-serif", fontSize: 18, margin: "0 0 8px" }}>
                Keep Your Hard-Earned XP
              </h4>
              <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5, margin: "0 0 16px" }}>
                You have earned <b>{stats.xp} XP</b> and built a <b>{stats.streak}-day streak</b> in this session.
                Create an account to lock in your seasonal rank, connect with friends, and activate SMS/email alerts.
              </p>
              <CTAButton to="/register" variant="primary" style={{ width: "100%", textAlign: "center" }}>
                Save My Progress &amp; Register Free
              </CTAButton>
            </div>
          </div>
        </div>

        {/* Reflection Modal */}
        {reflectingTask && (
          <div className="modal-overlay" onClick={() => setReflectingTask(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <span style={{ fontSize: 11, color: "var(--mint)", fontWeight: 700, textTransform: "uppercase" }}>
                    Mandatory Reflection Gate
                  </span>
                  <h3 className="modal-title">
                    Completing &ldquo;{reflectingTask.title}&rdquo;
                  </h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setReflectingTask(null)}
                >
                  ✕
                </button>
              </div>

              {Boolean(reflectingTask.xp?.awarded) ? (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "rgba(94, 234, 212, 0.08)",
                    border: "1px solid rgba(94, 234, 212, 0.25)",
                    borderRadius: 12,
                    marginBottom: 16,
                    fontSize: 13,
                    color: "var(--mint)",
                  }}
                >
                  ✦ <b>XP Verified:</b> +{reflectingTask.xp?.earned} XP already credited.
                  You can edit your reflection without affecting your XP.
                </div>
              ) : (
                <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 16px", lineHeight: 1.5 }}>
                  In Stride, XP is locked until you reflect. Documenting what you learned and accomplished prevents hollow checklist habits.
                </p>
              )}

              {reflectionError && (
                <div className="banner" style={{ background: "rgba(251, 113, 133, 0.15)", color: "#fda4af", borderColor: "rgba(251, 113, 133, 0.3)", marginBottom: 14 }}>
                  {reflectionError}
                </div>
              )}

              <form onSubmit={handleCompleteReflection} style={{ display: "grid", gap: 14 }}>
                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>What did you learn? <span className="reflection-tag-required">Required for XP</span></span>
                    <span style={{ fontSize: 11, color: learned.trim().length >= 20 ? "var(--mint)" : "var(--muted)", fontWeight: 600 }}>
                      {learned.trim().length >= 20 ? `✓ ${learned.trim().length} chars` : `${learned.trim().length}/20 chars`}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="e.g. Mastered BST recursion and understood average O(log n) lookup vs O(n) worst case skew..."
                    value={learned}
                    onChange={(e) => setLearned(e.target.value)}
                    required={!reflectingTask.xp?.awarded}
                  />
                </label>

                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>What did you accomplish? <span className="reflection-tag-required">Required for XP</span></span>
                    <span style={{ fontSize: 11, color: accomplished.trim().length >= 20 ? "var(--mint)" : "var(--muted)", fontWeight: 600 }}>
                      {accomplished.trim().length >= 20 ? `✓ ${accomplished.trim().length} chars` : `${accomplished.trim().length}/20 chars`}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="e.g. Completed all unit tests and submitted pull request #42 successfully..."
                    value={accomplished}
                    onChange={(e) => setAccomplished(e.target.value)}
                    required={!reflectingTask.xp?.awarded}
                  />
                </label>

                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>Problems faced? <span className="reflection-tag-optional">Optional</span></span>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>Does not affect XP</span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="e.g. Edge case when balancing left-heavy root node..."
                    value={problems}
                    onChange={(e) => setProblems(e.target.value)}
                  />
                </label>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                  <span style={{ fontSize: 13, color: "var(--mint)", fontWeight: 700 }}>
                    {Boolean(reflectingTask.xp?.awarded)
                      ? `XP Claimed (+${reflectingTask.xp?.earned} XP)`
                      : `Reward: +${(PRIORITY_META[reflectingTask.priority]?.xp || 40) + 20} XP`}
                  </span>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setReflectingTask(null)}
                    >
                      {Boolean(reflectingTask.xp?.awarded) ? "Close" : "Do Later"}
                    </button>
                    <button type="submit" className="primary">
                      {Boolean(reflectingTask.xp?.awarded) ? "Save Updates" : "Submit Reflection & Claim XP"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="toast">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
