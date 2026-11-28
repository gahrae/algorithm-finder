// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { neighbours, components, label } from './common.js';
import { maxFlow } from './unit-flow.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'flow-vertex', name: 'Vertex connectivity by maximum flow' };

export const pseudocode = [
  'if the graph is not connected: the vertex connectivity is 0',
  'if every pair of vertices is adjacent: it is V − 1',
  'split each vertex x into x_in → x_out with capacity 1',
  'for every pair u, v that is not adjacent:',
  '    k ← maximum flow from u_out to v_in (the most u–v paths sharing no vertex)',
  '    remember the smallest k; its cut arcs x_in → x_out name the vertices to remove',
  'return the smallest k',
];

/** Split graph: vertex x becomes 2x (in) and 2x + 1 (out). */
function split(graph, n) {
  const edges = [];
  for (let x = 0; x < n; x++) edges.push({ u: 2 * x, v: 2 * x + 1, w: 1 });
  const big = n + 1;
  for (const e of graph.edges) {
    if (e.u === e.v) continue;
    edges.push({ u: 2 * e.u + 1, v: 2 * e.v, w: big });
    edges.push({ u: 2 * e.v + 1, v: 2 * e.u, w: big });
  }
  return { nodes: Array.from({ length: 2 * n }, () => ({})), edges, directed: true };
}

/**
 * The vertex version of Menger's theorem: the fewest vertices separating two
 * non-adjacent vertices equals the most paths between them that share no
 * other vertex. Splitting each vertex turns that into an edge flow.
 */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const adj = neighbours(graph);
  const count = { edges: 0 };
  const done = (k, cut, runs, note) => ({
    vertexConnectivity: k,
    minVertexCut: cut,
    summary: { 'Vertex connectivity': k, 'Flow runs': runs, 'Edges examined': count.edges },
    trace: trace.finish({ line: 7, nodeClass: Object.fromEntries(cut.map((x) => [x, 'bad'])), note }),
  });
  if (n < 2) {
    trace.push({ line: 1, note: 'Fewer than two vertices.' });
    return done(0, [], 0, 'Vertex connectivity 0.');
  }
  if (components(adj, new Set(), new Set(), count) > 1) {
    trace.push({ line: 1, note: 'The graph is already in more than one piece.' });
    return done(0, [], 0, 'Vertex connectivity 0: nothing needs removing.');
  }
  const near = Array.from({ length: n }, () => new Set());
  for (const e of graph.edges) if (e.u !== e.v) {
    near[e.u].add(e.v);
    near[e.v].add(e.u);
  }
  const pairs = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (!near[u].has(v)) pairs.push([u, v]);
  if (!pairs.length) {
    trace.push({ line: 2, note: 'Every pair of vertices is joined by an edge, so no set of vertices can separate two that remain.' });
    return done(n - 1, [], 0, `Complete graph: vertex connectivity is V − 1 = ${n - 1} by convention; removing vertices never disconnects it.`);
  }
  const H = split(graph, n);
  let best = Infinity;
  let bestCut = [];
  trace.push({ line: 3, note: `Each vertex becomes an in-copy and an out-copy joined by capacity 1, so a path can pass through it only once. ${pairs.length} non-adjacent pairs to try.` });
  for (const [u, v] of pairs) {
    const res = maxFlow(H, 2 * u + 1, 2 * v, best);
    count.edges += res.scanned;
    const improved = res.value < best;
    if (improved) {
      best = res.value;
      const S = new Set(res.side);
      bestCut = [];
      for (let x = 0; x < n; x++) if (S.has(2 * x) && !S.has(2 * x + 1)) bestCut.push(x);
    }
    trace.push({
      line: improved ? 6 : 5,
      nodeClass: { ...Object.fromEntries(bestCut.map((x) => [x, 'bad'])), [u]: 'good', [v]: 'good' },
      vars: { pair: `${label(graph, u)}, ${label(graph, v)}`, flow: res.value, best },
      note: improved
        ? `${label(graph, u)} and ${label(graph, v)}: ${res.value} paths sharing no vertex. Removing ${bestCut.map((x) => label(graph, x)).join(', ')} separates them; the smallest so far.`
        : `${label(graph, u)} and ${label(graph, v)}: at least ${res.value} such paths, no improvement.`,
    });
  }
  return done(best, bestCut, pairs.length, `Vertex connectivity ${best}: removing ${bestCut.map((x) => label(graph, x)).join(', ')} (red) disconnects the graph.`);
}
