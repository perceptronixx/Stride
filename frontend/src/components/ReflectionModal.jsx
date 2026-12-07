import { useState } from "react";
import { api } from "../api.js";

const MIN_LENGTH = 20;

export default function ReflectionModal({ task, onClose, onReward, onTaskUpdated }) {
  const isAlreadyAwarded = Boolean(task?.xp?.awarded || (task?.xpAwarded && task?.xpAwarded > 0));

  const [learned, setLearned] = useState(task?.reflection?.learned || "");
  const [accomplished, setAccomplished] = useState(task?.reflection?.accomplished || "");
  const [problemsFaced, setProblemsFaced] = useState(task?.reflection?.problemsFaced || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  if (!task) return null;

  const learnedCount = learned.trim().length;
  const accomplishedCount = accomplished.trim().length;
  const isLearnedValid = learnedCount >= MIN_LENGTH;
  const isAccomplishedValid = accomplishedCount >= MIN_LENGTH;
  const isEligibleForXp = isLearnedValid && isAccomplishedValid && !isAlreadyAwarded;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!isAlreadyAwarded) {
      if (!isLearnedValid || !isAccomplishedValid) {
        setError(
          `Add what you learned and what you accomplished (at least ${MIN_LENGTH} characters each) to earn XP.`
        );
        return;
      }
    }

    setLoading(true);
    try {
      const data = await api(`/api/tasks/${task._id}/reflection`, {
        method: "PATCH",
        body: {
          learned: learned.trim(),
          accomplished: accomplished.trim(),
          problemsFaced: problemsFaced.trim(),
        },
      });

      if (data.task) {
        onTaskUpdated?.(data.task);
      }

      if (data.xp?.awarded) {
        const extraXp =
          (data.recovery?.xp || 0) + (data.obstacle?.defeated ? 35 : 0);
        const totalAwarded = data.xp.earned + extraXp;
        setSuccessMsg(`✓ Reflection verified! +${totalAwarded} XP awarded!`);
        onReward?.({
          user: data.user,
          xp: totalAwarded,
          newBadges: data.newBadges,
        });
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        if (isAlreadyAwarded) {
          setSuccessMsg("✓ Reflection updated (XP was already awarded)");
          setTimeout(() => {
            onClose();
          }, 1000);
        } else {
          setError(data.xp?.reason || "Reflection saved, but XP was not awarded.");
        }
      }
    } catch (err) {
      setError(err.message || "Failed to save reflection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580 }}>
        <div className="modal-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="pill" style={{ background: "rgba(94, 234, 212, 0.15)", color: "var(--mint)" }}>
                Task Completed ✓
              </span>
              <span className={`prio p${task.priority || 2}`}>P{task.priority || 2}</span>
            </div>
            <h3 className="modal-title" style={{ marginTop: 6 }}>
              {task.title}
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        {isAlreadyAwarded ? (
          <div
            style={{
              padding: "10px 14px",
              background: "rgba(94, 234, 212, 0.08)",
              border: "1px solid rgba(94, 234, 212, 0.25)",
              borderRadius: 12,
              marginBottom: 16,
              fontSize: 13,
              color: "var(--mint)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>✦</span>
            <span>
              <b>XP Verified:</b> +{task.xp?.earned || task.xpAwarded} XP already credited to your account.
              You may refine your notes without affecting your XP.
            </span>
          </div>
        ) : (
          <div
            style={{
              padding: "10px 14px",
              background: "rgba(139, 124, 255, 0.1)",
              border: "1px solid rgba(139, 124, 255, 0.25)",
              borderRadius: 12,
              marginBottom: 16,
              fontSize: 13,
              color: "#c4b5fd",
            }}
          >
            <b>XP Eligibility Gate:</b> Simply checking off a task does not award XP. Provide at least{" "}
            <b>{MIN_LENGTH} characters</b> in both required fields to claim your quest XP!
          </div>
        )}

        {error && <div className="banner" style={{ marginBottom: 14 }}>{error}</div>}
        {successMsg && (
          <div
            className="banner"
            style={{
              background: "rgba(94, 234, 212, 0.15)",
              color: "var(--mint)",
              borderColor: "rgba(94, 234, 212, 0.4)",
              marginBottom: 14,
            }}
          >
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>
                What did you learn? <span className="reflection-tag-required">Required for XP</span>
              </span>
              <span
                style={{
                  fontSize: 11,
                  color: isLearnedValid ? "var(--mint)" : learnedCount > 0 ? "var(--gold)" : "var(--muted)",
                  fontWeight: 600,
                }}
              >
                {learnedCount >= MIN_LENGTH
                  ? `✓ ${learnedCount} chars`
                  : `${learnedCount}/${MIN_LENGTH} chars (${MIN_LENGTH - learnedCount} more)`}
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="e.g. Mastered binary search partition logic and understood how sorted preconditions reduce time complexity to O(log n)..."
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              required={!isAlreadyAwarded}
            />
          </label>

          <label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>
                What did you accomplish? <span className="reflection-tag-required">Required for XP</span>
              </span>
              <span
                style={{
                  fontSize: 11,
                  color: isAccomplishedValid ? "var(--mint)" : accomplishedCount > 0 ? "var(--gold)" : "var(--muted)",
                  fontWeight: 600,
                }}
              >
                {accomplishedCount >= MIN_LENGTH
                  ? `✓ ${accomplishedCount} chars`
                  : `${accomplishedCount}/${MIN_LENGTH} chars (${MIN_LENGTH - accomplishedCount} more)`}
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="e.g. Implemented recursive and iterative binary search algorithms in Python and passed 15 test cases..."
              value={accomplished}
              onChange={(e) => setAccomplished(e.target.value)}
              required={!isAlreadyAwarded}
            />
          </label>

          <label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>
                Problems faced? <span className="reflection-tag-optional">Optional</span>
              </span>
              <span style={{ fontSize: 11, color: "var(--muted)" }}>Does not affect XP</span>
            </div>
            <textarea
              rows={2}
              placeholder="e.g. Encountered an off-by-one bug with right pointer boundary condition..."
              value={problemsFaced}
              onChange={(e) => setProblemsFaced(e.target.value)}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            {!isAlreadyAwarded && (
              <span style={{ fontSize: 13, color: isEligibleForXp ? "var(--mint)" : "var(--muted)" }}>
                {isEligibleForXp ? "✦ Ready to unlock XP" : "Complete required fields for XP"}
              </span>
            )}
            {isAlreadyAwarded && (
              <span style={{ fontSize: 13, color: "var(--mint)" }}>
                ✦ XP already claimed (+{task.xp?.earned || task.xpAwarded} XP)
              </span>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="ghost" onClick={onClose} disabled={loading}>
                {isAlreadyAwarded ? "Close" : "Do Later"}
              </button>
              <button
                type="submit"
                className="primary"
                disabled={loading}
                style={{ padding: "9px 20px" }}
              >
                {loading
                  ? "Saving…"
                  : isAlreadyAwarded
                  ? "Save Updates"
                  : "Submit Reflection & Claim XP"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
