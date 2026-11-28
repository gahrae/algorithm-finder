// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, label } from '../vertex-cover/graph-sets.js';
import { cycleEdges, pathEdges } from './cycle.js';

export const meta = { id: 'warnsdorff', name: "Warnsdorff's rule (no backtracking)", exact: false };

export const pseudocode = [
  'for each start vertex s:',
  '    path ← [s]',
  '    while the last vertex has an unvisited neighbour:',
  '        w ← unvisited neighbour with fewest unvisited neighbours',
  '        add w to path',
  '    if path holds every vertex and its ends are joined: return it',
  'give up: no cycle found (one may still exist)',
];

/**
 * Greedy walk that always moves to the most constrained neighbour, so that
 * hard-to-reach vertices are visited before they are cut off. One walk per
 * start vertex, never undoing a move.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const nb = neighbours(graph).map((s) => [...s].sort((a, b) => a - b));
  const trace = createTrace(1500);
  let moves = 0;
  if (n >= 3) {
    for (let s = 0; s < n; s++) {
      const used = new Array(n).fill(false);
      const path = [s];
      used[s] = true;
      const onward = (v) => nb[v].filter((x) => !used[x]).length;
      trace.push({ line: 2, current: s, nodeClass: { [s]: 'chosen' }, order: [s], vars: { start: label(graph, s), moves }, note: `Walk from ${label(graph, s)}.` });
      for (;;) {
        const last = path[path.length - 1];
        const options = nb[last].filter((x) => !used[x]);
        if (!options.length) break;
        let w = options[0];
        for (const x of options) if (onward(x) < onward(w)) w = x;
        trace.push({
          line: 4,
          current: last,
          pathEdges: pathEdges(graph, path),
          nodeClass: { ...Object.fromEntries(path.map((v) => [v, 'chosen'])), ...Object.fromEntries(options.map((x) => [x, 'accent'])) },
          nodeLabel: Object.fromEntries(options.map((x) => [x, String(onward(x))])),
          order: [...path],
          vars: { start: label(graph, s), visited: path.length, moves },
          note: `From ${label(graph, last)}: ${label(graph, w)} has the fewest onward moves (${onward(w)}).`,
        });
        used[w] = true;
        path.push(w);
        moves++;
      }
      const ok = path.length === n && nb[path[n - 1]].includes(s);
      if (ok) {
        return {
          cycle: path,
          found: true,
          summary: { 'Cycle found': 'yes', 'Starts tried': s + 1, Moves: moves },
          stats: { starts: s + 1, moves },
          trace: trace.finish({ line: 6, pathEdges: cycleEdges(graph, path), nodeClass: Object.fromEntries(path.map((v) => [v, 'chosen'])), order: path, vars: { starts: s + 1, moves }, note: `The walk from ${label(graph, s)} visits every vertex and closes up: a Hamiltonian cycle.` }),
        };
      }
      trace.push({
        line: 6,
        current: path[path.length - 1],
        pathEdges: pathEdges(graph, path),
        nodeClass: Object.fromEntries(path.map((v) => [v, 'chosen'])),
        order: [...path],
        vars: { start: label(graph, s), visited: path.length, moves },
        note: path.length < n ? `Stuck at ${label(graph, path[path.length - 1])} after ${path.length} of ${n} vertices.` : `Every vertex visited, but ${label(graph, path[n - 1])} is not joined to ${label(graph, s)}.`,
      });
    }
  }
  return {
    cycle: [],
    found: false,
    summary: { 'Cycle found': 'no', 'Starts tried': n >= 3 ? n : 0, Moves: moves },
    stats: { starts: n >= 3 ? n : 0, moves },
    trace: trace.finish({ line: 7, vars: { moves }, note: n < 3 ? 'A cycle needs at least three vertices.' : `No walk closed into a cycle from any of the ${n} starts. That does not prove none exists.` }),
  };
}
