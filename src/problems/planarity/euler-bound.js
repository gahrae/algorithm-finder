// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { simple, label } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'euler-bound', name: "Edge count test (Euler's formula)" };

export const pseudocode = [
  'drop loops and repeated edges; v ← vertices, e ← edges',
  'if v ≥ 3 and e > 3v − 6: answer "not planar" (certain)',
  'if the graph has no triangle, v ≥ 3 and e > 2v − 4: answer "not planar" (certain)',
  'otherwise: answer "can\'t tell" (planar graphs pass, but so do many others)',
];

/** A one-sided test: a planar simple graph with v ≥ 3 has at most 3v − 6 edges. O(V + E), plus O(V·E) for the triangle check. */
export function solve(graph) {
  const G = simple(graph);
  const v = G.n;
  const e = G.edges.length;
  const trace = createTrace(1500);
  trace.push({ line: 1, note: `${v} vertices and ${e} edges (after dropping loops and repeats).` });
  const done = (planar, line, note, extra = {}) => ({
    planar,
    summary: { Answer: planar === false ? 'Not planar' : "Can't tell", Edges: e, 'Limit 3v − 6': v >= 3 ? 3 * v - 6 : '–', ...extra },
    trace: trace.finish({ line, note, ...extra.step }),
  });
  if (v >= 3 && e > 3 * v - 6) {
    return done(false, 2, `${e} edges is more than 3v − 6 = ${3 * v - 6}, so the graph cannot be planar.`);
  }
  trace.push({ line: 2, note: v >= 3 ? `${e} ≤ 3v − 6 = ${3 * v - 6}: the first test passes.` : 'Fewer than 3 vertices: always planar.' });
  if (v < 3) return { planar: true, summary: { Answer: 'Planar', Edges: e, 'Limit 3v − 6': '–' }, trace: trace.finish({ line: 4, note: 'A graph with at most 2 vertices is planar.' }) };
  let triangle = null;
  for (const [a, b] of G.edges) {
    for (const c of G.adj[a]) if (c !== b && G.adj[b].has(c)) {
      triangle = [a, b, c];
      break;
    }
    if (triangle) break;
  }
  if (triangle) {
    const ids = [];
    graph.edges.forEach((ed, i) => {
      if (triangle.includes(ed.u) && triangle.includes(ed.v) && ed.u !== ed.v) ids.push(i);
    });
    trace.push({ line: 3, edgeClass: Object.fromEntries(ids.map((i) => [i, 'accent'])), note: `${triangle.map((x) => label(graph, x)).join(', ')} form a triangle, so the stronger test for triangle-free graphs does not apply.` });
  } else if (e > 2 * v - 4) {
    return done(false, 3, `No triangles, and ${e} edges is more than 2v − 4 = ${2 * v - 4}, so the graph cannot be planar.`);
  } else trace.push({ line: 3, note: `No triangles, but ${e} ≤ 2v − 4 = ${2 * v - 4}.` });
  return done(null, 4, 'Both counts are within the limits. That is true of every planar graph, but also of many that are not planar, so this test cannot decide.');
}
