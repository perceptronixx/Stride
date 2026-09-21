import FeatureCard from "../../components/public/FeatureCard.jsx";
import ReflectionPreview from "../../components/public/ReflectionPreview.jsx";
import CTAButton from "../../components/public/CTAButton.jsx";

export default function Features() {
  return (
    <div className="section" style={{ paddingTop: 56 }}>
      <div className="public-container">
        <div className="section-header">
          <span className="section-tag">Capabilities</span>
          <h1 className="section-title">Built for Serious Work &amp; Real Growth</h1>
          <p className="section-desc">
            Explore every dimension of Stride: from disciplined day planning and zero-loss carryover
            to deep reflection mechanics, gamified leagues, and long-term analytics.
          </p>
        </div>

        {/* 1. Planning */}
        <section className="features-category">
          <div className="category-header">
            <span className="category-icon">📅</span>
            <h2 className="category-title">Planning &amp; Organization</h2>
          </div>
          <div className="features-grid-3">
            <FeatureCard
              icon="📌"
              title="Prioritized Task Management"
              description="Assign clear, weighted priorities from P1 (Urgent/Must Do) down to P5 (Later backlog). Always know exactly what deserves your immediate focus."
              bullets={[
                "5-tier priority matrix (P1 to P5)",
                "Dynamic XP calculation per priority",
                "Clean, uncluttered daily quest queue"
              ]}
            />
            <FeatureCard
              icon="🔄"
              title="Automatic Midnight Carry-Over"
              description="Unfinished tasks never disappear into an archive void. If left undone at midnight, they roll over to the next day as urgent Priority 1."
              bullets={[
                "Zero work lost between days",
                "Auto-escalated to Priority 1",
                "Promotes total daily honesty"
              ]}
              featured={true}
            />
            <FeatureCard
              icon="📆"
              title="Calendar &amp; Time Scheduling"
              description="Visualize your monthly and weekly roadmap with scheduled due times, daily capacity indicators, and scheduled quest milestones."
              bullets={[
                "Date-specific planning & archiving",
                "Precise time-of-day due limits",
                "Synchronized with in-app reminders"
              ]}
            />
          </div>
        </section>

        {/* 2. Execution */}
        <section className="features-category">
          <div className="category-header">
            <span className="category-icon">⚡</span>
            <h2 className="category-title">Execution &amp; Focus</h2>
          </div>
          <div className="features-grid-3">
            <FeatureCard
              icon="⏱"
              title="On-Time Completion Bonuses"
              description="Get rewarded for prompt execution. Tasks finished on their original scheduled day without carry-overs earn an instant +20 XP speed bonus."
              bullets={[
                "+20 XP on-time clear bonus",
                "Calculates penalty-free execution",
                "Incentivizes overcoming procrastination"
              ]}
            />
            <FeatureCard
              icon="🔥"
              title="Daily Streak Engine"
              description="Maintain unbroken chains of daily productivity. Streaks compound your momentum and unlock prestigious milestone badges."
              bullets={[
                "Continuous daily streak counter",
                "All-time longest streak tracking",
                "Midnight cutoff defense"
              ]}
            />
            <FeatureCard
              icon="🔔"
              title="Multi-Channel Smart Nudges"
              description="Stay alerted before deadlines hit with customizable reminder channels that reach you where you work."
              bullets={[
                "In-app notifications feed",
                "Email reminders via SMTP",
                "Optional SMS text alerts via Twilio"
              ]}
            />
          </div>
        </section>

        {/* 3. Reflection (Special Emphasis!) */}
        <section className="features-category">
          <div className="category-header">
            <span className="category-icon">🧠</span>
            <h2 className="category-title">The Reflection System (Core Differentiator)</h2>
          </div>
          <div
            style={{
              background: "linear-gradient(180deg, rgba(18, 24, 46, 0.95), rgba(7, 9, 20, 0.9))",
              border: "1px solid rgba(94, 234, 212, 0.3)",
              borderRadius: "var(--radius)",
              padding: 32,
              marginBottom: 24
            }}
          >
            <div style={{ maxWidth: 760 }}>
              <span className="pill" style={{ background: "rgba(94, 234, 212, 0.15)", color: "var(--mint)", marginBottom: 12, display: "inline-block" }}>
                Mindful Productivity
              </span>
              <h3 style={{ fontFamily: "Syne, sans-serif", fontSize: 26, margin: "0 0 12px", color: "var(--white)" }}>
                &ldquo;Don&apos;t just check a box. Understand what you gained from the work.&rdquo;
              </h3>
              <p style={{ color: "var(--muted)", fontSize: 16, lineHeight: 1.6, margin: "0 0 20px" }}>
                Traditional productivity tools encourage shallow throughput: you check off 20 quick tasks and forget everything by Friday.
                In Stride, marking a task done triggers the <b>Mandatory Reflection Gate</b>. You must articulate what you learned and what
                you actually accomplished before your XP is unlocked.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "center" }}>
              <div>
                <ul className="feature-bullets" style={{ gap: 14 }}>
                  <li>
                    <span className="bullet-check">&#10003;</span>
                    <div>
                      <b>&ldquo;What did you learn?&rdquo; (Required):</b> Forces cognitive synthesis and cements newly acquired knowledge.
                    </div>
                  </li>
                  <li>
                    <span className="bullet-check">&#10003;</span>
                    <div>
                      <b>&ldquo;What did you accomplish?&rdquo; (Required):</b> Documents concrete deliverable outputs and milestone evidence.
                    </div>
                  </li>
                  <li>
                    <span className="bullet-check">&#10003;</span>
                    <div>
                      <b>&ldquo;Problems faced?&rdquo; (Optional):</b> Identifies recurring blockers, technical debt, and friction areas.
                    </div>
                  </li>
                  <li>
                    <span className="bullet-check">&#10003;</span>
                    <div>
                      <b>Searchable Learning History:</b> Turn months of work into an organized personal knowledge base.
                    </div>
                  </li>
                </ul>
              </div>

              <div>
                <ReflectionPreview />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Gamification */}
        <section className="features-category">
          <div className="category-header">
            <span className="category-icon">🏆</span>
            <h2 className="category-title">Gamification &amp; Motivation</h2>
          </div>
          <div className="features-grid-3">
            <FeatureCard
              icon="✦"
              title="Experience (XP) &amp; Levels"
              description="Every reflected task fuels your level progression bar. Level up from Novice to Grandmaster as your total lifetime work expands."
              bullets={[
                "P1 = 55 XP &bull; P2 = 40 XP &bull; P3 = 28 XP",
                "Progressive level requirement curve",
                "Form rank evolution as you level up"
              ]}
            />
            <FeatureCard
              icon="🎖"
              title="Achievements &amp; Badges"
              description="Unlock milestone trophies for exceptional execution: Week Forge (7-day streak), Centurion (100 clears), P1 Slayer, and Tenth Form."
              bullets={[
                "10+ unlockable achievement badges",
                "Special conditions for speed & streak milestones",
                "Showcase badges on your profile"
              ]}
            />
            <FeatureCard
              icon="🏁"
              title="Seasonal Arena Competitions"
              description="Compete on fresh monthly boards. Climb against your friends or the global community in monthly seasons that reset on the 1st."
              bullets={[
                "Monthly season scoreboards",
                "Friendly rival comparisons",
                "Season XP badges and rankings"
              ]}
            />
          </div>
        </section>

        {/* 5. Analytics */}
        <section className="features-category">
          <div className="category-header">
            <span className="category-icon">📊</span>
            <h2 className="category-title">Long-Term Insights &amp; Analytics</h2>
          </div>
          <div className="features-grid-2">
            <FeatureCard
              icon="📈"
              title="Completion &amp; On-Time Rates"
              description="Review your execution efficiency with clear charts showing on-time task resolution percentages versus rollover frequencies."
              bullets={[
                "On-time clear percentage vs carry-over frequency",
                "Lifetime tasks completed counter",
                "Priority distribution breakdown (P1 through P5)"
              ]}
            />
            <FeatureCard
              icon="🟩"
              title="Activity Heatmaps &amp; Trends"
              description="Visualize your consistency over 90-day intervals with GitHub-style activity heatmaps showing high-density study and work sprints."
              bullets={[
                "Multi-intensity productivity heatmaps",
                "Weekly velocity and daily XP accumulation",
                "Historical record of past learning reflections"
              ]}
            />
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="final-cta-card">
          <h2>Ready to experience these features?</h2>
          <p>Test the full task creation and reflection loop right now in our live sandbox.</p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <CTAButton to="/demo" variant="primary">
              Try In Demo Mode
            </CTAButton>
            <CTAButton to="/register" variant="secondary">
              Get Started Free
            </CTAButton>
          </div>
        </div>
      </div>
    </div>
  );
}
