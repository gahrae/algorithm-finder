// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { TOLERANCE, draw, result } from './common.js';

export const meta = { id: 'radial-distance', name: 'Radial distance' };

export const pseudocode = [
  'key ← point 0; keep it',
  'for each later point p, in order:',
  '    if p is more than ε from key:',
  '        keep p; key ← p',
  'return the kept points',
];

/** Walk round the polygon and drop every point closer than ε to the last point kept. */
export function solve(pts) {
  const n = pts.length;
  const trace = createTrace(1500);
  const kept = n ? [0] : [];
  if (n) trace.push({ line: 1, ...draw(pts, kept, { hot: [0] }), note: 'Point 0 is the first key.' });
  for (let i = 1; i < n; i++) {
    const key = pts[kept[kept.length - 1]];
    const d = Math.hypot(pts[i].x - key.x, pts[i].y - key.y);
    if (d > TOLERANCE) {
      kept.push(i);
      trace.push({ line: 4, ...draw(pts, kept, { hot: [i] }), vars: { point: i, distance: d.toFixed(1) }, note: `Point ${i} is ${d.toFixed(1)} from the last key, more than ε = ${TOLERANCE}: keep it.` });
    } else {
      trace.push({ line: 3, ...draw(pts, kept, { hot: [i] }), vars: { point: i, distance: d.toFixed(1) }, note: `Point ${i} is only ${d.toFixed(1)} from the last key: drop it.` });
    }
  }
  return result(pts, kept, trace, 5, `Kept ${kept.length} of ${n} points with ε = ${TOLERANCE}.`);
}
