// Adds AI component types to the Breakscale checkout in the current directory.
// Run by build.sh. They run on the engine's plain-server behaviour; only the
// timings differ. Keep the kinds in step with AI_KINDS in
// server/src/modules/analyses/analysis.hld.js.
import { readFileSync, writeFileSync } from 'node:fs';

// Timings are typical orders of magnitude, not measurements: each can be changed in the inspector.
const KINDS = [
  { kind: 'agent', name: 'AI agent', icon: 'Bot', capacity: 128, ms: 50, queue: 256,
    hint: 'Decides the next step, calls models and tools',
    what: 'A program that lets an AI model decide what to do next, calling tools until the job is done.',
    example: 'An agent built with LangGraph or CrewAI.',
    useWhen: 'The steps are not known ahead of time, so something has to choose them.',
    why: 'An agent does little work itself. It waits on models and tools, so its slots fill with waiting long before its processor is busy.' },
  { kind: 'llm', name: 'LLM', icon: 'Brain', capacity: 40, ms: 1500, queue: 100,
    hint: 'Generates text. Slow, and usually fills first',
    what: 'A large language model that writes an answer from a prompt.',
    example: 'GPT, Gemini, Claude, or a local model on Ollama.',
    useWhen: 'You need text written, summarised, classified or reasoned about.',
    why: 'A call takes seconds instead of milliseconds, so a modest number of requests uses every slot. It is usually what limits an AI system.' },
  { kind: 'embedder', name: 'Embedding model', icon: 'Binary', capacity: 16, ms: 40, queue: 128,
    hint: 'Turns text into vectors for search',
    what: 'A model that turns text into a list of numbers that captures its meaning.',
    example: 'BGE-M3 or OpenAI text-embedding-3.',
    useWhen: 'You want to search by meaning, before storing or querying a vector database.',
    why: 'Every search needs one call here first, so its delay is added to every answer.' },
  { kind: 'reranker', name: 'Reranker', icon: 'ArrowDownWideNarrow', capacity: 8, ms: 120, queue: 64,
    hint: 'Re-sorts search results by relevance',
    what: 'A model that re-orders search results so the most relevant come first.',
    example: 'Cohere Rerank or a BGE cross-encoder.',
    useWhen: 'Search finds roughly the right documents but in the wrong order.',
    why: 'It reads every candidate against the question, so it is accurate but slow.' },
  { kind: 'tool', name: 'Tool / MCP', icon: 'Wrench', capacity: 16, ms: 300, queue: 64,
    hint: 'An action an agent can call',
    what: 'An action an AI agent can take, such as searching the web or running code.',
    example: 'An MCP server or a web search API.',
    useWhen: 'An agent needs to read or change something outside the model.',
    why: 'A slow or failing tool stalls every agent waiting on it.' },
  { kind: 'guardrail', name: 'Guardrail', icon: 'ShieldCheck', capacity: 32, ms: 30, queue: 128,
    hint: 'Checks what goes into or out of a model',
    what: 'A check on what goes into or comes out of an AI model.',
    example: 'NeMo Guardrails or Llama Guard.',
    useWhen: 'You must block unsafe, private or malformed text.',
    why: 'It sits in the path of every request, so its delay is added to all of them.' },
  { kind: 'memory', name: 'Agent memory', icon: 'MemoryStick', capacity: 32, ms: 5, queue: 256,
    hint: 'Remembers past steps and conversations',
    what: 'Where an agent keeps what it has seen and done, so it can pick up where it left off.',
    example: 'Mem0, or a LangGraph checkpointer.',
    useWhen: 'An agent must remember earlier messages or resume a long job.',
    why: 'It is read and written on every step, so it sees more traffic than the agent does.' },
];

const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
const each = (fn) => KINDS.map(fn).join('');
const cases = each((k) => `    case '${k.kind}':\n`);

function edit(file, ...changes) {
  let text = readFileSync(file, 'utf8');
  for (const [anchor, insert, where = 'before'] of changes) {
    // A moved pin must fail the build here, not ship half a component.
    if (text.split(anchor).length !== 2) throw new Error(`${file}: expected exactly one ${JSON.stringify(anchor)}`);
    text = text.replace(anchor, () => (where === 'before' ? insert + anchor : anchor + insert));
  }
  writeFileSync(file, text);
}

edit('src/sim/types.ts', ["  | 'vectordb'\n", each((k) => `  | '${k.kind}'\n`)]);
edit('src/clipboard.ts', ["  'loadshedder',\n", each((k) => `  '${k.kind}',\n`), 'after']);
edit('src/sim/presets.ts',
  ["    case 'service':\n", each((k) => `    case '${k.kind}':
      return { capacity: ${k.capacity}, serviceMs: ${k.ms}, serviceCv: 0.5, queueLimit: ${k.queue}, hitRate: 0, errorRate: 0, timeoutMs: 0, retries: 0, rps: 0 };\n`)],
  ["  loadshedder: 'Load Shedder',\n", each((k) => `  ${k.kind}: ${q(k.name)},\n`), 'after']);
edit('src/share/wire.ts', // append only: the order is the share-link format
  ["  'loadshedder',\n", each((k) => `  '${k.kind}',\n`), 'after'],
  ["  loadshedder: 'Load Shedder',\n", each((k) => `  ${k.kind}: ${q(k.name)},\n`), 'after'],
  ['  service: [...COMMON, ...CORRECTNESS],\n', each((k) => `  ${k.kind}: [...COMMON, ...CORRECTNESS],\n`)]);
edit('src/components/nodeVisuals.ts',
  ['  FunnelX as icLoadshedder,\n', each((k) => `  ${k.icon},\n`)],
  ['  vectordb: icVectordb,\n', each((k) => `  ${k.kind}: ${k.icon},\n`)],
  ["  vectordb: 'Vector database',\n", each((k) => `  ${k.kind}: ${q(k.name)},\n`)],
  ["  vectordb: 'vectordb',\n", each((k) => `  ${k.kind}: '${k.kind}',\n`)],
  ["  {\n    id: 'compute',\n", `  { id: 'AI', title: 'AI and agents', kinds: [${KINDS.map((k) => q(k.kind)).join(', ')}] },\n`]);
edit('src/components/Palette.tsx', ["  vectordb: 'Similarity", each((k) => `  ${k.kind}: ${q(k.hint)},\n`)]);
edit('src/components/Inspector.tsx',
  ["  service: [\n    'instances',\n", each((k) => `  ${k.kind}: ['instances', 'capacity', 'serviceMs', 'serviceCv', 'queueLimit', 'errorRate', 'timeoutMs', 'retries'],\n`)],
  ["  'transcoder',\n  'edgecompute',\n", each((k) => `  '${k.kind}',\n`)],
  ["  service:\n    'The workhorse", each((k) => `  ${k.kind}: ${q(k.why)},\n`)]);
edit('src/components/Canvas.tsx', ["    case 'service':\n", cases]);
edit('src/content/suggestions.ts', ["    case 'service':\n", cases]);
edit('src/learn/bottleneck.ts', ["  'service',\n  'worker',\n", each((k) => `  '${k.kind}',\n`)]);
edit('src/content/glossary.ts', ["  {\n    id: 'vectordb',\n", each((k) => `  {
    id: '${k.kind}', term: ${q(k.name)}, short: ${q(k.hint)}, why: ${q(k.why)}, category: 'component',
    intro: { what: ${q(k.what)}, example: ${q(k.example)}, useWhen: ${q(k.useWhen)} },
  },\n`)]);
