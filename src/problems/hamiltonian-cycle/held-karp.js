// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, label, labels } from '../vertex-cover/graph-sets.js';
import { cycleEdges } from './cycle.js';

export const meta = { id: 'held-karp', name: 'Dynamic programming over subsets', exact: true, maxN: 16 };

export const pseudocode = [
  'reach[{first}][first] ← true',
  'for each set S containing first, in order of size:',
  '    for each v in S other than first:',
  '        reach[S][v] ← some neighbour w of v has reach[S − v][w]',
  'if reach[all][v] for some neighbour v of first: walk back to build the cycle',
  'else: no cycle exists',
];

/**
 * reach[S][v]: is there a path that starts at the first vertex, visits
 * exactly the vertices in S, and ends at v? n·2ⁿ entries, each checked
 * against at most n neighbours.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  if (n > meta.maxN) return { error: `Dynamic programming is limited to ${meta.maxN} vertices (${n} given), since it needs n·2ⁿ table entries.` };
  const trace = createTrace(1500);
  if (n < 3) return result(graph, trace, [], 0, n === 0 ? 'The graph is empty.' : 'A cycle needs at least three vertices.');
  const nb = neighbours(graph).map((s) => [...s]);
  const full = (1 << n) - 1;
  // reach[S] is a bitmask of the end vertices v with reach[S][v] true. Only sets containing vertex 0 are used.
  const reach = new Int32Array(1 << n);
  reach[1] = 1;
  let checks = 0;
  const bySize = Array.from({ length: n + 1 }, () => []);
  for (let S = 1; S <= full; S += 2) bySize[popcount(S)].push(S);
  trace.push({ line: 1, current: 0, nodeLabel: { 0: '1 set' }, note: `Start: the path that is just ${label(graph, 0)}.` });
  for (let k = 2; k <= n; k++) {
    const ends = new Array(n).fill(0);
    for (const S of bySize[k]) {
      let r = 0;
      for (let v = 1; v < n; v++) {
        if (!((S >> v) & 1)) continue;
        const prev = reach[S & ~(1 << v)];
        for (const w of nb[v]) {
          checks++;
          if ((prev >> w) & 1) {
            r |= 1 << v;
            ends[v]++;
            break;
          }
        }
      }
      reach[S] = r;
    }
    const live = ends.map((c, v) => [v, c]).filter(([, c]) => c > 0);
    trace.push({
      line: 4,
      nodeClass: Object.fromEntries(live.map(([v]) => [v, 'accent'])),
      nodeLabel: Object.fromEntries(live.map(([v, c]) => [v, `${c} set${c === 1 ? '' : 's'}`])),
      current: 0,
      vars: { size: k, checks },
      note: live.length ? `Paths through ${k} vertices can end at ${labels(graph, live.map(([v]) => v))}. Numbers show how many sets allow it.` : `No path from ${label(graph, 0)} covers ${k} vertices.`,
    });
  }
  const last = nb[0].find((v) => (reach[full] >> v) & 1);
  if (last === undefined) return result(graph, trace, [], checks, `No path through all ${n} vertices ends next to ${label(graph, 0)}: no Hamiltonian cycle exists.`);
  // Walk back: from (full, last), find a neighbour w with reach[S − v][w].
  const cycle = [];
  let S = full;
  let v = last;
  while (v !== 0) {
    cycle.push(v);
    const prev = S & ~(1 << v);
    const w = nb[v].find((x) => (reach[prev] >> x) & 1);
    S = prev;
    v = w;
  }
  cycle.push(0);
  cycle.reverse();
  return result(graph, trace, cycle, checks, `A path through every vertex ends at ${label(graph, last)}, next to ${label(graph, 0)}. Walking back through the table gives the cycle.`);
}

function result(graph, trace, cycle, checks, note) {
  const found = cycle.length > 0;
  return {
    cycle,
    found,
    summary: { 'Cycle found': found ? 'yes' : 'no', 'Table checks': checks },
    stats: { checks },
    trace: trace.finish({ line: found ? 5 : 6, pathEdges: cycleEdges(graph, cycle), nodeClass: Object.fromEntries(cycle.map((v) => [v, 'chosen'])), order: found ? cycle : undefined, vars: { checks }, note }),
  };
}

function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}
