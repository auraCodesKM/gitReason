// Custom hook: asks the server whether a repository exists, then opens the right page.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../utils/api";

export const REPO_ERRORS = {
  invalid: "Enter a valid GitHub repository, like owner/repository.",
  not_found: "Repository not found or still not accessible with this account.",
  rate_limited: "GitHub rate limit reached. Try again shortly.",
  error: "Couldn’t reach GitHub. Try again.",
};

export function useRepoCheck() {
  const [repoStatus, setRepoStatus] = useState(null); // null | "checking" | a key of REPO_ERRORS
  const navigate = useNavigate(); // changes page from code, like a <Link> that clicks itself

  async function checkRepo(rawInput) {
    setRepoStatus("checking");
    try {
      const res = await apiFetch(`/api/repo/check?url=${encodeURIComponent(rawInput)}`);
      const data = await res.json();

      if (data.status === "ready") return navigate(`/analyze?repo=${encodeURIComponent(data.repo.fullName)}`);
      if (data.status === "auth_required") return navigate(`/sign?repo=${encodeURIComponent(data.repo)}`);
      setRepoStatus(REPO_ERRORS[data.status] ? data.status : "error");
    } catch {
      setRepoStatus("error");
    }
  }

  // The user is typing again: hide the old error.
  function clearStaleError() {
    setRepoStatus((s) => (s === "checking" ? s : null));
  }

  return { repoStatus, checkRepo, clearStaleError };
}
