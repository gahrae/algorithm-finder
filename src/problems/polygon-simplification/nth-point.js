// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rdpKeep } from './rdp.js';
import { TOLERANCE, draw, result } from './common.js';

export const meta = { id: 'nth-point', name: 'Keep every k-th point' };

export const pseudocode = [
  'k ← n ÷ (number of points Ramer–Douglas–Peucker keeps), rounded',
  'for i ← 0, k, 2k, … while i < n:',
  '    keep point i',
  'return the kept points',
];

/** Keep point 0 and then every k-th point, ignoring the shape completely. */
export function solve(pts) {
  const n = pts.length;
  const trace = createTrace(1500);
  const target = Math.max(1, rdpKeep(pts, TOLERANCE).length);
  let k = Math.max(1, Math.round(n / target));
  if (n >= 3 && Math.ceil(n / k) < 3) k = Math.floor(n / 3);
  trace.push({ line: 1, ...draw(pts, []), vars: { n, k }, note: `Ramer–Douglas–Peucker keeps ${target} points, so keep every ${k}-th point.` });
  const kept = [];
  for (let i = 0; i < n; i += k) {
    kept.push(i);
    trace.push({ line: 3, ...draw(pts, kept, { hot: [i] }), vars: { i, k }, note: `Keep point ${i}.` });
  }
  return result(pts, kept, trace, 4, `Kept every ${k}-th point: ${kept.length} of ${n}.`, { k });
}
