import ReflectionPreview from "./ReflectionPreview.jsx";
import CTAButton from "./CTAButton.jsx";

export default function StepSection() {
  const steps = [
    {
      number: "01",
      title: "Plan With Intention",
      summary: "Start each day or week by creating tasks, assigning clear priorities, and choosing target dates and times.",
      details: [
        "Create tasks with meaningful scope and goals",
        "Set priority levels from P1 (Critical) to P5 (Later backlog)",
        "Schedule precise due times and sync with in-app reminders",
        "Never fear losing work: unfinished tasks automatically carry over to tomorrow as P1"
      ],
      example: {
        title: "Study Binary Search",
        meta: "Priority: P1 High • Scheduled: 09:30 AM • Duration: 1 hour",
        tag: "Active Quest"
      }
    },
    {
      number: "02",
      title: "Execute Real Work",
      summary: "Work on what matters most. Use dedicated focus sessions, track completion, and maintain daily discipline.",
      details: [
        "Focus on your highest priority (P1/P2) tasks first",
        "Use quiet execution blocks without distractions",
        "Complete tasks on time to earn timely execution bonuses (+20 XP)",
        "Build an unbroken chain of productive days"
      ]
    },
    {
      number: "03",
      title: "Reflect Before Claiming Rewards",
      summary: "Simply checking off a box is easy. Stride requires active reflection so you remember what you gained.",
      customContent: <ReflectionPreview />,
      details: [
        "Simply clicking 'Complete' does NOT automatically award XP",
        "Prompt: 'What did you learn?' (Required)",
        "Prompt: 'What did you accomplish?' (Required)",
        "Prompt: 'Problems faced?' (Optional - identifies recurring bottlenecks)",
        "Turns your task list into an evolving personal knowledge log"
      ]
    },
    {
      number: "04",
      title: "Earn XP & Unlock Achievements",
      summary: "When required reflection fields are submitted, XP is immediately verified and credited to your seasonal tally.",
      details: [
        "Priority-weighted XP: P1 gives 55 XP, P2 gives 40 XP, down to P5 (12 XP)",
        "Timeliness bonus: +20 XP extra when cleared on time with 0 carryovers",
        "Streak multipliers that reward continuous daily consistency",
        "Unlock badges like 'First Clear', 'On Tempo', 'Week Forge', and 'Centurion'"
      ]
    },
    {
      number: "05",
      title: "Grow & Climb the Arena",
      summary: "Watch your consistency compound over weeks and months as your level, forms, and leaderboard position soar.",
      details: [
        "XP → Level Progression → Form Evolution",
        "Compete on monthly seasonal boards against peers and friends",
        "Review long-term productivity analytics, on-time clear rates, and learning history",
        "Experience steady, tangible personal growth"
      ]
    }
  ];

  return (
    <div className="steps-container">
      {steps.map((step) => (
        <div key={step.number} className="step-row">
          <div className="step-badge">
            <span>Step</span>
            <b>{step.number}</b>
          </div>

          <div className="step-content-card">
            <h3>{step.title}</h3>
            <p>{step.summary}</p>

            {step.example && (
              <div
                style={{
                  background: "rgba(7, 9, 20, 0.45)",
                  border: "1px solid var(--line)",
                  borderRadius: 12,
                  padding: "12px 16px",
                  marginBottom: 16,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{step.example.title}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{step.example.meta}</div>
                </div>
                <span className="prio p1">{step.example.tag}</span>
              </div>
            )}

            {step.customContent}

            <ul className="feature-bullets" style={{ marginTop: step.customContent ? 18 : 0 }}>
              {step.details.map((item, idx) => (
                <li key={idx}>
                  <span className="bullet-check">&#10003;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}

      <div style={{ textAlign: "center", marginTop: 24 }}>
        <p className="muted" style={{ marginBottom: 16 }}>
          Want to experience this workflow directly without creating an account first?
        </p>
        <CTAButton to="/demo" variant="primary">
          Try The Interactive Demo
        </CTAButton>
      </div>
    </div>
  );
}
