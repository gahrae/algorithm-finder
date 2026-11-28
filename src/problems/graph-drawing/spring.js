// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { summary, fit, unstack, simpleEdges } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'spring', name: "Eades's spring embedder" };

export const pseudocode = [
  'start from the current drawing (1 unit = 100 pixels)',
  'repeat 100 times:',
  '    for each edge: pull its ends together with force 2·log(d / 1)',
  '        (a spring of natural length 1: it pushes if shorter, pulls if longer)',
  '    for each pair of vertices with no edge: push apart with force 1 / d²',
  '    move every vertex by 0.1 × the total force on it',
  'scale the result to fit the drawing area',
];

const C1 = 2;
const C2 = 1;
const C3 = 1;
const C4 = 0.1;
const ROUNDS = 100;

/** Eades (1984): logarithmic springs on edges, inverse-square repulsion between non-neighbours. */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const edges = simpleEdges(graph);
  const adjacent = new Set(edges.map(([u, v]) => `${u},${v}`));
  const near = (u, v) => adjacent.has(`${u},${v}`) || adjacent.has(`${v},${u}`);
  let pos = unstack(graph.nodes).map((p) => ({ x: p.x / 100, y: p.y / 100 }));
  const show = () => fit(pos);
  trace.push({ line: 1, positions: show(), note: 'Start from the drawing as it is.' });
  let moved = 0;
  for (let round = 1; round <= ROUNDS; round++) {
    const force = pos.map(() => ({ x: 0, y: 0 }));
    for (const [u, v] of edges) {
      const dx = pos[v].x - pos[u].x;
      const dy = pos[v].y - pos[u].y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const f = C1 * Math.log(d / C2);
      force[u].x += (f * dx) / d;
      force[u].y += (f * dy) / d;
      force[v].x -= (f * dx) / d;
      force[v].y -= (f * dy) / d;
    }
    for (let u = 0; u < n; u++)
      for (let v = u + 1; v < n; v++) {
        if (near(u, v)) continue;
        const dx = pos[v].x - pos[u].x;
        const dy = pos[v].y - pos[u].y;
        const d = Math.max(Math.hypot(dx, dy), 0.01);
        const f = C3 / (d * d);
        force[u].x -= (f * dx) / d;
        force[u].y -= (f * dy) / d;
        force[v].x += (f * dx) / d;
        force[v].y += (f * dy) / d;
      }
    moved = 0;
    pos = pos.map((p, i) => {
      moved = Math.max(moved, Math.hypot(force[i].x, force[i].y) * C4);
      return { x: p.x + C4 * force[i].x, y: p.y + C4 * force[i].y };
    });
    if (round <= 10 || round % 5 === 0) trace.push({ line: 6, positions: show(), vars: { round, 'largest move (units)': Math.round(moved * 1000) / 1000 }, note: `Round ${round}: the largest move was ${Math.round(moved * 100)} pixels before scaling.` });
  }
  const final = show();
  const s = summary(graph, final, { Iterations: ROUNDS });
  return { positions: final, summary: s, trace: trace.finish({ line: 7, positions: final, note: `After ${ROUNDS} rounds: ${s.Crossings} crossing${s.Crossings === 1 ? '' : 's'}, edge length spread ${s['Edge length spread (%)']}%.` }) };
}
