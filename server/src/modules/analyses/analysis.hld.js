// Turns a repository into a runnable high-level design (HLD) for the simulator
// in the client's HLD tab (client/simulator, built from Breakscale).
//
// Called by: analyze.controller.js (generate) and analysis.service.js (fallback
// for analyses saved without one). No database access.
//
// What the AI sees: the file tree, the explanation, and dependency NAMES from
// manifest files. Values that could be secrets (compose environment, .env
// values, private registry URLs) are stripped in extractEvidence.
import { llmComplete } from "../../integrations/gemini.js";
import { parseJsonLoose, treeToText } from "./analysis.ai.js";

// Breakscale's component kinds (src/sim/types.ts, NodeKind, at the commit
// pinned in client/simulator/build.sh). Keep in step when moving that pin.
// The AI kinds are GitReason's own, added by client/simulator/ai-kinds.mjs.
export const AI_KINDS = ["agent", "llm", "embedder", "reranker", "tool", "guardrail", "memory"];
export const HLD_KINDS = [
  "client", "lb", "service", "cache", "db", "queue", "worker", "autoscaler", "region", "cdn",
  "ratelimiter", "breaker", "replica", "shard", "objectstore", "searchindex", "timeseriesdb",
  "graphdb", "coldstorage", "vectordb", "streambroker", "pubsub", "websocket", "apigateway",
  "sidecar", "lambda", "cron", "bulkhead", "retryqueue", "transcoder", "edgecompute",
  "writebehind", "loadshedder", ...AI_KINDS,
];
export const MAX_HLD_NODES = 24;
export const MAX_HLD_EDGES = 80;
const MODEL_KINDS = ["llm", "embedder", "reranker"];
const MAX_ATTEMPTS = 2;
// Fewer parts than this earns one retry asking for more. AI systems have more
// distinct stages, so they are asked for more.
const minDetail = (nodes) => (nodes.some((n) => AI_KINDS.includes(n.kind)) ? 9 : 6);
const SOURCES = ["client", "cron"]; // where load comes from

// ---------- evidence ----------

const MAX_EVIDENCE_FILES = 6;
const MAX_EVIDENCE_CHARS = 1500;
const COMPOSE_RE = /^(docker-)?compose(\.[\w-]+)?\.ya?ml$/;
const EVIDENCE_RE =
  /^(package\.json|requirements\.txt|pyproject\.toml|go\.mod|Gemfile|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|\.env\.(example|sample))$/;

/** Manifest files worth reading, shallowest first. @param {{path: string, type: string}[]} tree */
export function pickEvidenceFiles(tree) {
  const depth = (p) => p.split("/").length;
  return tree
    .filter((e) => e.type === "file")
    .map((e) => e.path)
    .filter((p) => {
      const base = p.split("/").pop();
      return EVIDENCE_RE.test(base) || COMPOSE_RE.test(base);
    })
    .sort((a, b) => depth(a) - depth(b))
    .slice(0, MAX_EVIDENCE_FILES);
}

/** The architecture-relevant part of a manifest, without anything that could be a secret. */
export function extractEvidence(path, content) {
  const base = path.split("/").pop();
  let text;
  if (base === "package.json" || base === "composer.json") {
    try {
      const pkg = JSON.parse(content);
      text = Object.keys({ ...pkg.dependencies, ...pkg.require }).join(", ");
    } catch {
      return "";
    }
  } else if (base.startsWith(".env")) {
    text = [...content.matchAll(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/gm)].map((m) => m[1]).join(", ");
  } else if (COMPOSE_RE.test(base)) {
    // Service names, images and dependency lists; never environment values.
    text = content
      .split("\n")
      .filter((l) => /^\s*(- )?[\w.-]+:?\s*$/.test(l) || /^\s*image:/.test(l))
      .filter((l) => !l.includes("://"))
      .join("\n");
  } else {
    text = content.split("\n").filter((l) => !l.includes("://")).join("\n");
  }
  return text.slice(0, MAX_EVIDENCE_CHARS);
}

