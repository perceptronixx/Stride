import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="public-footer">
      <div className="public-container">
        <div className="footer-grid">
          <div className="footer-brand">
            <h4>Stride</h4>
            <p>
              A gamified productivity and learning arena. Plan your day, complete real work,
              reflect on learnings, earn XP, and climb the seasonal boards.
            </p>
          </div>

          <div className="footer-col">
            <h5>Product</h5>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/features">Features</Link></li>
              <li><Link to="/demo">Interactive Demo</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h5>Community</h5>
            <ul>
              <li><Link to="/community">Leaderboard</Link></li>
              <li><Link to="/community">User Testimonials</Link></li>
              <li><Link to="/how-it-works">Reflection Philosophy</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h5>Account</h5>
            <ul>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><Link to="/demo">Try Without Register</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Stride. All rights reserved.</span>
          <span style={{ color: "var(--mint)" }}>Season 4 Arena Active &bull; Turn Plans Into Progress</span>
        </div>
      </div>
    </footer>
  );
}
