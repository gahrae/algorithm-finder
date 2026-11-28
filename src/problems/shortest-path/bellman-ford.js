// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { arcs, pathTo } from './graph.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'bellman-ford',
  name: 'Bellman–Ford',
  weights: 'any, including negative; detects negative cycles',
};

export const pseudocode = [
  'dist[s] ← 0; every other dist ← ∞',
  'repeat V − 1 times:',
  '    for every edge u → v with weight w:',
  '        if dist[u] + w < dist[v]:',
  '            dist[v] ← dist[u] + w; prev[v] ← u',
  '    if nothing changed this round: stop early',
  'for every edge u → v: if dist[u] + w < dist[v]: report a negative cycle',
  'return dist, prev',
];

/** Relax every edge, V−1 times. O(VE). */
export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const all = arcs(graph);
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1);
  const trace = createTrace(1500);
  let relaxations = 0;
  let rounds = 0;

  dist[s] = 0;
  trace.push({ line: 1, frontier: [s], dist: [...dist], note: `Start at ${label(graph, s)}.` });

  for (let round = 1; round < n; round++) {
    rounds = round;
    let changed = false;
    for (const a of all) {
      relaxations++;
      if (dist[a.u] !== Infinity && dist[a.u] + a.w < dist[a.v]) {
        dist[a.v] = dist[a.u] + a.w;
        prev[a.v] = a.u;
        prevEdge[a.v] = a.id;
        changed = true;
        trace.push({
          line: 5,
          current: a.u,
          edge: a.id,
          dist: [...dist],
          prev: [...prevEdge],
          vars: { round },
          note: `Round ${round}: ${label(graph, a.v)} improves to ${dist[a.v]} via ${label(graph, a.u)}.`,
        });
      }
    }
    if (!changed) {
      trace.push({ line: 6, dist: [...dist], prev: [...prevEdge], vars: { round }, note: `Round ${round} changed nothing, so every distance is final.` });
      break;
    }
  }

  let cycleEdge = null;
  for (const a of all) {
    if (dist[a.u] !== Infinity && dist[a.u] + a.w < dist[a.v]) {
      cycleEdge = a;
      break;
    }
  }
  if (cycleEdge) {
    const cycle = findCycle(prev, cycleEdge.v, n);
    const result = trace.finish({
      line: 7,
      edge: cycleEdge.id,
      dist: [...dist],
      prev: [...prevEdge],
      cycle,
      note: `Edge ${label(graph, cycleEdge.u)} → ${label(graph, cycleEdge.v)} can still be relaxed after V−1 rounds: there is a negative cycle reachable from the start, so "shortest" is undefined.`,
    });
    return { dist, prev, path: [], distance: -Infinity, negativeCycle: cycle, trace: result, stats: { rounds, relaxations } };
  }

  const path = pathTo(prev, s, t);
  const result = trace.finish({
    line: 8,
    dist: [...dist],
    prev: [...prevEdge],
    path,
    note: path.length ? `Distance to ${label(graph, t)}: ${dist[t]}, after ${rounds} round${rounds === 1 ? '' : 's'}.` : `${label(graph, t)} cannot be reached.`,
  });
  return { dist, prev, path, distance: dist[t], trace: result, stats: { rounds, relaxations } };
}

/** Walk prev n times to be sure we are inside the cycle, then collect it. */
function findCycle(prev, start, n) {
  let v = start;
  for (let i = 0; i < n; i++) v = prev[v];
  const cycle = [v];
  for (let u = prev[v]; u !== v && u !== -1; u = prev[u]) cycle.push(u);
  return cycle.reverse();
}

function label(graph, v) {
  return graph.nodes[v].label ?? String(v);
}