async function gatherEvidence(tree, readFile) {
  const parts = await Promise.all(
    pickEvidenceFiles(tree).map(async (path) => {
      const content = await readFile(path).catch(() => null);
      const text = content ? extractEvidence(path, content) : "";
      return text ? `--- ${path}\n${text}` : "";
    })
  );
  return parts.filter(Boolean).join("\n");
}

// ---------- prompt ----------

const HLD_SYSTEM = `You are a senior system design architect. Given a repository's file tree, an explanation and its dependencies, draw the high-level design of the RUNNING system as a traffic simulator input. Output ONLY valid JSON (no markdown) in exactly this shape:
{"nodes": [{"id": string, "kind": string, "label": string, "path": string|null, "why": string}], "edges": [{"from": string, "to": string}]}

Nodes:
- Include only what the repository shows evidence for. Do not add load balancers, caches, queues or replicas it does not use.
- Be specific: aim for 7-14 nodes. Each distinct stage a request goes through (e.g. ingestion, retrieval, generation), each data store, each AI model and each external API is its own node. Never lump several modules into one "Pipeline", "Models" or "Services" node.
- "kind" is one of: ${HLD_KINDS.filter((k) => k !== "websocket").join(", ")}.
- "label": what this part is in THIS project, 1-4 words, e.g. "Orders API", "Postgres", "React app".
- "path": an exact path from the file tree that shows this part exists (null only for "client").
- "why": one short sentence, under 20 words, naming that evidence.
- "client" is only the people or programs calling the system, e.g. "Users"; it is never code in the repository. A frontend in the repository is its own cdn node: client -> cdn -> server.
- Mapping: users/browsers/CLI callers = client (at least one). Static or built frontend = cdn. HTTP server or microservice = service. Serverless function = lambda. Postgres/MySQL/MongoDB/SQLite = db. Redis as cache = cache. BullMQ/SQS/Celery/RabbitMQ = queue feeding worker. Kafka = streambroker. S3/uploads folder = objectstore. Elasticsearch = searchindex. Pinecone/pgvector = vectordb. Rate limit middleware = ratelimiter. Scheduled jobs = cron. Third-party API (Stripe, GitHub) = service labelled with its name. nginx = lb.
- A large server may be split into its main modules as separate services when each handles different requests.
- A library or CLI with no server: one client, then its main modules as services in the order a call passes through them.

AI systems (LLM apps, RAG, agents, MCP servers). When the repository shows these parts, use these kinds instead of service; never use them in a repository without AI:
- agent = whatever decides which model or tool to call next: an agent, planner, supervisor or graph (LangGraph, CrewAI, AutoGen, OpenAI Agents SDK). Each named agent is its own node.
- llm = a text or image generating model, hosted or local (OpenAI, Anthropic, Gemini, Ollama, vLLM). Label it with the model or provider named, e.g. "GPT-4o", "Ollama Qwen". One node per model or provider, shared by every part that calls it.
- embedder = embedding model. reranker = reranking model or cross-encoder. vectordb = vector store (Chroma, FAISS, Qdrant, Pinecone, pgvector).
- tool = something an agent can call: an MCP server, function tool, web search, browser or code runner. Each distinct tool is its own node.
- guardrail = input/output check or moderation. memory = chat history, checkpointer or long-term agent memory.
- Fixed pipeline stages (ingestion, retrieval, generation, checking) that only follow set steps stay service, one node per stage file; background ones fed by a queue stay worker. Adding AI nodes never replaces these stages: draw both.
- A hosted model or API has no file of its own: its "path" is the file that calls or configures it, or the manifest listing its library.
- Direction: API -> agent -> llm, agent -> tool, agent -> memory; supervisor agent -> sub-agent; retrieval -> embedder, retrieval -> vectordb, retrieval -> reranker. Results coming back, and the agent loop itself, are not edges. An llm, embedder or reranker calls nothing: no edges leave it.
- An MCP server repository holds no model but is still an AI system: client "AI assistant" -> the server as service -> one tool node per tool group (e.g. "Issues tools", "Search tools") -> the API or database they use. Code that implements a tool is kind tool, not service.

Edges:
- An edge means requests flow from -> to. Everything must be reachable from a client (or cron).
- A node calls ALL its outgoing edges for every request. For cache-aside, wire service -> cache -> db.
- Draw queue -> worker, never worker -> queue. Only a queue or cron feeds a worker. A part that shows what a worker saved reads it from the database: service -> db.
- No cycles, no duplicate edges, no edge from a node to itself. Responses are not edges.`;

