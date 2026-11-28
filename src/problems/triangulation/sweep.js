// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { orient, distinctSorted, minAngle, triShapes } from './tri.js';

export const meta = { id: 'sweep', name: 'Left-to-right sweep (any triangulation)' };

export const pseudocode = [
  'sort the points by x (then y)',
  'start with the first points that are not all on one line',
  'for each next point p, left to right:',
  '    for each edge of the current hull that p can see:',
  '        add the triangle formed by that edge and p',
  '    p replaces the hull corners between the edges it saw',
  'return the triangles',
];

/**
 * Build a triangulation, not caring about shape: each new point (always
 * outside the current hull, since it is the rightmost so far) is joined to
 * every hull edge it can see. Returns triangles and the number of tests.
 */
export function triangulateSweep(points, onStep = () => {}) {
  const c = { tests: 0 };
  const o = (a, b, d) => {
    c.tests++;
    return orient(points[a], points[b], points[d]);
  };
  const order = distinctSorted(points);
  const tris = [];
  let k = 2;
  while (k < order.length && o(order[0], order[1], order[k]) === 0) k++;
  if (k >= order.length) return { tris, tests: c.tests, hull: order.slice(0, 2) };
  const chain = order.slice(0, k);
  const p = order[k];
  const ccw = o(chain[0], chain[chain.length - 1], p) > 0;
  for (let i = 0; i + 1 < chain.length; i++) tris.push(ccw ? [chain[i], chain[i + 1], p] : [chain[i + 1], chain[i], p]);
  let hull = ccw ? [...chain, p] : [chain[0], p, ...[...chain.slice(1)].reverse()];
  onStep({ line: 2, tris: [...tris], hull: [...hull], p, tests: c.tests });
  for (let s = k + 1; s < order.length; s++) {
    const q = order[s];
    const h = hull.length;
    const vis = hull.map((_, i) => o(hull[i], hull[(i + 1) % h], q) < 0);
    // The visible edges form one run around the hull; find where it starts.
    let start = vis.findIndex((v, i) => v && !vis[(i - 1 + h) % h]);
    if (start < 0) start = 0;
    let end = start;
    const added = [];
    while (vis[end % h]) {
      const a = hull[end % h];
      const b = hull[(end + 1) % h];
      added.push([b, a, q]);
      end++;
    }
    tris.push(...added);
    // Keep the corners outside the visible run, then insert q.
    const next = [];
    for (let i = 0; i <= h - (end - start); i++) next.push(hull[(end + i) % h]);
    next.push(q);
    hull = next;
    onStep({ line: 5, tris: [...tris], added, hull: [...hull], p: q, tests: c.tests });
  }
  return { tris, tests: c.tests, hull };
}

/** Sort by x, then add points left to right, joining each to the hull edges it can see. */
export function solve(points) {
  const trace = createTrace(1500);
  trace.push({ line: 1, note: 'Sort the points left to right.' });
  const { tris, tests } = triangulateSweep(points, (st) =>
    trace.push({
      line: st.line,
      shapes: [...triShapes(points, st.tris), ...triShapes(points, st.added ?? [], 'hot')],
      tour: st.hull.length > 2 ? st.hull : undefined,
      highlight: [st.p],
      vars: { triangles: st.tris.length, 'orientation tests': st.tests },
      note: st.line === 2 ? `Start with ${st.tris.length} triangle${st.tris.length === 1 ? '' : 's'}.` : `Point ${st.p} sees ${st.added.length} hull edge${st.added.length === 1 ? '' : 's'}: ${st.added.length} new triangle${st.added.length === 1 ? '' : 's'}.`,
    }),
  );
  const angle = minAngle(points, tris);
  return {
    triangles: tris,
    summary: { Triangles: tris.length, 'Smallest angle (°)': angle ?? '–', 'Orientation tests': tests, 'In-circle tests': 0, Flips: 0 },
    trace: trace.finish({ line: 7, shapes: triShapes(points, tris), vars: { triangles: tris.length, 'smallest angle': angle === null ? '–' : `${angle}°` }, note: tris.length ? `${tris.length} triangles; smallest angle ${angle}°.` : 'All points are on one line (or there are fewer than three): no triangles.' }),
  };
}
