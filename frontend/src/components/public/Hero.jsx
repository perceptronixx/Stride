import CTAButton from "./CTAButton.jsx";
import AppPreview from "./AppPreview.jsx";

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="public-container">
        <div className="hero-grid">
          <div>
            <div className="hero-pill">
              <span>✦ Gamified Productivity &amp; Learning</span>
            </div>
            <h1 className="hero-title">
              Turn your plans into real progress.
            </h1>
            <p className="hero-subtitle">
              Plan your day, complete meaningful work, reflect on what you learned, and earn XP for your progress.
            </p>
            <div className="hero-cta-group">
              <CTAButton to="/demo" variant="primary">
                Try Stride
              </CTAButton>
              <CTAButton to="/how-it-works" variant="secondary">
                See How It Works
              </CTAButton>
            </div>
          </div>

          <div className="mockup-wrap">
            <AppPreview />
          </div>
        </div>
      </div>
    </section>
  );
}
