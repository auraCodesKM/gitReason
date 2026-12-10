// HLD tab: hosts the system design simulator (an iframe) and exchanges messages with it.
import { useEffect, useRef, useState } from "react";
import { FileSearch, Gauge, Maximize2, RotateCcw } from "lucide-react";
import "./hld-view.css";

const AI_NAMES = {
  agent: "AI agent",
  llm: "LLM",
  embedder: "embedding model",
  reranker: "reranker",
  tool: "tool",
  guardrail: "guardrail",
  memory: "agent memory",
  vectordb: "vector database",
};

// "2 AI agents, 1 LLM", or "" when the design has no AI in it.
function aiSummary(nodes) {
  const counts = Object.keys(AI_NAMES).map((kind) => [kind, nodes.filter((n) => n.kind === kind).length]);
  if (!counts.some(([kind, count]) => count && kind !== "vectordb")) return "";
  return counts
    .filter(([, count]) => count)
    .map(([kind, count]) => `${count} ${AI_NAMES[kind]}${count === 1 ? "" : "s"}`.replace("memorys", "memories"))
    .join(", ");
}

function verdictText(v) {
  if (v.failed) return "Couldn't run the test. Check that a client is connected and sending traffic.";
  if (!v.breaksAt) return `Survived ${v.holds.toLocaleString()} req/s, the simulator's limit. Try breaking a part instead.`;
  const culprit = v.culprit
    ? ` Fullest part: ${v.culprit} (${Math.round(v.busy * 100)}% of capacity${v.waiting ? ", mostly waiting on the parts it calls" : ""}).`
    : "";
  return `Requests start failing near ${v.breaksAt.toLocaleString()} req/s.${culprit}`;
}

// The simulator is a separate bundle (client/simulator) in a same-origin iframe.
export default function HldView({ hld, repo, onOpenFile }) {
  const shellRef = useRef(null);
  const frameRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | failed
  const [testing, setTesting] = useState(null); // req/s being tried, or null
  const [verdict, setVerdict] = useState(null);
  const [partsOpen, setPartsOpen] = useState(false);

  useEffect(() => {
    function onMessage(e) {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      const msg = e.data;
      if (msg?.type === "hld:ready") {
        const { nodes, edges } = hld;
        e.source.postMessage({ type: "hld:load", repo, design: { name: repo, nodes, edges } }, window.location.origin);
        setStatus("ready");
      } else if (msg?.type === "hld:error") {
        console.error("Simulator rejected the design:", msg.errors);
        setStatus("failed");
      } else if (msg?.type === "hld:stress-progress") {
        setTesting(msg.rps);
      } else if (msg?.type === "hld:verdict") {
        setTesting(null);
        setVerdict(msg);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [hld, repo]);

  const ai = aiSummary(hld.nodes);
  const send = (type) => frameRef.current?.contentWindow?.postMessage({ type }, window.location.origin);

  function findBreakingPoint() {
    setVerdict(null);
    setTesting(0);
    send("hld:stress");
  }

  function reset() {
    if (!window.confirm("Discard your changes and go back to the original design?")) return;
    setVerdict(null);
    setTesting(null);
    send("hld:reset");
  }

  return (
    <div className="hld-shell" ref={shellRef}>
      <div className="hld-bar">
        <button type="button" className="hld-btn hld-btn-primary" onClick={findBreakingPoint} disabled={status !== "ready" || testing !== null}>
          <Gauge size={14} /> {testing === null ? "Find breaking point" : "Testing…"}
        </button>
        <p className="hld-verdict" role="status">
          {testing !== null && (testing ? `Trying ${testing.toLocaleString()} req/s…` : "Starting…")}
          {testing === null && verdict && verdictText(verdict)}
          {testing === null && !verdict && ai && <><strong>AI system:</strong> {ai}. </>}
          {testing === null && !verdict && "Drag parts in, raise the traffic, or click a part to break or scale it. Capacities are simulator defaults, not measurements of this repo."}
        </p>
        <button type="button" className="hld-btn" aria-expanded={partsOpen} onClick={() => setPartsOpen((v) => !v)}>
          <FileSearch size={14} /> Evidence
        </button>
        <button type="button" className="hld-btn" onClick={reset} disabled={status !== "ready"}>
          <RotateCcw size={14} /> Reset
        </button>
        <button
          type="button"
          className="hld-btn"
          aria-label="Toggle fullscreen"
          title="Toggle fullscreen"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : shellRef.current?.requestFullscreen?.())}
        >
          <Maximize2 size={14} />
        </button>
      </div>

      <div className="hld-main">
        {status === "failed" ? (
          <p className="hld-failed">The simulator couldn't load this design. See the Architecture tab instead.</p>
        ) : (
          <iframe
            ref={frameRef}
            className="hld-frame"
            src="/simulator/index.html"
            title={`System design simulator for ${repo}`}
            allow="clipboard-read; clipboard-write"
          />
        )}

        {partsOpen && (
          <aside className="hld-parts" aria-label="Evidence for each part">
            <p className="hld-parts-note">
              {hld.source === "model"
                ? "Inferred by AI from the file tree, README and dependencies. Every file below exists in the repo."
                : "A simplified design built from the architecture graph."}
            </p>
            <ul>
              {hld.nodes.filter((n) => n.path).map((n) => (
                <li key={n.id}>
                  <strong>{n.label}</strong> <span className="hld-kind">{AI_NAMES[n.kind] ?? n.kind}</span>
                  {n.why && <p>{n.why}</p>}
                  <button type="button" onClick={() => onOpenFile(n.path)}>{n.path}</button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
