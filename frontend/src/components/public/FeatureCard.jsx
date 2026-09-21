export default function FeatureCard({ icon, title, description, bullets = [], featured = false }) {
  return (
    <div className={`feature-box ${featured ? "featured" : ""}`}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        {icon && <span style={{ fontSize: 24 }}>{icon}</span>}
        <h4 style={{ margin: 0 }}>{title}</h4>
      </div>
      <p>{description}</p>
      {bullets.length > 0 && (
        <ul className="feature-bullets">
          {bullets.map((b, i) => (
            <li key={i}>
              <span className="bullet-check">&#10003;</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
