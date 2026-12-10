// Home page header: logo, section links, sign-in button and the mobile menu.
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useHeaderScrolled, useMenu } from "../../hooks/useHomePage";
import { LogoMark } from "../common/LogoMark";
import { DrawnUnderline } from "../common/DrawnUnderline";

// Plain <a href="#..."> links: they jump within this page. <Link> is for other pages.
const NAV_LINKS = [
  { label: "Understand", href: "#understand", mod: "appear--scale", d: "0.16s" },
  { label: "How It Works", href: "#how-it-works", mod: "appear--soft", d: "0.28s" },
  { label: "Ask Codebase", href: "#ask", mod: "appear--scale", d: "0.40s" },
  { label: "Get Started", href: "#start", mod: "appear--soft", d: "0.52s" },
];

export function HomeHeader() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useMenu();
  const scrolled = useHeaderScrolled();

  return (
    <>
      <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
        <a href="#top" className="logo appear appear--scale" style={{ "--d": "0.08s" }} aria-label="GitReason">
          <LogoMark />
          GitReason
        </a>

        <nav className="nav-inline" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`nav-link appear ${link.mod}`}
              style={{ "--d": link.d }}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
              <DrawnUnderline className="nav-link-underline" seed={link.href.length * 13 + 5} strokeWidth="2.4" />
            </a>
          ))}
        </nav>

        {user ? (
          <Link
            to="/dashboard"
            className="header-account appear appear--scale"
            style={{ "--d": "0.34s" }}
          >
            {user.avatarUrl && <img src={user.avatarUrl} alt="" className="header-account-avatar" />}
            {user.username}
          </Link>
        ) : (
          <Link
            to="/sign"
            className="btn btn-gold header-cta appear appear--scale"
            style={{ "--d": "0.34s" }}
          >
            Sign In / Sign Up
          </Link>
        )}

        <button
          type="button"
          className="burger"
          aria-controls="site-nav"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="burger-bars">
            <span></span>
            <span></span>
            <span></span>
          </span>
        </button>
      </header>

      <nav id="site-nav" aria-label="Primary" className="nav-mobile-sheet">
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={`nav-link appear ${link.mod}`}
            style={{ "--d": link.d }}
            onClick={() => setMenuOpen(false)}
          >
            {link.label}
            <DrawnUnderline className="nav-link-underline" seed={link.href.length * 13 + 5} strokeWidth="2.4" />
          </a>
        ))}
      </nav>
    </>
  );
}
