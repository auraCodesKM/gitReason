// The "github.com/owner/repository" form. Reusable: the home page shows it in
// the Hero and again in FinalCTA.
//
// React Forms + Controlled Component: the input's text lives in React state.
//   value={repo}     React decides what the box shows
//   onChange={...}   every key press updates the state, which re-renders the box
import { useEffect, useState } from "react";
import { useRepoCheck, REPO_ERRORS } from "../../hooks/useRepoCheck";
import { normalizeRepoInput } from "../../utils/repo";

function RepoArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Props: initialRepo = text to start with; onEmptyBlur = called when the user leaves the box empty.
export function RepoInputForm({ initialRepo = "", onEmptyBlur }) {
  const [repo, setRepo] = useState(initialRepo);
  const { repoStatus, checkRepo, clearStaleError } = useRepoCheck();
  const checking = repoStatus === "checking";

  // Coming back from GitHub sign-in with a repository: check it straight away.
  useEffect(() => {
    if (initialRepo) checkRepo(initialRepo);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleChange(event) {
    setRepo(normalizeRepoInput(event.target.value));
    clearStaleError();
  }

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser's default form submit, which reloads the page
    if (repo.trim()) checkRepo(repo);
  }

  return (
    <>
      <form className="repo-input" onSubmit={handleSubmit}>
        <span className="repo-input-prefix">github.com/</span>
        <input
          type="text"
          className="repo-input-field"
          placeholder="owner/repository"
          value={repo}
          onChange={handleChange}
          onBlur={() => { if (!repo.trim()) onEmptyBlur(); }}
          disabled={checking}
          autoFocus
        />
        <button type="submit" className="repo-input-submit" aria-label="Analyze repository" disabled={checking}>
          <RepoArrowIcon />
        </button>
      </form>
      {checking && <span className="repo-input-error repo-input-hint">Checking repository&hellip;</span>}
      {REPO_ERRORS[repoStatus] && <span className="repo-input-error">{REPO_ERRORS[repoStatus]}</span>}
    </>
  );
}
