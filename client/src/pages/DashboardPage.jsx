// "/dashboard": the signed-in user's overview. Data comes from useDashboardData;
// this file only passes it down to the cards as props.
import { useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { FolderGit, FileText, Boxes, Network } from "lucide-react";
import { MetricCard } from "../components/dashboard/MetricCard";
import { GithubActivity } from "../components/dashboard/GithubActivity";
import { RecentActivity } from "../components/dashboard/RecentActivity";
import { CodebaseList } from "../components/dashboard/CodebaseList";
import { CodebaseComposition } from "../components/dashboard/CodebaseComposition";
import { ArchitectureSnapshot } from "../components/dashboard/ArchitectureSnapshot";
import { RecentAnalyses } from "../components/dashboard/RecentAnalyses";
import { AnalyzeRepoButton } from "../components/dashboard/AnalyzeRepoButton";
import { SquareSnake } from "../components/common/SquareSnake";
import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import { useDashboardData } from "../hooks/useDashboardData";
import "../styles/dashboard-page.css";

export default function DashboardPage() {
  const {
    loading, history, activity, codebases, activityFeed, latest, latestDetail, languages, selectedRepo, setSelectedRepo,
  } = useDashboardData();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hash } = useLocation();

  // GitHub sign-in returns to /dashboard?auth=success: tidy the URL.
  useEffect(() => {
    if (searchParams.get("auth")) setSearchParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Links like /dashboard#codebases: scroll to that section once it exists.
  useEffect(() => {
    if (!loading && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [loading, hash]);

  if (loading) {
    return (
      <div className="dashboard-page dashboard-loading">
        <SquareSnake />
      </div>
    );
  }

  const hasCodebases = codebases.length > 0;

  const totals = codebases.reduce(
    (acc, c) => ({
      files: acc.files + (c.fileCount || 0),
      nodes: acc.nodes + (c.nodeCount || 0),
      edges: acc.edges + (c.edgeCount || 0),
    }),
    { files: 0, nodes: 0, edges: 0 }
  );

  return (
    <DashboardLayout hasCodebases={hasCodebases}>
      {!hasCodebases ? (
        <div className="dashboard-onboarding-grid">
          <div className="dashboard-onboarding">
            <h2>Welcome to GitReason</h2>
            <p>
              Connect your first repository and GitReason will build an understandable map of its
              architecture, dependencies and code.
            </p>
            <AnalyzeRepoButton label="Analyze repository" />
          </div>
          <GithubActivity activity={activity} />
        </div>
      ) : (
        <>
          <section id="overview" className="dashboard-section">
            <div className="metric-row">
              <MetricCard icon={FolderGit} tone="accent" label="Codebases" value={codebases.length} />
              <MetricCard icon={FileText} tone="blue" label="Files understood" value={totals.files} />
              <MetricCard icon={Boxes} tone="amber" label="Architecture nodes" value={totals.nodes} />
              <MetricCard icon={Network} tone="cyan" label="Relationships" value={totals.edges} />
            </div>
          </section>

          <section id="activity" className="dashboard-section dashboard-grid-2">
            <GithubActivity activity={activity} />
            <RecentActivity items={activityFeed} />
          </section>

          <section className="dashboard-section dashboard-grid-2">
            <CodebaseList codebases={codebases} />
            <CodebaseComposition
              codebases={codebases}
              selectedRepo={selectedRepo}
              onSelectRepo={setSelectedRepo}
              languages={languages}
            />
          </section>

          <section className="dashboard-section dashboard-grid-2">
            <ArchitectureSnapshot
              repoFullName={latest?.repoFullName}
              analysisId={latest?.id}
              graph={latestDetail?.graph}
            />
            <RecentAnalyses items={history.slice(0, 6)} />
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
