// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { summary, W, H } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'circular', name: 'Circular layout' };

export const pseudocode = [
  'r ← radius of the largest circle that fits; n ← number of vertices',
  'for i ← 0 to n − 1:',
  '    put vertex i at angle 2πi / n on the circle',
  'draw every edge as a straight chord',
];

/** Vertices evenly spaced on a circle, in their input order. O(V). */
export function solve(graph) {
  const n = graph.nodes.length;
  const trace = createTrace(1500);
  const r = Math.min(W, H) / 2 - 30;
  const pos = graph.nodes.map((p) => ({ x: p.x, y: p.y }));
  trace.push({ line: 1, positions: pos.map((p) => ({ ...p })), note: `Radius ${r}. Vertices go on the circle in the order they were added.` });
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    pos[i] = { x: Math.round((W / 2 + r * Math.cos(a)) * 10) / 10, y: Math.round((H / 2 + r * Math.sin(a)) * 10) / 10 };
    trace.push({ line: 3, current: i, positions: pos.map((p) => ({ ...p })), note: `Place ${graph.nodes[i].label ?? i} at ${Math.round((360 * i) / Math.max(n, 1))}° round the circle.` });
  }
  const s = summary(graph, pos, { Iterations: 1 });
  return { positions: pos, summary: s, trace: trace.finish({ line: 4, positions: pos, note: `${s.Crossings} edge crossing${s.Crossings === 1 ? '' : 's'}.` }) };
}
