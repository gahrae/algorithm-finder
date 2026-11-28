// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { inCircle, minAngle, triShapes } from './tri.js';
import { triangulateSweep } from './sweep.js';

export const meta = { id: 'flip', name: 'Sweep, then flip to Delaunay (Lawson)' };

export const pseudocode = [
  'build any triangulation (here: the left-to-right sweep)',
  'put every inner edge on a to-do list',
  'while the to-do list is not empty:',
  '    take edge ab, with triangles abc and bad on either side',
  '    if d is inside the circle through a, b, c:',
  '        flip: replace ab by cd; put the four outer edges back on the list',
  'return the triangles (now Delaunay)',
];

/** Start from any triangulation and flip edges that fail the empty-circle test until none do. */
export function solve(points) {
  const trace = createTrace(1500);
  const { tris, tests } = triangulateSweep(points);
  trace.push({ line: 1, shapes: triShapes(points, tris), vars: { triangles: tris.length, 'smallest angle': `${minAngle(points, tris) ?? '–'}°` }, note: `Start from the sweep triangulation: ${tris.length} triangles.` });
  // owner: directed edge "a,b" -> triangle index (each triangle is counterclockwise).
  const owner = new Map();
  const key = (a, b) => `${a},${b}`;
  const setTri = (t, i) => {
    tris[i] = t;
    for (let k = 0; k < 3; k++) owner.set(key(t[k], t[(k + 1) % 3]), i);
  };
  tris.forEach((t, i) => setTri(t, i));
  const todo = [];
  for (const t of tris) for (let k = 0; k < 3; k++) if (t[k] < t[(k + 1) % 3]) todo.push([t[k], t[(k + 1) % 3]]);
  let circleTests = 0;
  let flips = 0;
  while (todo.length) {
    const [a, b] = todo.pop();
    const i = owner.get(key(a, b));
    const j = owner.get(key(b, a));
    if (i === undefined || j === undefined) continue; // hull edge, or already flipped away
    const c = tris[i].find((v) => v !== a && v !== b);
    const d = tris[j].find((v) => v !== a && v !== b);
    circleTests++;
    if (inCircle(points[a], points[b], points[c], points[d]) <= 0) continue;
    owner.delete(key(a, b));
    owner.delete(key(b, a));
    setTri([c, a, d], i);
    setTri([d, b, c], j);
    flips++;
    todo.push([a, d], [d, b], [b, c], [c, a]);
    trace.push({ line: 6, shapes: [...triShapes(points, tris), ...triShapes(points, [tris[i], tris[j]], 'hot')], removed: [[a, b]], candidate: [c, d], highlight: [d], vars: { flips, 'in-circle tests': circleTests }, note: `Point ${d} is inside the circle through ${a}, ${b}, ${c}: flip edge ${a}-${b} to ${c}-${d}.` });
  }
  const angle = minAngle(points, tris);
  return {
    triangles: tris,
    delaunay: true,
    summary: { Triangles: tris.length, 'Smallest angle (°)': angle ?? '–', 'Orientation tests': tests, 'In-circle tests': circleTests, Flips: flips },
    trace: trace.finish({ line: 7, shapes: triShapes(points, tris), vars: { flips, 'in-circle tests': circleTests, 'smallest angle': angle === null ? '–' : `${angle}°` }, note: tris.length ? `Delaunay after ${flips} flips; smallest angle ${angle}°.` : 'No triangles to flip.' }),
  };
}
