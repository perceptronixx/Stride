import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

export default function PublicLayout({ children }) {
  return (
    <div className="public-layout">
      <Navbar />
      <main className="public-content">
        {children}
      </main>
      <Footer />
    </div>
  );
}
