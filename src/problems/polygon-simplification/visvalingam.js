// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rdpKeep } from './rdp.js';
import { TOLERANCE, draw, result } from './common.js';

export const meta = { id: 'visvalingam', name: 'Visvalingam–Whyatt' };

export const pseudocode = [
  'target ← the number of points Ramer–Douglas–Peucker keeps (so the two can be compared)',
  'for each point: area ← area of the triangle it makes with its two neighbours',
  'while more than target points remain:',
  '    remove the point with the smallest area',
  '    recompute the areas of its two neighbours',
  'return the remaining points in order',
];

const tri = (a, b, c) => Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;

/** Repeatedly drop the point whose triangle with its neighbours has the smallest area. */
export function solve(pts) {
  const n = pts.length;
  const trace = createTrace(1500);
  const target = Math.min(n, rdpKeep(pts, TOLERANCE).length);
  const alive = pts.map((_, i) => i);
  let areaChecks = 0;
  const areaAt = (k) => {
    areaChecks++;
    const m = alive.length;
    return tri(pts[alive[(k - 1 + m) % m]], pts[alive[k]], pts[alive[(k + 1) % m]]);
  };
  trace.push({ line: 1, ...draw(pts, alive), vars: { target }, note: `Ramer–Douglas–Peucker with ε = ${TOLERANCE} keeps ${target} points, so stop at ${target}.` });
  const areas = alive.map((_, k) => (n >= 3 ? areaAt(k) : Infinity));
  trace.push({ line: 2, ...draw(pts, alive), vars: { target }, note: 'Each point gets the area of the triangle it forms with its neighbours.' });
  while (alive.length > Math.max(target, 3)) {
    let k = 0;
    for (let j = 1; j < alive.length; j++) if (areas[j] < areas[k]) k = j;
    const gone = alive[k];
    const smallest = areas[k];
    alive.splice(k, 1);
    areas.splice(k, 1);
    const m = alive.length;
    const left = (k - 1 + m) % m;
    const right = k % m;
    areas[left] = areaAt(left);
    areas[right] = areaAt(right);
    trace.push({ line: 4, ...draw(pts, alive, { hot: [gone] }), vars: { removed: gone, area: smallest.toFixed(0), left: alive.length }, note: `Point ${gone} has the smallest triangle (area ${smallest.toFixed(0)}): remove it.` });
  }
  return result(pts, alive, trace, 6, `Kept ${alive.length} of ${n} points.`, { 'Area checks': areaChecks });
}
