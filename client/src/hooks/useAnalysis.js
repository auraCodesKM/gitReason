// Custom hook: gets one repository's analysis, either a saved one (cachedId) or a
// new one streamed from the server step by step.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, apiUrl } from "../utils/api";

const EMPTY = { tree: [], explanation: "", graph: null, hld: null, defaultBranch: "main" };

export function useAnalysis(repo, cachedId) {
  const [phase, setPhase] = useState(null); // current step; "done" when finished
  const [errorCode, setErrorCode] = useState(null);
  const [analysis, setAnalysis] = useState(EMPTY);
  const [analysisId, setAnalysisId] = useState(cachedId); // null when the result is not saved
  const navigate = useNavigate();

  // Runs when the page opens, and again if the repo in the URL changes.
  useEffect(() => {
    setPhase(null);
    setErrorCode(null);
    setAnalysis(EMPTY);
    setAnalysisId(cachedId);

    if (!repo) {
      setErrorCode("invalid");
      return;
    }

    function showResult(data, tree) {
      setAnalysis({
        tree,
        explanation: data.explanation || "",
        graph: data.graph,
        hld: data.hld || null,
        defaultBranch: data.defaultBranch || "main",
      });
      setPhase("done");
    }

    // 1. Saved analysis: one normal request.
    if (cachedId) {
      let ignore = false; // set by the cleanup, so a late answer can't overwrite a newer page
      apiFetch(`/api/user/history/${cachedId}`)
        .then((res) => res.json())
        .then((data) => {
          if (ignore) return;
          if (!data.analysis) return setErrorCode("not_found");
          showResult(data.analysis, data.analysis.fileTree);
        })
        .catch(() => !ignore && setErrorCode("error"));
      return () => { ignore = true; };
    }

    // 2. New analysis: EventSource keeps one connection open and the server sends
    //    an event for every step (Server-Sent Events).
    const stream = new EventSource(apiUrl(`/api/analyze/stream?repo=${encodeURIComponent(repo)}`), { withCredentials: true });
    stream.addEventListener("phase", (e) => setPhase(JSON.parse(e.data).phase));
    stream.addEventListener("done", (e) => {
      stream.close();
      const data = JSON.parse(e.data);
      setAnalysisId(data.analysisId || null);
      showResult(data, data.tree);
    });
    // "error" is either our server's error event (has data) or a lost connection (no data).
    stream.addEventListener("error", (e) => {
      stream.close();
      const code = e.data ? JSON.parse(e.data).message : "error";
      if (code === "auth_required") return navigate(`/sign?repo=${encodeURIComponent(repo)}`);
      setErrorCode(code || "error");
    });

    return () => stream.close(); // cleanup: leaving the page stops the analysis
  }, [repo, cachedId]); // eslint-disable-line react-hooks/exhaustive-deps

  return { phase, errorCode, analysisId, ...analysis };
}
