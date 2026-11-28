// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { label, undirectedAdjacency, matchingView, result } from './common.js';

const pairCount = (mate) => {
  const k = mate.filter((m) => m !== -1).length / 2;
  return `${k} pair${k === 1 ? '' : 's'}`;
};

export const meta = { id: 'blossom', name: "Edmonds' blossom algorithm" };

export const pseudocode = [
  'M ← empty',
  'for each unmatched vertex r:',
  '    grow a search tree from r: step out along an unmatched edge, back along a matched one',
  '    if an edge joins two "outer" vertices of the tree, it closes an odd cycle (a blossom): shrink the cycle to one vertex and keep searching',
  '    if the tree reaches an unmatched vertex: flip the edges on the path back to r',
  'return M',
];

/**
 * Maximum matching in any graph. Blossoms are shrunk implicitly with a
 * `base` array, as in the common array-based version of Edmonds' method.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const adj = undirectedAdjacency(graph);
  const mate = new Array(n).fill(-1);
  const trace = createTrace(1500);
  let examined = 0;
  let blossoms = 0;
  let searches = 0;
  trace.push({ line: 1, ...matchingView(graph, mate), note: 'Start with no edges matched.' });

  let base, parent, inTree, inBlossom;

  const commonBase = (a, b) => {
    const seen = new Array(n).fill(false);
    for (;;) {
      a = base[a];
      seen[a] = true;
      if (mate[a] === -1) break;
      a = parent[mate[a]];
    }
    for (;;) {
      b = base[b];
      if (seen[b]) return b;
      b = parent[mate[b]];
    }
  };
  const markPath = (v, b, child) => {
    while (base[v] !== b) {
      inBlossom[base[v]] = true;
      inBlossom[base[mate[v]]] = true;
      parent[v] = child;
      child = mate[v];
      v = parent[mate[v]];
    }
  };

  const search = (root) => {
    base = Array.from({ length: n }, (_, i) => i);
    parent = new Array(n).fill(-1);
    inTree = new Array(n).fill(false);
    inTree[root] = true;
    const queue = [root];
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];
      for (const a of adj[v]) {
        examined++;
        const to = a.v;
        if (base[v] === base[to] || mate[v] === to) continue;
        if (to === root || (mate[to] !== -1 && parent[mate[to]] !== -1)) {
          const b = commonBase(v, to);
          inBlossom = new Array(n).fill(false);
          markPath(v, b, to);
          markPath(to, b, v);
          for (let x = 0; x < n; x++) {
            if (inBlossom[base[x]]) {
              base[x] = b;
              if (!inTree[x]) {
                inTree[x] = true;
                queue.push(x);
              }
            }
          }
          const members = [];
          for (let x = 0; x < n; x++) if (base[x] === b) members.push(x);
          blossoms++;
          trace.push({
            line: 4,
            current: v,
            edge: a.id,
            ...matchingView(graph, mate, { nodeClass: Object.fromEntries(members.map((x) => [x, 'bad'])) }),
            nodeLabel: Object.fromEntries(members.map((x) => [x, `in ${label(graph, b)}`])),
            note: `${label(graph, v)} – ${label(graph, to)} closes an odd cycle. Shrink ${members.map((x) => label(graph, x)).join(', ')} into one vertex based at ${label(graph, b)}.`,
          });
        } else if (parent[to] === -1) {
          parent[to] = v;
          if (mate[to] === -1) return to;
          inTree[mate[to]] = true;
          queue.push(mate[to]);
          trace.push({
            line: 3,
            current: v,
            edge: a.id,
            frontier: queue.slice(i + 1),
            ...matchingView(graph, mate),
            note: `Step to ${label(graph, to)}, then back along its matched edge to ${label(graph, mate[to])}.`,
          });
        }
      }
    }
    return -1;
  };

  for (let r = 0; r < n; r++) {
    if (mate[r] !== -1) continue;
    searches++;
    let u = search(r);
    if (u === -1) {
      trace.push({ line: 2, current: r, ...matchingView(graph, mate), note: `No augmenting path from ${label(graph, r)}.` });
      continue;
    }
    const pathVerts = [];
    while (u !== -1) {
      const pv = parent[u];
      const next = mate[pv];
      mate[u] = pv;
      mate[pv] = u;
      pathVerts.push(u, pv);
      u = next;
    }
    trace.push({
      line: 5,
      current: r,
      ...matchingView(graph, mate, { nodeClass: Object.fromEntries(pathVerts.map((x) => [x, 'good'])) }),
      note: `Reached a free vertex from ${label(graph, r)}: flip the path through ${pathVerts.map((x) => label(graph, x)).join(', ')}. ${pairCount(mate)} now.`,
    });
  }
  const res = result(graph, mate, { examined, searches, blossoms }, trace, '', 6);
  res.trace.steps[res.trace.steps.length - 1].note = `Done: ${res.size} pairs, ${blossoms} blossom${blossoms === 1 ? '' : 's'} shrunk along the way.`;
  return res;
}
