// Finds the load at which the design starts failing requests: double the traffic
// until it breaks, then bisect. Every step is a real run of Breakscale's engine.
import { runDesign } from '../mcp/src/run';
import type { Topology } from '../src/sim/types';

const FAIL_RATE = 0.01;
const MAX_RPS = 5000; // the simulator's own slider limit
const BISECT_STEPS = 5;
const scope = self as unknown as {
  postMessage: (msg: object) => void;
  onmessage: ((e: MessageEvent<Topology>) => void) | null;
};

scope.onmessage = ({ data: topology }) => {
  const total = topology.nodes.reduce((s, n) => s + (n.kind === 'client' ? n.config.rps : 0), 0);
  if (!(total > 0)) return scope.postMessage({ type: 'hld:verdict', failed: true });

  const runAt = (rps: number) => {
    scope.postMessage({ type: 'hld:stress-progress', rps: Math.round(rps) });
    const scaled: Topology = {
      ...topology,
      faults: undefined, // load only: a saved fault would be blamed on traffic
      nodes: topology.nodes.map((n) =>
        n.kind === 'client' ? { ...n, config: { ...n.config, rps: (n.config.rps * rps) / total } } : n,
      ),
    };
    const { snapshot } = runDesign(scaled, { seconds: 15, seed: 1, budgetMs: 4000 });
    return { rps, snapshot, broke: snapshot.system.errorRate > FAIL_RATE };
  };

  let holds = 0;
  let rps = 10;
  let broken = runAt(rps);
  while (!broken.broke && rps < MAX_RPS) {
    holds = rps;
    rps = Math.min(MAX_RPS, rps * 2);
    broken = runAt(rps);
  }
  if (!broken.broke) return scope.postMessage({ type: 'hld:verdict', holds: MAX_RPS });

  for (let i = 0; i < BISECT_STEPS; i++) {
    const mid = runAt((holds + broken.rps) / 2);
    if (mid.broke) broken = mid;
    else holds = mid.rps;
  }

  // A part that calls others holds a slot while it waits, which utilization
  // leaves out, so a full API can read 5% busy. Rank by slots in use instead.
  const stats = broken.snapshot.nodes;
  const ranked = topology.nodes
    .filter((n) => n.kind !== 'client' && stats[n.id])
    .map((n) => {
      const { utilization, inFlight, waitingOnDownstream, instances } = stats[n.id]!;
      const slots = n.config.capacity * Math.max(1, Math.floor(instances ?? n.config.instances ?? 1));
      // A lambda's utilization already counts its waits.
      const held =
        waitingOnDownstream === undefined || n.kind === 'lambda' || !(slots > 0)
          ? 0
          : (inFlight + waitingOnDownstream) / slots;
      return { label: n.label, busy: Math.min(1, Math.max(utilization, held)), waiting: held > utilization * 1.5 };
    })
    .sort((a, b) => b.busy - a.busy);
  // When a caller and the part it waits on are both full, the part is the cause.
  const culprit = ranked.find((r) => r.busy >= 0.95 && !r.waiting) ?? ranked[0];
  scope.postMessage({
    type: 'hld:verdict',
    holds: Math.floor(holds),
    breaksAt: Math.ceil(broken.rps),
    culprit: culprit?.label ?? null,
    busy: culprit?.busy ?? 0,
    waiting: culprit?.waiting ?? false,
  });
};
