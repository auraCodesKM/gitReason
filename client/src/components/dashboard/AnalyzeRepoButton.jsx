// "Analyze repository" button that opens a small form (controlled input).
import { useEffect, useRef, useState } from "react";
import { useRepoCheck, REPO_ERRORS } from "../../hooks/useRepoCheck";
import { normalizeRepoInput, isValidRepoPath } from "../../utils/repo";
import "./analyze-repo-button.css";

export function AnalyzeRepoButton({ className = "", label = "+ Analyze repository" }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const { repoStatus, checkRepo, clearStaleError } = useRepoCheck();
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  function submit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!isValidRepoPath(trimmed)) return;
    checkRepo(trimmed);
  }

  return (
    <div className={`analyze-repo-trigger ${className}`} ref={ref}>
      <button type="button" className="btn btn-solid" onClick={() => setOpen((v) => !v)}>
        {label}
      </button>
      {open && (
        <div className="analyze-repo-popover">
          <form onSubmit={submit}>
            <span className="analyze-repo-prefix">github.com/</span>
            <input
              type="text"
              placeholder="owner/repository"
              value={value}
              onChange={(e) => { setValue(normalizeRepoInput(e.target.value)); clearStaleError(); }}
              disabled={repoStatus === "checking"}
              autoFocus
            />
            <button type="submit" className="btn btn-solid" disabled={repoStatus === "checking" || !isValidRepoPath(value.trim())}>
              {repoStatus === "checking" ? "Checking…" : "Analyze"}
            </button>
          </form>
          {REPO_ERRORS[repoStatus] && (
            <p className="analyze-repo-error">{REPO_ERRORS[repoStatus]}</p>
          )}
        </div>
      )}
    </div>
  );
}