function buildPrompt({ tree, explanation, evidence, priorErrors }) {
  const parts = [`File tree:\n${treeToText(tree)}`, `\nArchitecture explanation:\n${explanation}`];
  if (evidence) parts.push(`\nDependencies and infrastructure:\n${evidence}`);
  if (priorErrors.length) parts.push(`\nYour previous output had these problems, fix them:\n${priorErrors.join("\n")}`);
  return parts.join("\n");
}

// ---------- validation ----------

/**
 * Keeps the valid parts of a model-produced HLD and lists what was wrong with
 * the rest. The simulator rejects a whole design for one bad edge, so nothing
 * invalid may get through.
 * @param {Set<string>} realPaths paths from the actual repository tree
 * @returns {{ hld: {nodes: object[], edges: object[]} | null, errors: string[] }} hld is null when nothing runnable is left
 */
export function cleanHld(raw, realPaths) {
  const errors = [];
  const nodes = new Map();
  const list = (v) => (Array.isArray(v) ? v : []);

  for (const node of list(raw?.nodes)) {
    // The simulator's websocket holds every connection open, so ordinary
    // traffic fills it in seconds and the design opens already broken.
    const n = node?.kind === "websocket" ? { ...node, kind: "service" } : node;
    const id = n?.id == null ? "" : String(n.id).trim();
    if (!id) errors.push("a node has no id");
    else if (nodes.has(id)) errors.push(`duplicate node id "${id}"`);
    else if (!HLD_KINDS.includes(n.kind)) errors.push(`node "${id}" has unknown kind "${n.kind}"`);
    else if (n.kind !== "client" && !realPaths.has(n.path)) errors.push(`node "${id}" has unknown path "${n.path}"`);
    else if (nodes.size >= MAX_HLD_NODES) errors.push(`more than ${MAX_HLD_NODES} nodes`);
    else {
      nodes.set(id, {
        id,
        kind: n.kind,
        label: String(n.label || id).slice(0, 60),
        path: realPaths.has(n.path) ? n.path : null,
        why: String(n.why ?? "").slice(0, 200),
      });
    }
  }

  const out = new Map([...nodes.keys()].map((id) => [id, new Set()]));
  const reachable = (starts) => {
    const seen = new Set(starts);
    for (const id of seen) for (const next of out.get(id)) seen.add(next); // a Set visits items added while iterating
    return seen;
  };

  // A model only answers, so a call drawn as leaving one was made by whoever called it.
  const callerOf = (id) => String(list(raw?.edges).find((e) => String(e?.to) === id)?.from);

  let edges = [];
  for (const e of list(raw?.edges)) {
    let from = String(e?.from);
    for (let hops = 0; hops < nodes.size && MODEL_KINDS.includes(nodes.get(from)?.kind); hops++) from = callerOf(from);
    const to = String(e?.to);
    const name = `edge "${from}" -> "${to}"`;
    if (!nodes.has(from) || !nodes.has(to)) errors.push(`${name} references an unknown node`);
    else if (out.get(from).has(to)) errors.push(`${name} is repeated`);
    else if (reachable([to]).has(from)) errors.push(`${name} makes a cycle`);
    else if (["worker", "transcoder"].includes(nodes.get(from).kind) && nodes.get(to).kind === "queue") {
      errors.push(`${name} is backwards: draw queue -> worker`);
    } else if (edges.length < MAX_HLD_EDGES) {
      out.get(from).add(to);
      edges.push({ from, to });
    }
  }

  // Drop parts no request can reach. An autoscaler carries no traffic, so it
  // neither makes its target reachable nor needs to be reached itself.
  const kindOf = (id) => nodes.get(id).kind;
  const live = reachable([...nodes.keys()].filter((id) => SOURCES.includes(kindOf(id)) && out.get(id).size));
  for (const id of nodes.keys()) {
    const keep = live.has(id) || (kindOf(id) === "autoscaler" && [...out.get(id)].some((t) => live.has(t)));
    if (!keep) {
      errors.push(`node "${id}" is not reachable from a client`);
      nodes.delete(id);
    }
  }
  edges = edges.filter((e) => nodes.has(e.from) && nodes.has(e.to));

  // A worker called directly, with no queue or cron feeding it, is a service.
  // Relabel it: dropping the call would lose everything behind it.
  for (const n of nodes.values()) {
    const fed = edges.some((e) => e.to === n.id && ["queue", "cron"].includes(kindOf(e.from)));
    if (n.kind === "worker" && !fed) n.kind = "service";
  }

  if (![...nodes.values()].some((n) => n.kind === "client")) {
    errors.push("there is no client with an outgoing edge");
    return { hld: null, errors };
  }
  return { hld: { nodes: [...nodes.values()], edges }, errors };
}

