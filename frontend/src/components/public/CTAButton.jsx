import { Link } from "react-router-dom";

export default function CTAButton({ to, onClick, variant = "primary", children, className = "" }) {
  const btnClass = variant === "primary" ? "cta-primary" : "cta-secondary";
  const combinedClass = `${btnClass} ${className}`.trim();

  if (to) {
    return (
      <Link to={to} className={combinedClass}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={combinedClass}>
      {children}
    </button>
  );
}
