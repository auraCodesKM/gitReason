// Unit tests: the AI-generated HLD must always be something the simulator can run,
// and manifest files must not leak secrets into the prompt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AI_KINDS, cleanHld, hldFromGraph, pickEvidenceFiles, extractEvidence } from "../../src/modules/analyses/analysis.hld.js";

const paths = new Set(["api.js", "db.js", "jobs.js"]);
const node = (id, kind, path = null) => ({ id, kind, label: id, path, why: "x" });

test("cleanHld: accepts a valid design unchanged", () => {
  const raw = {
    nodes: [node("u", "client"), node("api", "service", "api.js"), node("db", "db", "db.js")],
    edges: [{ from: "u", to: "api" }, { from: "api", to: "db" }],
  };
  assert.deepEqual(cleanHld(raw, paths), { hld: raw, errors: [] });
});

test("cleanHld: drops invented parts, cycles, repeats, backwards queues and unreachable parts", () => {
  const { hld, errors } = cleanHld(
    {
      nodes: [
        node("u", "client"), node("api", "service", "api.js"), node("q", "queue", "jobs.js"), node("w", "worker", "jobs.js"),
        node("redis", "cache", "made/up.js"), node("x", "blockchain", "api.js"), node("lonely", "db", "db.js"),
      ],
      edges: [
        { from: "u", to: "api" }, { from: "u", to: "api" }, { from: "api", to: "u" }, { from: "api", to: "api" },
        { from: "api", to: "q" }, { from: "w", to: "q" }, { from: "q", to: "w" }, { from: "api", to: "redis" },
      ],
    },
    paths
  );
  assert.deepEqual(hld.nodes.map((n) => n.id), ["u", "api", "q", "w"]);
  assert.deepEqual(hld.edges, [{ from: "u", to: "api" }, { from: "api", to: "q" }, { from: "q", to: "w" }]);
  assert.equal(errors.length, 8);
});

test("cleanHld: nothing runnable gives null, whatever the model sent", () => {
  for (const raw of [null, [], "x", {}, { nodes: {} }, { nodes: [null] }, { nodes: [node("u", "client")], edges: [] }]) {
    assert.equal(cleanHld(raw, paths).hld, null);
  }
});

test("hldFromGraph: always runnable, even when the graph is one big cycle", () => {
  const graph = {
    nodes: [
      { id: "users", label: "Users module", path: "api.js", role: "service" },
      { id: "b", label: "DB", path: "db.js", role: "store" },
    ],
    edges: [{ from: "users", to: "b" }, { from: "b", to: "users" }],
  };
  const hld = hldFromGraph(graph);
  assert.equal(hld.source, "graph");
  assert.deepEqual(hld.nodes.map((n) => n.kind), ["client", "service", "db"]);
  assert.equal(hldFromGraph({ nodes: [], edges: [] }), null);
});

test("pickEvidenceFiles: manifests only, shallowest first", () => {
  const tree = ["a/b/package.json", "src/app.js", "docker-compose.yml", ".env", "config/.env.example"].map((path) => ({ path, type: "file" }));
  assert.deepEqual(pickEvidenceFiles(tree), ["docker-compose.yml", "config/.env.example", "a/b/package.json"]);
});

test("extractEvidence: keeps names, never values that could be secrets", () => {
  const compose = "services:\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: hunter2\n      - API_KEY=hunter2\n    depends_on:\n      - redis\n";
  const all = [
    extractEvidence("docker-compose.yml", compose),
    extractEvidence(".env.example", "API_KEY=hunter2\nREDIS_URL=redis://u:hunter2@h"),
    extractEvidence("requirements.txt", "--extra-index-url https://u:hunter2@pypi.corp\ncelery==5"),
    extractEvidence("package.json", JSON.stringify({ scripts: { x: "TOKEN=hunter2" }, dependencies: { bullmq: "git+https://hunter2@x" } })),
  ].join("\n");
  assert.doesNotMatch(all, /hunter2/);
  for (const kept of ["postgres:16", "- redis", "API_KEY", "REDIS_URL", "celery", "bullmq"]) assert.ok(all.includes(kept), kept);
  assert.equal(extractEvidence("package.json", "{broken"), "");
});

test("cleanHld: relabels misused kinds instead of losing what is behind them", () => {
  const { hld, errors } = cleanHld(
    {
      nodes: [
        node("u", "client"), node("ws", "websocket", "api.js"), node("rag", "worker", "jobs.js"), node("db", "db", "db.js"),
        node("q", "queue", "jobs.js"), node("w", "worker", "jobs.js"),
      ],
      edges: [{ from: "u", to: "ws" }, { from: "ws", to: "rag" }, { from: "rag", to: "db" }, { from: "ws", to: "q" }, { from: "q", to: "w" }],
    },
    paths
  );
  assert.deepEqual(hld.nodes.map((n) => n.kind), ["client", "service", "service", "db", "queue", "worker"]);
  assert.deepEqual(errors, []);
});

test("cleanHld: keeps AI parts, and the simulator build defines the same kinds", async () => {
  const { hld, errors } = cleanHld(
    {
      nodes: [node("u", "client"), node("a", "agent", "api.js"), node("m", "llm", "api.js"), node("t", "tool", "jobs.js")],
      edges: [{ from: "u", to: "a" }, { from: "a", to: "m" }, { from: "a", to: "t" }, { from: "t", to: "a" }],
    },
    paths
  );
  assert.deepEqual(hld.nodes.map((n) => n.kind), ["client", "agent", "llm", "tool"]);
  assert.equal(errors.length, 1, "a tool calling back into its agent is a cycle");

  const chain = cleanHld(
    {
      nodes: [node("u", "client"), node("a", "agent", "api.js"), node("m1", "llm", "api.js"), node("m2", "llm", "jobs.js")],
      edges: [{ from: "u", to: "a" }, { from: "a", to: "m1" }, { from: "m1", to: "m2" }],
    },
    paths
  );
  assert.deepEqual(chain.hld.edges.at(-1), { from: "a", to: "m2" }, "a model calls nothing; its caller does");

  const built = readFileSync(new URL("../../../client/simulator/ai-kinds.mjs", import.meta.url), "utf8");
  assert.deepEqual([...built.matchAll(/\{ kind: '(\w+)'/g)].map((m) => m[1]), AI_KINDS);
});
