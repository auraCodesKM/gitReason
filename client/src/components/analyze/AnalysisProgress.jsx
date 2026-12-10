// What the Analyze page shows before the result is ready: the list of steps, or an error.
import { Link } from "react-router-dom";
import { ThinkingShimmer } from "../common/ThinkingShimmer";

// The keys are the step names the server streams (analyze.controller.js).
const PHASES = [
  { key: "checking_access", label: "Checking access" },
  { key: "fetching_tree", label: "Fetching file tree" },
  { key: "reading_readme", label: "Reading README" },
  { key: "generating_explanation", label: "Understanding architecture" },
  { key: "generating_graph", label: "Building diagram and system design" },
  { key: "saving", label: "Saving" },
];

// The keys are the error codes the server streams.
const ERROR_COPY = {
  invalid: "Enter a valid GitHub repository, like owner/repository.",
  auth_required: "This repository needs GitHub access.",
  not_found: "Repository not found or not accessible with this account.",
  repo_too_large: "This repository is too large to analyze right now.",
  graph_generation_failed: "Couldn't build a reliable diagram for this repository. Try again.",
  rate_limited: "Rate limit reached. Try again shortly.",
  gemini_key_required: "Add your own Gemini API key in Settings to analyze repositories from your dashboard.",
  error: "Something went wrong. Try again.",
};

// Props: phase = the current step's key.
export function AnalysisProgress({ phase }) {
  const current = PHASES.findIndex((p) => p.key === phase);

  function classFor(index) {
    if (index < current) return "is-done";
    return index === current ? "is-active" : "";
  }

  return (
    <div className="analyze-status">
      <ul className="analyze-phases">
        {PHASES.map((p, i) => (
          <li key={p.key} className={`analyze-phase ${classFor(i)}`}>
            <span className="analyze-phase-dot" aria-hidden="true" />
            {i === current ? <ThinkingShimmer text={p.label} /> : p.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Props: code = one of the ERROR_COPY keys.
export function AnalysisError({ code }) {
  return (
    <div className="analyze-status">
      <p className="repo-input-error">{ERROR_COPY[code] || ERROR_COPY.error}</p>
      {code === "gemini_key_required" ? (
        <Link to="/settings" className="btn btn-solid">Add API key</Link>
      ) : (
        <Link to="/" className="btn btn-ghost">Back to home</Link>
      )}
    </div>
  );
}
