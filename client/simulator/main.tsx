// Runs Breakscale (MIT), restyled by theme.css and build.sh, inside GitReason's HLD tab.
// This folder is copied into a Breakscale checkout by build.sh, hence the ../ imports.
//
// Messages with the parent page (client/src/hld/HldView.jsx), same origin only:
//   out: hld:ready | hld:error { errors } | hld:stress-progress { rps } | hld:verdict { ... }
//   in:  hld:load { repo, design } | hld:stress | hld:reset
// Opened on its own (a share link made inside the simulator), it is plain Breakscale.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { buildTopology } from '../mcp/src/design';

const SESSION_KEY = 'breakscale.session.v1';
const PREFS_KEY = 'breakscale.preferences.v1';
const AI_KINDS = ['agent', 'llm', 'embedder', 'reranker', 'tool', 'guardrail', 'memory'];
const post = (msg: object) => window.parent.postMessage(msg, window.location.origin);

function hash(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// Breakscale restores one session from a fixed key. Give each repo's design its
// own key, so edits survive a reload and repos never overwrite each other. A
// regenerated design hashes differently and starts fresh.
// ponytail: old sessions are never evicted; clear by prefix if storage fills up.
let resetting = false;
function scopeSession(key: string) {
  const { getItem, setItem, removeItem } = Storage.prototype;
  const map = (k: string) => (k === SESSION_KEY ? key : k);
  Storage.prototype.getItem = function (k) { return getItem.call(this, map(k)); };
  Storage.prototype.setItem = function (k, v) {
    if (resetting && k === SESSION_KEY) return; // the app saves on the way out
    setItem.call(this, map(k), v);
  };
  Storage.prototype.removeItem = function (k) { removeItem.call(this, map(k)); };
}

// A model call takes seconds, so the usual 50 req/s and 1s patience would open
// every AI design already failing. Servers in front of models wait on many calls
// at once (async), so give them slots enough that the model is the limit.
type Design = { nodes: { kind: string }[] };
function tuneForAi(design: Design): Design {
  if (!design.nodes.some((n) => AI_KINDS.includes(n.kind))) return design;
  const config: Record<string, object> = { client: { rps: 2, timeoutMs: 30000 }, service: { capacity: 128 } };
  return { ...design, nodes: design.nodes.map((n) => (config[n.kind] ? { ...n, config: config[n.kind] } : n)) };
}

function stress() {
  const raw = localStorage.getItem(SESSION_KEY); // includes the user's edits
  if (!raw) return;
  const worker = new Worker(new URL('./stress.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    post(e.data);
    if (e.data.type === 'hld:verdict') worker.terminate();
  };
  worker.onerror = () => {
    post({ type: 'hld:verdict', failed: true });
    worker.terminate();
  };
  worker.postMessage(JSON.parse(raw).topology);
}

async function mount() {
  const { default: App } = await import('../src/App'); // reads storage as it loads
  await import('./theme.css'); // after the app's own styles
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

if (window.parent === window) {
  void mount();
} else {
  let loaded = false;
  window.addEventListener('message', (e) => {
    if (e.origin !== window.location.origin || e.source !== window.parent) return;
    if (e.data?.type === 'hld:load' && !loaded) {
      const built = buildTopology(tuneForAi(e.data.design));
      if (!built.ok) return post({ type: 'hld:error', errors: built.errors });
      loaded = true;
      scopeSession(`gitreason.hld:${e.data.repo}:${hash(JSON.stringify(e.data.design))}`);
      if (!localStorage.getItem(SESSION_KEY)) {
        const { topology } = built;
        const rps = topology.nodes.reduce((sum, n) => sum + (n.kind === 'client' ? n.config.rps : 0), 0);
        localStorage.setItem(SESSION_KEY, JSON.stringify({ topology, rps, presetId: null }));
      }
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, theme: 'dark' })); // theme.css is dark only
      void mount();
    } else if (e.data?.type === 'hld:stress' && loaded) {
      stress();
    } else if (e.data?.type === 'hld:reset' && loaded) {
      localStorage.removeItem(SESSION_KEY);
      resetting = true;
      window.location.replace(window.location.pathname); // drops any ?example= the app added
    }
  });
  post({ type: 'hld:ready' });
}
