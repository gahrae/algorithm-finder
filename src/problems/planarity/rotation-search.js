// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { simple, facesOf, facesNeeded, faceEdgeIds, faceText } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'rotation-search', name: 'Try every rotation system' };

export const pseudocode = [
  'a rotation system fixes, at every vertex, the cyclic order of its edges',
  'f ← E − V + 2 per connected piece: the faces a planar drawing must have',
  'for every rotation system (each vertex: (degree − 1)! choices):',
  '    trace its faces: arrive along an edge, leave by the next edge in the order',
  '    if there are f faces: the graph is planar, and these faces are a drawing',
  'if none has f faces: the graph is not planar',
];

const LIMIT = 200000;

const factorial = (k) => (k <= 1 ? 1 : k * factorial(k - 1));

/** Every cyclic order of a list (the first element stays first). */
function cyclicOrders(list) {
  if (list.length <= 2) return [list.slice()];
  const [first, ...rest] = list;
  const out = [];
  const perm = (arr, k) => {
    if (k === arr.length) return out.push([first, ...arr]);
    for (let i = k; i < arr.length; i++) {
      [arr[k], arr[i]] = [arr[i], arr[k]];
      perm(arr, k + 1);
      [arr[k], arr[i]] = [arr[i], arr[k]];
    }
  };
  perm(rest.slice(), 0);
  return out;
}

/**
 * Exhaustive search over combinatorial embeddings. A rotation system defines
 * an embedding on some surface, and Euler's formula says it is a plane one
 * exactly when it has E − V + 2 faces per connected piece. Exponential, so
 * it refuses graphs with more than 200,000 rotation systems.
 */
export function solve(graph) {
  const G = simple(graph);
  const trace = createTrace(1500);
  const total = G.adj.reduce((t, s) => t * factorial(Math.max(s.size - 1, 0)), 1);
  if (total > LIMIT) return { error: `${total.toLocaleString()} rotation systems to try; this brute-force method stops at ${LIMIT.toLocaleString()}.` };
  const choices = G.adj.map((s) => cyclicOrders([...s]));
  const need = facesNeeded(G);
  trace.push({ line: 1, note: `Vertex orders to choose: ${G.adj.map((s) => `${factorial(Math.max(s.size - 1, 0))}`).join(' × ')} = ${total.toLocaleString()} rotation systems.` });
  trace.push({ line: 2, vars: { 'faces needed': need }, note: `A planar drawing of this graph has ${need} faces.` });
  const pick = new Array(G.n).fill(0);
  let tried = 0;
  let best = -1;
  for (;;) {
    tried++;
    const rot = pick.map((k, v) => choices[v][k]);
    const faces = facesOf(rot);
    if (faces.length > best) {
      best = faces.length;
      trace.push({ line: 4, edgeClass: Object.fromEntries(faceEdgeIds(G, faces[0] ?? []).map((i) => [i, 'accent'])), vars: { tried, faces: faces.length, needed: need }, note: `Rotation system ${tried.toLocaleString()}: ${faces.length} faces, the most so far (need ${need}).` });
    }
    if (faces.length === need) {
      const colours = {};
      faces.forEach((f, k) => faceEdgeIds(G, f).forEach((i) => (colours[i] ??= k)));
      return {
        planar: true,
        faces,
        summary: { Answer: 'Planar', Faces: faces.length, 'Rotation systems tried': tried },
        trace: trace.finish({ line: 5, edgeColors: graph.edges.map((_, i) => colours[i] ?? -1), note: `Planar. Faces: ${faces.map((f) => faceText(graph, f)).join(', ')}.` }),
      };
    }
    let v = 0;
    while (v < G.n && ++pick[v] === choices[v].length) pick[v++] = 0;
    if (v === G.n) break;
  }
  return {
    planar: false,
    summary: { Answer: 'Not planar', Faces: '–', 'Rotation systems tried': tried },
    trace: trace.finish({ line: 6, note: `All ${tried.toLocaleString()} rotation systems tried; the most faces any of them has is ${best}, fewer than the ${need} a planar drawing needs. Not planar.` }),
  };
}
