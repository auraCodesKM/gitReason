// Top bar of the Analyze page: logo, repository name and the view tabs.
import { Link } from "react-router-dom";
import { LogoMark } from "../common/LogoMark";

// Props: tabs = [{ key, label }] to show; view = the selected key; onChangeView = called with a key on click.
export function AnalyzeTopbar({ repo, tabs, view, onChangeView }) {
  return (
    <header className="analyze-topbar">
      <Link to="/" className="analyze-logo" aria-label="GitReason">
        <LogoMark />
        GitReason
      </Link>
      <span className="analyze-repo-name">{repo}</span>

      {tabs.length > 0 && (
        <nav className="analyze-tabs" aria-label="View">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={view === tab.key ? "is-active" : ""}
              onClick={() => onChangeView(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      )}

      <Link to="/dashboard" className="analyze-dashboard-link">Dashboard</Link>
    </header>
  );
}
