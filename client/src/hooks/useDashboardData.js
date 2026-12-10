// Custom hook: loads everything the dashboard shows. Keeping it out of
// DashboardPage.jsx leaves that file with only the layout (JSX).
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../utils/api";

// The history lists every run; keep only the newest one per repository.
function dedupeLatest(history) {
  const out = [];
  const seen = new Set();
  for (const item of history) {
    if (seen.has(item.repoFullName)) continue;
    seen.add(item.repoFullName);
    out.push(item);
  }
  return out;
}

// The six newest runs, marked as a first analysis or a repeat.
function buildActivityFeed(history) {
  const oldestIdByRepo = new Map();
  for (let i = history.length - 1; i >= 0; i--) {
    const item = history[i];
    if (!oldestIdByRepo.has(item.repoFullName)) oldestIdByRepo.set(item.repoFullName, item.id);
  }
  return history.slice(0, 6).map((item) => ({
    ...item,
    kind: oldestIdByRepo.get(item.repoFullName) === item.id ? "analyzed" : "reanalyzed",
  }));
}

export function useDashboardData() {
  const [history, setHistory] = useState(null);
  const [activity, setActivity] = useState(null);
  const [latestDetail, setLatestDetail] = useState(null);
  const [languages, setLanguages] = useState(null);
  const [selectedRepo, setSelectedRepo] = useState(null);

  // Runs once (empty [] list): load the history and the GitHub activity together.
  useEffect(() => {
    Promise.all([
      apiFetch("/api/user/history").then((res) => res.json()),
      apiFetch("/api/user/github-activity")
        .then((res) => res.json())
        .catch(() => ({ available: false })),
    ])
      .then(([historyData, activityData]) => {
        setHistory(historyData.history || []);
        setActivity(activityData);
      })
      .catch(() => setHistory([]));
  }, []);

  // useMemo: recompute only when `history` changes, not on every render.
  const codebases = useMemo(() => (history ? dedupeLatest(history) : []), [history]);
  const activityFeed = useMemo(() => (history ? buildActivityFeed(history) : []), [history]);
  const latest = codebases[0] || null;

  // When the newest analysis is known, load its full details (for the snapshot card).
  useEffect(() => {
    if (!latest) return;
    apiFetch(`/api/user/history/${latest.id}`)
      .then((res) => res.json())
      .then((data) => setLatestDetail(data.analysis))
      .catch(() => setLatestDetail(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest?.id]);

  // Choose the newest repository by default.
  useEffect(() => {
    if (latest && !selectedRepo) setSelectedRepo(latest.repoFullName);
  }, [latest, selectedRepo]);

  // Whenever the chosen repository changes, load its languages.
  useEffect(() => {
    if (!selectedRepo) return;
    setLanguages(null);

    if (selectedRepo === "__all__") {
      Promise.all(
        codebases.map((c) =>
          apiFetch(`/api/user/repo-languages?repo=${encodeURIComponent(c.repoFullName)}`)
            .then((res) => res.json())
            .then((data) => data.languages || {})
            .catch(() => ({}))
        )
      ).then((allLanguages) => {
        const merged = {};
        for (const langs of allLanguages) {
          for (const [name, bytes] of Object.entries(langs)) {
            merged[name] = (merged[name] || 0) + bytes;
          }
        }
        setLanguages(merged);
      });
      return;
    }

    apiFetch(`/api/user/repo-languages?repo=${encodeURIComponent(selectedRepo)}`)
      .then((res) => res.json())
      .then((data) => setLanguages(data.languages))
      .catch(() => setLanguages({}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRepo, codebases]);

  return {
    loading: history === null,
    history, activity, codebases, activityFeed, latest, latestDetail, languages, selectedRepo, setSelectedRepo,
  };
}
