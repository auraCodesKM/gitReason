// "/analyze?repo=owner/name": analyzes a repository and shows the result in tabs.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnalyzeTopbar } from "../components/analyze/AnalyzeTopbar";
import { AnalysisProgress, AnalysisError } from "../components/analyze/AnalysisProgress";
import ArchitectureView from "../components/analyze/architecture/ArchitectureView";
import HldView from "../components/analyze/hld/HldView";
import CodebaseGraph from "../components/analyze/graph/CodebaseGraph";
import { GraphErrorBoundary } from "../components/analyze/graph/GraphErrorBoundary";
import { DocumentsTab } from "../components/analyze/documents/DocumentsTab";
import { useAnalysis } from "../hooks/useAnalysis";
import { useFilePreview } from "../hooks/useFilePreview";
import "../styles/analyze-page.css";

export default function AnalyzePage() {
  // Read ?repo=...&cached=...&view=... from the URL.
  const [params] = useSearchParams();
  const repo = params.get("repo") || "";

  const { phase, errorCode, explanation, tree, graph, hld, defaultBranch, analysisId } = useAnalysis(repo, params.get("cached"));
  const [selectedView, setSelectedView] = useState(params.get("view") || "hld");
  const [graphFocusPath, setGraphFocusPath] = useState(null);
  const filePreview = useFilePreview(repo, defaultBranch);

  const ready = !errorCode && phase === "done";

  // Only offer tabs that have something to show.
  const tabs = ready
    ? [
        hld && { key: "hld", label: "HLD" },
        { key: "architecture", label: "Architecture" },
        graph && { key: "graph", label: "Graph" },
        analysisId && { key: "documents", label: "Knowledge" },
      ].filter(Boolean)
    : [];
  // Not state: it can be worked out from state, so it is just calculated on every render.
  const view = tabs.some((tab) => tab.key === selectedView) ? selectedView : "architecture";

  // Passed down as props so the HLD and Graph tabs can open a file in the Architecture tab.
  function openFileInArchitecture(path) {
    filePreview.openFile(path);
    setSelectedView("architecture");
  }

  return (
    <div className="analyze-page">
      <AnalyzeTopbar repo={repo} tabs={tabs} view={view} onChangeView={setSelectedView} />

      {errorCode && <AnalysisError code={errorCode} />}
      {!errorCode && !ready && <AnalysisProgress phase={phase} />}

      {/* condition && <Component /> shows the component only when the condition is true. */}
      {ready && view === "hld" && <HldView hld={hld} repo={repo} onOpenFile={openFileInArchitecture} />}

      {ready && view === "architecture" && (
        <ArchitectureView
          tree={tree}
          explanation={explanation}
          graph={graph}
          selectedPath={filePreview.selectedPath}
          fileHtml={filePreview.fileHtml}
          fileLoading={filePreview.fileLoading}
          onOpenFile={filePreview.openFile}
          onCloseFile={filePreview.closeFile}
          onExploreInGraph={(path) => {
            setGraphFocusPath(path);
            setSelectedView("graph");
          }}
        />
      )}

      {ready && view === "graph" && (
        <div className="graph-view-shell">
          <GraphErrorBoundary nodes={graph.nodes}>
            <CodebaseGraph
              graph={graph}
              repo={repo}
              defaultBranch={defaultBranch}
              focusPath={graphFocusPath}
              onFocusApplied={() => setGraphFocusPath(null)}
              onViewInArchitecture={openFileInArchitecture}
            />
          </GraphErrorBoundary>
        </div>
      )}

      {ready && view === "documents" && <DocumentsTab analysisId={analysisId} />}
    </div>
  );
}
