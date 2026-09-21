import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="public-nav-wrap">
      <div className="public-nav">
        <Link to="/" className="nav-brand-link" onClick={closeMenu}>
          <span className="nav-brand">Stride</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            Home
          </NavLink>
          <NavLink to="/how-it-works" className={({ isActive }) => (isActive ? "active" : "")}>
            How It Works
          </NavLink>
          <NavLink to="/features" className={({ isActive }) => (isActive ? "active" : "")}>
            Features
          </NavLink>
          <NavLink to="/community" className={({ isActive }) => (isActive ? "active" : "")}>
            Community
          </NavLink>
        </nav>

        <div className="nav-actions">
          <Link to="/login" className="nav-btn-signin">
            Sign In
          </Link>
          <Link to="/register" className="nav-btn-signup">
            Get Started
          </Link>
        </div>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle Navigation Menu"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-menu-drawer open">
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/how-it-works" onClick={closeMenu}>
            How It Works
          </NavLink>
          <NavLink to="/features" onClick={closeMenu}>
            Features
          </NavLink>
          <NavLink to="/community" onClick={closeMenu}>
            Community
          </NavLink>
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <Link to="/login" className="nav-btn-signin" onClick={closeMenu} style={{ flex: 1, textAlign: "center" }}>
              Sign In
            </Link>
            <Link to="/register" className="nav-btn-signup" onClick={closeMenu} style={{ flex: 1, textAlign: "center" }}>
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
