// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { pruneTrees, removedLook, label, DIRECTED_ERROR } from './common.js';

export const meta = { id: 'greedy-degree', name: 'Feedback vertices: greedy, highest degree first' };

export const pseudocode = [
  'repeat:',
  '    remove every vertex with at most one edge left (it is on no cycle), until none remain',
  '    if no vertices are left: stop',
  '    put a vertex with the most remaining edges in the answer, and delete it',
  'return the answer',
];

/** A simple heuristic for the feedback vertex set. No guarantee. O(V · E). */
export function solve(graph) {
  if (graph.directed) return { error: DIRECTED_ERROR };
  const trace = createTrace(1500);
  const chosen = [];
  let alive = new Set(graph.nodes.map((_, v) => v));
  for (;;) {
    alive = pruneTrees(graph, alive);
    const gone = graph.nodes.map((_, v) => v).filter((v) => !alive.has(v) && !chosen.includes(v));
    trace.push({ line: 2, ...removedLook(graph, chosen), nodeClass: { ...Object.fromEntries(gone.map((v) => [v, 'muted'])), ...removedLook(graph, chosen).nodeClass }, note: alive.size ? `${alive.size} vertices still lie on cycles.` : 'Nothing left on a cycle.' });
    if (!alive.size) break;
    let best = -1;
    let bestDeg = -1;
    const deg = new Map([...alive].map((v) => [v, 0]));
    for (const e of graph.edges) {
      if (!alive.has(e.u) || !alive.has(e.v)) continue;
      deg.set(e.u, deg.get(e.u) + 1);
      deg.set(e.v, deg.get(e.v) + 1);
    }
    for (const [v, d] of deg) if (d > bestDeg || (d === bestDeg && v < best)) {
      best = v;
      bestDeg = d;
    }
    chosen.push(best);
    alive.delete(best);
    trace.push({ line: 4, current: best, ...removedLook(graph, chosen), vars: { removed: chosen.length }, note: `Remove ${label(graph, best)}, which has ${bestDeg} edges left.` });
  }
  return {
    removedVertices: chosen,
    summary: { 'Vertices removed': chosen.length },
    trace: trace.finish({ line: 5, ...removedLook(graph, chosen), note: `Removed ${chosen.length} vertex${chosen.length === 1 ? '' : 'es'}: ${chosen.map((v) => label(graph, v)).join(', ') || 'none'}.` }),
  };
}