/**
 * A simple design from the architecture graph, for when the model gives nothing
 * usable and for analyses saved before HLDs existed. Each part keeps one caller,
 * because import-style edges would otherwise multiply the simulated traffic.
 */
export function hldFromGraph(graph) {
  const all = graph?.nodes ?? [];
  const ranked = [...all.filter((n) => n.role !== "default"), ...all.filter((n) => n.role === "default")];
  const parts = ranked.slice(0, 14);
  const ids = new Set(parts.map((n) => n.id));
  const id = (nodeId) => `n-${nodeId}`; // can never collide with "users"
  const called = new Set();
  const edges = [];
  for (const e of graph?.edges ?? []) {
    if (!ids.has(e.from) || !ids.has(e.to) || called.has(e.to) || e.from === e.to) continue;
    called.add(e.to);
    edges.push({ from: id(e.from), to: id(e.to) });
  }
  const nodes = parts.map((n) => ({
    id: id(n.id),
    kind: { store: "db", ai: "agent" }[n.role] ?? "service",
    label: n.label || n.path,
    path: n.path,
    why: n.detail || "",
  }));
  const entries = parts.filter((n) => !called.has(n.id) || n.role === "entry");
  const raw = {
    nodes: [{ id: "users", kind: "client", label: "Users" }, ...nodes],
    edges: [...(entries.length ? entries : parts.slice(0, 1)).map((n) => ({ from: "users", to: id(n.id) })), ...edges],
  };
  const { hld } = cleanHld(raw, new Set(parts.map((n) => n.path)));
  return hld && { source: "graph", ...hld };
}

/**
 * Up to 2 Gemini calls. Never throws: the HLD is an extra, so any failure
 * (rate limit, bad JSON, cancelled request) means null and the caller falls
 * back to hldFromGraph.
 * @param {(path: string) => Promise<string|null>} input.readFile reads one repository file
 */
export async function generateHld({ tree, explanation, readFile }, { apiKey, signal }) {
  const realPaths = new Set(tree.map((e) => e.path));
  let best = null;
  let priorErrors = [];
  try {
    const evidence = await gatherEvidence(tree, readFile);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const raw = await llmComplete(buildPrompt({ tree, explanation, evidence, priorErrors }), {
        system: HLD_SYSTEM,
        format: "json",
        signal,
        apiKey,
      });
      let parsed;
      try {
        parsed = parseJsonLoose(raw);
      } catch {
        priorErrors = ["previous response was not valid JSON"];
        continue;
      }
      const { hld, errors } = cleanHld(parsed, realPaths);
      if (hld && (!best || hld.nodes.length >= best.nodes.length)) best = hld;
      if (hld && hld.nodes.length < minDetail(hld.nodes)) {
        errors.push(`only ${hld.nodes.length} nodes: split lumped parts into the separate stages, stores and models the file tree shows, if it shows any`);
      }
      if (hld && errors.length === 0) break;
      priorErrors = errors.slice(0, 12);
    }
  } catch (err) {
    if (!signal?.aborted) console.error("HLD generation failed:", err.message);
  }
  return best && { source: "model", ...best };
}
