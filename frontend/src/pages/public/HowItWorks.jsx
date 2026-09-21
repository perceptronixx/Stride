import StepSection from "../../components/public/StepSection.jsx";
import CTAButton from "../../components/public/CTAButton.jsx";

export default function HowItWorks() {
  return (
    <div className="section" style={{ paddingTop: 56 }}>
      <div className="public-container">
        <div className="section-header">
          <span className="section-tag">Methodology</span>
          <h1 className="section-title">How Stride Works</h1>
          <p className="section-desc">
            Turn everyday tasks into measurable progress. Explore the complete 5-step loop
            designed to eliminate hollow task-checking and build genuine mastery.
          </p>
        </div>

        {/* Step by step flow */}
        <StepSection />

        {/* Bottom CTA Banner */}
        <div className="final-cta-card" style={{ marginTop: 64 }}>
          <h2>Test the reflection engine yourself</h2>
          <p>
            Experience how the required reflection fields lock and unlock XP rewards in real time.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <CTAButton to="/demo" variant="primary">
              Launch Interactive Demo
            </CTAButton>
            <CTAButton to="/register" variant="secondary">
              Create Free Account
            </CTAButton>
          </div>
        </div>
      </div>
    </div>
  );
}
