import Hero from "../../components/public/Hero.jsx";
import CTAButton from "../../components/public/CTAButton.jsx";

export default function Home() {
  const coreConcepts = [
    {
      icon: "🎯",
      title: "1. Plan",
      desc: "Organize your day and prioritize what matters."
    },
    {
      icon: "⚡",
      title: "2. Execute",
      desc: "Focus on completing meaningful work."
    },
    {
      icon: "🧠",
      title: "3. Reflect",
      desc: "Record what you learned and accomplished."
    },
    {
      icon: "📈",
      title: "4. Grow",
      desc: "Earn XP, build streaks, and improve over time."
    }
  ];

  return (
    <div>
      {/* 1. Hero Section */}
      <Hero />

      {/* 2. Short Product Explanation */}
      <section className="section" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="public-container">
          <div className="section-header">
            <span className="section-tag">Philosophy</span>
            <h2 className="section-title">More than a to-do list.</h2>
            <p className="section-desc">
              Checking off tasks without reflection leads to burnout. Stride unites continuous learning
              and accountability into one disciplined operating system for your mind.
            </p>

            <div className="workflow-strip">
              <span className="workflow-step-pill">Plan</span>
              <span className="workflow-arrow">&rarr;</span>
              <span className="workflow-step-pill">Execute</span>
              <span className="workflow-arrow">&rarr;</span>
              <span className="workflow-step-pill" style={{ borderColor: "var(--mint)", color: "var(--mint)" }}>
                Reflect
              </span>
              <span className="workflow-arrow">&rarr;</span>
              <span className="workflow-step-pill">Earn</span>
              <span className="workflow-arrow">&rarr;</span>
              <span className="workflow-step-pill">Improve</span>
            </div>
          </div>

          {/* 3. Four Core Concepts */}
          <div className="core-concepts-grid">
            {coreConcepts.map((c) => (
              <div key={c.title} className="concept-card">
                <span className="concept-icon">{c.icon}</span>
                <h3 className="concept-title">{c.title}</h3>
                <p className="concept-desc">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Final CTA */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="public-container">
          <div className="final-cta-card">
            <h2>Ready to make progress?</h2>
            <p>Start using Stride and experience a better way to stay consistent.</p>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <CTAButton to="/demo" variant="primary">
                Try Stride
              </CTAButton>
              <CTAButton to="/register" variant="secondary">
                Create Account
              </CTAButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
