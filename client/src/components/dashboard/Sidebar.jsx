// Dashboard sidebar. Uses <Link> to change page and useLocation to highlight the current one.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Activity,
  FolderGit,
  Telescope,
  Settings as SettingsIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { LogoMark } from "../common/LogoMark";
import { DrawnUnderline } from "../common/DrawnUnderline";
import "./sidebar.css";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "codebases", label: "Codebases", icon: FolderGit },
];

export function Sidebar({ open, onClose, onToggle, hasContent }) {
  const [active, setActive] = useState("overview");
  const { pathname } = useLocation(); // the current URL path
  const onDashboard = pathname === "/dashboard";

  useEffect(() => {
    if (!onDashboard || !hasContent) return;
    const ids = SECTIONS.map((s) => s.id);
    const LINE = 140;

    function onScroll() {
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= LINE) current = id;
      }
      setActive(current);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onDashboard, hasContent]);

  function closeIfMobile() {
    if (window.matchMedia("(max-width: 900px)").matches) onClose();
  }

  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} />}
      <aside className={`dashboard-sidebar ${open ? "is-open" : ""}`}>
        <DrawnUnderline className="sidebar-drawn-line" seed={19} strokeWidth="2" />

        <div className="sidebar-logo-row">
          <Link to="/" className="sidebar-logo" aria-label="GitReason">
            <LogoMark />
            <span className="sidebar-logo-text">GitReason</span>
          </Link>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggle}
            aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
            title={open ? "Collapse sidebar" : "Expand sidebar"}
          >
            {open ? <PanelLeftClose size={16} strokeWidth={2} /> : <PanelLeftOpen size={16} strokeWidth={2} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const isActive = onDashboard && (hasContent ? active === s.id : s.id === "overview");
            return (
              <Link
                key={s.id}
                to={`/dashboard#${s.id}`}
                className={`sidebar-nav-item ${isActive ? "is-active" : ""}`}
                onClick={closeIfMobile}
                title={s.label}
              >
                <Icon size={16} strokeWidth={2} />
                <span className="sidebar-nav-label">{s.label}</span>
              </Link>
            );
          })}
          <span className="sidebar-nav-item sidebar-nav-item-disabled" title="Insights">
            <Telescope size={16} strokeWidth={2} />
            <span className="sidebar-nav-label">Insights</span>
            <span className="sidebar-nav-soon">Soon</span>
          </span>
        </nav>

        <div className="sidebar-footer">
          <Link to="/settings" className={`sidebar-nav-item ${pathname === "/settings" ? "is-active" : ""}`} title="Settings">
            <SettingsIcon size={16} strokeWidth={2} />
            <span className="sidebar-nav-label">Settings</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
