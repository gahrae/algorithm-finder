// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { summary, unstack, simpleEdges, W, H } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'fruchterman-reingold', name: 'Fruchterman–Reingold' };

export const pseudocode = [
  'k ← √(area / n), the ideal distance; t ← width / 10, the temperature',
  'repeat 50 times:',
  '    every pair of vertices pushes apart with force k² / d',
  '    every edge pulls its ends together with force d² / k',
  '    move each vertex along its total force, but by at most t',
  '    keep every vertex inside the frame',
  '    lower t a little (it reaches 0 at the end)',
  'return the positions',
];

const ROUNDS = 50;
const MARGIN = 30;

/** Fruchterman and Reingold (1991): repulsion between all pairs, attraction along edges, cooling. */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const edges = simpleEdges(graph);
  const fw = W - 2 * MARGIN;
  const fh = H - 2 * MARGIN;
  const k = Math.sqrt((fw * fh) / Math.max(n, 1));
  const t0 = fw / 10;
  let pos = unstack(graph.nodes).map((p) => ({ x: p.x, y: p.y }));
  const snap = () => pos.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
  trace.push({ line: 1, positions: snap(), vars: { k: Math.round(k), t: Math.round(t0) }, note: `Ideal distance k = ${Math.round(k)} pixels; start temperature ${Math.round(t0)} pixels.` });
  for (let round = 1; round <= ROUNDS; round++) {
    const t = t0 * (1 - (round - 1) / ROUNDS);
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let u = 0; u < n; u++)
      for (let v = u + 1; v < n; v++) {
        let dx = pos[u].x - pos[v].x;
        let dy = pos[u].y - pos[v].y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          dx = 0.01;
          dy = 0;
          d = 0.01;
        }
        const f = (k * k) / d;
        disp[u].x += (dx / d) * f;
        disp[u].y += (dy / d) * f;
        disp[v].x -= (dx / d) * f;
        disp[v].y -= (dy / d) * f;
      }
    for (const [u, v] of edges) {
      const dx = pos[u].x - pos[v].x;
      const dy = pos[u].y - pos[v].y;
      const d = Math.hypot(dx, dy) || 0.01;
      const f = (d * d) / k;
      disp[u].x -= (dx / d) * f;
      disp[u].y -= (dy / d) * f;
      disp[v].x += (dx / d) * f;
      disp[v].y += (dy / d) * f;
    }
    pos = pos.map((p, i) => {
      const len = Math.hypot(disp[i].x, disp[i].y);
      const step = len > 0 ? Math.min(len, t) / len : 0;
      return {
        x: Math.min(W - MARGIN, Math.max(MARGIN, p.x + disp[i].x * step)),
        y: Math.min(H - MARGIN, Math.max(MARGIN, p.y + disp[i].y * step)),
      };
    });
    trace.push({ line: 7, positions: snap(), vars: { round, t: Math.round(t) }, note: `Round ${round}: no vertex moved more than ${Math.round(t)} pixels.` });
  }
  const final = snap();
  const s = summary(graph, final, { Iterations: ROUNDS });
  return { positions: final, summary: s, trace: trace.finish({ line: 8, positions: final, note: `After ${ROUNDS} rounds: ${s.Crossings} crossing${s.Crossings === 1 ? '' : 's'}, edge length spread ${s['Edge length spread (%)']}%.` }) };
}
