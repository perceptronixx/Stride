import LeaderboardPreview from "../../components/public/LeaderboardPreview.jsx";
import TestimonialCard from "../../components/public/TestimonialCard.jsx";
import CTAButton from "../../components/public/CTAButton.jsx";

export default function Community() {
  const testimonials = [
    {
      quote: "The reflection system makes me think about what I actually accomplished instead of just checking tasks off. My technical recall has doubled.",
      name: "David K.",
      role: "Software Engineer",
      streak: "32d",
    },
    {
      quote: "The XP and streak system gives me a reason to stay consistent. It feels like playing an RPG with my actual computer science degree.",
      name: "Elena R.",
      role: "CS Student",
      streak: "21d",
    },
    {
      quote: "I can look back and see what I've learned over time. Most to-do apps are graveyards of completed checkboxes; Stride is a live knowledge journal.",
      name: "Marcus T.",
      role: "Product Builder",
      streak: "45d",
    },
    {
      quote: "Uncompleted tasks rolling over to the next day as P1 means nothing falls through the cracks. It completely killed my habit of kicking work down the road.",
      name: "Priyah M.",
      role: "Data Analyst",
      streak: "18d",
    },
  ];

  return (
    <div className="section" style={{ paddingTop: 56 }}>
      <div className="public-container">
        <div className="section-header">
          <span className="section-tag">Arena &amp; Social Motivation</span>
          <h1 className="section-title">Progress is better when you&apos;re not doing it alone.</h1>
          <p className="section-desc">
            Stay accountable with friends, challenge peers on monthly leaderboards,
            and share meaningful reflections on your path to mastery.
          </p>
        </div>

        <div className="community-grid">
          {/* Leaderboard Preview */}
          <div>
            <LeaderboardPreview />
            <div
              style={{
                marginTop: 16,
                padding: "14px 18px",
                background: "rgba(139, 124, 255, 0.08)",
                border: "1px solid rgba(139, 124, 255, 0.2)",
                borderRadius: 14,
                fontSize: 13,
                color: "#c4b5fd"
              }}
            >
              💡 <b>Tip:</b> In the full app, you can search for friends by username or invite them with an arena code to see their weekly XP right next to yours.
            </div>
          </div>

          {/* How Social Stride Works */}
          <div>
            <div className="card" style={{ marginBottom: 20 }}>
              <span className="section-tag">Arena Mechanics</span>
              <h3 style={{ fontFamily: "Syne, sans-serif", fontSize: 22, margin: "8px 0 12px" }}>
                Healthy Competition &bull; Real Accountability
              </h3>
              <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, margin: "0 0 16px" }}>
                Unlike noisy social networks, Stride&apos;s arena is laser-focused on craft and consistency.
                There are no vanity feeds—only completed quests, verified reflections, and honest monthly climbs.
              </p>
              <ul className="feature-bullets">
                <li>
                  <span className="bullet-check">&#10003;</span>
                  <span><b>Monthly Reset:</b> Everyone starts even on the 1st of every month for a fresh climb.</span>
                </li>
                <li>
                  <span className="bullet-check">&#10003;</span>
                  <span><b>Friend Quests:</b> Direct rival comparisons and streak celebrations.</span>
                </li>
                <li>
                  <span className="bullet-check">&#10003;</span>
                  <span><b>Trophy Badges:</b> Showcase earned badges on your public arena profile card.</span>
                </li>
              </ul>
            </div>

            <div
              style={{
                background: "rgba(7, 9, 20, 0.5)",
                border: "1px solid var(--line)",
                borderRadius: 16,
                padding: "18px 20px"
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--gold)", marginBottom: 6 }}>
                Anti-Cheat Verification
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
                XP is only rewarded when reflection answers are recorded and verified. Empty task-spamming is blocked to keep leaderboards genuine and inspiring.
              </div>
            </div>
          </div>
        </div>

        {/* Testimonials Section */}
        <section style={{ marginTop: 64 }}>
          <div className="section-header" style={{ marginBottom: 32 }}>
            <span className="section-tag">Demonstration Beta Feedback</span>
            <h2 className="section-title">What Early Users Are Saying</h2>
            <p className="section-desc" style={{ fontSize: 14 }}>
              Demonstration feedback gathered from early beta test cohorts testing the reflection workflow.
            </p>
          </div>

          <div className="testimonials-grid">
            {testimonials.map((t, idx) => (
              <TestimonialCard
                key={idx}
                quote={t.quote}
                name={t.name}
                role={t.role}
                streak={t.streak}
              />
            ))}
          </div>
        </section>

        {/* Community CTA */}
        <div className="final-cta-card" style={{ marginTop: 64 }}>
          <h2>Build your streak. Share your progress. Keep moving forward.</h2>
          <p>
            Join the season arena today. Free to get started in under 30 seconds.
          </p>
          <CTAButton to="/register" variant="primary">
            Get Started
          </CTAButton>
        </div>
      </div>
    </div>
  );
}
