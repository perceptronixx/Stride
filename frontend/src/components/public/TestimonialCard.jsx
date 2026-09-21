export default function TestimonialCard({ quote, name, role, streak, tag = "Beta Tester" }) {
  return (
    <div className="testimonial-box">
      <div>
        <div style={{ color: "var(--mint)", fontSize: 20, marginBottom: 8, lineHeight: 1 }}>
          &ldquo;
        </div>
        <p className="testimonial-quote">
          {quote}
        </p>
      </div>

      <div className="testimonial-author">
        <div>
          <div className="author-name">{name}</div>
          <div className="author-role">{role}</div>
        </div>
        {streak && (
          <span className="author-streak">
            🔥 {streak}
          </span>
        )}
      </div>
    </div>
  );
}
