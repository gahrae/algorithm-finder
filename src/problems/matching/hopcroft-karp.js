// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { label, undirectedAdjacency, bipartition, notBipartite, matchingView, sideLabels, result } from './common.js';

const pairCount = (mate) => {
  const k = mate.filter((m) => m !== -1).length / 2;
  return `${k} pair${k === 1 ? '' : 's'}`;
};

export const meta = { id: 'hopcroft-karp', name: 'Hopcroft–Karp' };

export const pseudocode = [
  'split the vertices into left and right sides (stop if the graph is not bipartite)',
  'repeat (one phase per round):',
  '    breadth-first search from every free left vertex, alternating unmatched and matched edges, to give each vertex a layer',
  '    if no free right vertex was reached: stop',
  '    for each free left vertex u:',
  '        depth-first search from u, only stepping to the next layer',
  '        if it reaches a free right vertex: flip the edges on that path',
  'return the matched edges',
];

/** Phases of shortest augmenting paths: O(E √V). */
export function solve(graph) {
  const n = graph.nodes.length;
  const part = bipartition(graph);
  if (part.conflict !== undefined) return notBipartite(graph, part.conflict);
  const { side } = part;
  const adj = undirectedAdjacency(graph);
  const mate = new Array(n).fill(-1);
  const trace = createTrace(1500);
  const sides = sideLabels(side);
  const left = [];
  for (let v = 0; v < n; v++) if (side[v] === 0) left.push(v);
  let examined = 0;
  let phases = 0;
  trace.push({ line: 1, ...matchingView(graph, mate), nodeLabel: sides, note: 'The graph is bipartite: L marks the left side, R the right.' });

  const layer = new Array(n).fill(Infinity);
  for (;;) {
    // Layers on left vertices only; a right vertex is passed through to its partner.
    layer.fill(Infinity);
    const queue = [];
    for (const u of left) if (mate[u] === -1) {
      layer[u] = 0;
      queue.push(u);
    }
    let found = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i];
      if (layer[u] >= found) continue;
      for (const a of adj[u]) {
        examined++;
        const w = mate[a.v];
        if (w === -1) found = Math.min(found, layer[u] + 1);
        else if (layer[w] === Infinity) {
          layer[w] = layer[u] + 1;
          queue.push(w);
        }
      }
    }
    const layerLabels = { ...sides };
    for (const u of left) if (layer[u] !== Infinity) layerLabels[u] = `L${layer[u]}`;
    if (found === Infinity) {
      trace.push({ line: 4, ...matchingView(graph, mate), nodeLabel: layerLabels, note: 'The search reached no free right vertex: no augmenting path is left.' });
      break;
    }
    phases++;
    trace.push({
      line: 3,
      frontier: queue.filter((u) => layer[u] === 0),
      ...matchingView(graph, mate),
      nodeLabel: layerLabels,
      note: `Phase ${phases}: shortest augmenting paths have ${2 * found - 1} edge${found === 1 ? '' : 's'}. Labels show each left vertex's layer.`,
    });

    const dfs = (u, path) => {
      for (const a of adj[u]) {
        examined++;
        const w = mate[a.v];
        if (w === -1 ? layer[u] + 1 === found : layer[w] === layer[u] + 1) {
          path.push(a.id);
          if (w === -1 || dfs(w, path)) {
            mate[a.v] = u;
            mate[u] = a.v;
            return true;
          }
          path.pop();
        }
      }
      layer[u] = Infinity; // dead end: never try it again this phase
      return false;
    };
    for (const u of left) {
      if (mate[u] !== -1 || layer[u] !== 0) continue;
      const path = [];
      if (dfs(u, path)) {
        trace.push({
          line: 7,
          current: u,
          ...matchingView(graph, mate, { edgeClass: Object.fromEntries(path.filter((id) => !matchingView(graph, mate).edgeClass[id]).map((id) => [id, 'hot'])) }),
          nodeLabel: layerLabels,
          note: `Path from ${label(graph, u)} with ${path.length} edge${path.length === 1 ? '' : 's'}: flip it. ${pairCount(mate)} now.`,
        });
      }
    }
  }
  const res = result(graph, mate, { examined, phases }, trace, '', 8);
  res.trace.steps[res.trace.steps.length - 1].note = `Done: ${res.size} pairs after ${phases} phase${phases === 1 ? '' : 's'}.`;
  return res;
}
