// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { label, undirectedAdjacency, bipartition, notBipartite, matchingView, sideLabels, result } from './common.js';

const pairCount = (mate) => {
  const k = mate.filter((m) => m !== -1).length / 2;
  return `${k} pair${k === 1 ? '' : 's'}`;
};

export const meta = { id: 'augmenting-path', name: 'Augmenting paths (Kuhn)' };

export const pseudocode = [
  'split the vertices into left and right sides (stop if the graph is not bipartite)',
  'for each left vertex u:',
  '    clear the visited marks; try(u)',
  'try(u): for each edge u – v where v is not visited:',
  '    mark v visited',
  '    if v is unmatched, or try(the vertex matched to v) succeeds:',
  '        match u with v; return success',
  '    (after the loop) return failure',
  'return the matched edges',
];

/**
 * One depth-first search per left vertex, each looking for an alternating
 * path to a free right vertex. O(VE) in total.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const part = bipartition(graph);
  if (part.conflict !== undefined) return notBipartite(graph, part.conflict);
  const { side } = part;
  const adj = undirectedAdjacency(graph);
  const mate = new Array(n).fill(-1);
  const trace = createTrace(1500);
  const sides = sideLabels(side);
  let examined = 0;
  let searches = 0;
  trace.push({ line: 1, ...matchingView(graph, mate), nodeLabel: sides, note: 'The graph is bipartite: L marks the left side, R the right.' });

  let visited;
  let pathEdges;
  const tryVertex = (u) => {
    for (const a of adj[u]) {
      examined++;
      if (visited[a.v]) continue;
      visited[a.v] = true;
      pathEdges.push(a.id);
      const hot = Object.fromEntries(pathEdges.map((id) => [id, 'hot']));
      trace.push({ line: 5, current: u, edge: a.id, ...matchingView(graph, mate, { edgeClass: hot }), nodeLabel: sides, note: `From ${label(graph, u)} try ${label(graph, a.v)}${mate[a.v] === -1 ? ', which is free.' : `, matched to ${label(graph, mate[a.v])}; can ${label(graph, mate[a.v])} move?`}` });
      if (mate[a.v] === -1 || tryVertex(mate[a.v])) {
        mate[a.v] = u;
        mate[u] = a.v;
        return true;
      }
      pathEdges.pop();
    }
    return false;
  };

  for (let u = 0; u < n; u++) {
    if (side[u] !== 0 || mate[u] !== -1) continue;
    visited = new Array(n).fill(false);
    pathEdges = [];
    searches++;
    trace.push({ line: 3, current: u, ...matchingView(graph, mate), nodeLabel: sides, note: `Search for an augmenting path from ${label(graph, u)}.` });
    const ok = tryVertex(u);
    trace.push({
      line: ok ? 7 : 8,
      current: u,
      ...matchingView(graph, mate),
      nodeLabel: sides,
      note: ok ? `Found one: flip the edges along it. ${pairCount(mate)} now.` : `No augmenting path from ${label(graph, u)}; it stays unmatched.`,
    });
  }
  const res = result(graph, mate, { examined, searches }, trace, '', 9);
  res.trace.steps[res.trace.steps.length - 1].note = `Done: ${res.size} pairs after ${searches} searches. No augmenting path is left, so the matching is maximum.`;
  return res;
}
