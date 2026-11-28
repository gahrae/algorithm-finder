// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { residual, room, push, flowLabels, flowClasses, finalStep, pathText, refusal, label } from './flow.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'dinic', name: "Dinitz's algorithm (blocking flows)" };

export const pseudocode = [
  'start with zero flow on every edge',
  'repeat (one phase):',
  '    breadth-first search from s: level[v] ← fewest arcs with room from s to v',
  '    if t has no level: stop',
  '    keep only arcs that go from one level to the next',
  '    repeatedly find a path s → t in those arcs, skipping dead ends for good,',
  '        and push its bottleneck, until no path is left (a blocking flow)',
  'return the flow; the vertices still reachable from s give a minimum cut',
];

export function solve(graph, s, t) {
  const bad = refusal(graph);
  if (bad) return { error: bad };
  const R = residual(graph);
  const trace = createTrace(1500);
  let arcsScanned = 0;
  let value = 0;
  let paths = 0;
  let phases = 0;
  trace.push({ line: 1, edgeLabel: flowLabels(graph, R), note: 'All flows start at 0. Labels show flow/capacity.' });
  for (;;) {
    const level = new Array(R.n).fill(-1);
    level[s] = 0;
    const queue = [s];
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const a of R.adj[u]) {
        arcsScanned++;
        if (room(a) > 0 && level[a.to] < 0) {
          level[a.to] = level[u] + 1;
          queue.push(a.to);
        }
      }
    }
    const levels = Object.fromEntries(level.map((d, v) => [v, d < 0 ? '' : `level ${d}`]));
    if (level[t] < 0) {
      trace.push({ line: 4, nodeLabel: levels, edgeLabel: flowLabels(graph, R), edgeClass: flowClasses(graph, R), note: `${label(graph, t)} cannot be reached any more, so the flow is maximum.` });
      break;
    }
    phases++;
    const layered = {};
    for (const a of R.arcs) if (room(a) > 0 && level[a.to] === level[a.from] + 1) layered[a.edge] = 'accent';
    trace.push({ line: 5, nodeLabel: levels, edgeClass: layered, edgeLabel: flowLabels(graph, R), vars: { phase: phases }, note: `Phase ${phases}: ${label(graph, t)} is at level ${level[t]}. Only arcs from one level to the next are used in this phase.` });
    const next = new Array(R.n).fill(0); // per-vertex pointer: arcs before it are useless this phase
    for (;;) {
      // Walk forward along level arcs, retreating from dead ends.
      const stack = [];
      let u = s;
      while (u !== t) {
        const list = R.adj[u];
        let moved = false;
        while (next[u] < list.length) {
          const a = list[next[u]];
          arcsScanned++;
          if (room(a) > 0 && level[a.to] === level[u] + 1) {
            stack.push(a);
            u = a.to;
            moved = true;
            break;
          }
          next[u]++;
        }
        if (moved) continue;
        if (u === s) break; // nothing left from s: the blocking flow is complete
        level[u] = -1; // dead end: never enter u again this phase
        const back = stack.pop();
        u = back.from;
        next[u]++;
      }
      if (u !== t) break;
      const b = Math.min(...stack.map(room));
      for (const a of stack) push(a, b);
      value += b;
      paths++;
      trace.push({ line: 7, pathEdges: stack.map((a) => a.edge), nodeLabel: levels, edgeLabel: flowLabels(graph, R), edgeClass: flowClasses(graph, R), vars: { phase: phases, path: paths, flow: value }, note: `Pushed ${b} along ${pathText(graph, s, stack)}. Flow is now ${value}.` });
    }
  }
  const fin = finalStep(graph, R, 8, value);
  return {
    value,
    flows: graph.edges.map((_, i) => R.arcs[2 * i].flow),
    cutSide: fin.side,
    cutEdges: fin.cut,
    summary: { 'Max flow': value, 'Augmenting paths': paths, Phases: phases, 'Arcs scanned': arcsScanned },
    trace: trace.finish(fin.step),
  };
}
