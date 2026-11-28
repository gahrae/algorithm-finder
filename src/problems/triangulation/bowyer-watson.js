// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { orient, inCircle, minAngle, triShapes, distinctSorted } from './tri.js';

export const meta = { id: 'bowyer-watson', name: 'Bowyer–Watson (Delaunay)' };

export const pseudocode = [
  'start with one huge "super" triangle that contains every point',
  'for each point p:',
  '    find every triangle whose circumcircle contains p',
  '    remove them, leaving a hole around p',
  '    join p to each edge of the hole',
  'remove the triangles that use a corner of the super triangle',
  'return the triangles',
];

const M = 1e10; // the super triangle's size: far beyond any coordinate on the page

/**
 * Delaunay triangulation of the distinct points, by Bowyer–Watson with an
 * exact in-circle test. Shared with the Voronoi page. Returns triangles of
 * point indices and the number of in-circle tests.
 */
export function delaunay(points, onStep = () => {}) {
  const ids = distinctSorted(points).sort((a, b) => a - b); // insert in input order
  const P = [...points, { x: -M, y: -M }, { x: 5 * M, y: -M }, { x: -M, y: 5 * M }];
  const s0 = points.length;
  let tris = [orient(P[s0], P[s0 + 1], P[s0 + 2]) > 0 ? [s0, s0 + 1, s0 + 2] : [s0, s0 + 2, s0 + 1]];
  let tests = 0;
  for (const p of ids) {
    const bad = [];
    const keep = [];
    for (const t of tris) {
      tests++;
      (inCircle(P[t[0]], P[t[1]], P[t[2]], P[p]) > 0 ? bad : keep).push(t);
    }
    // The hole's boundary: edges of bad triangles whose reverse is not in another bad triangle.
    const edges = new Set();
    for (const t of bad) for (let k = 0; k < 3; k++) edges.add(`${t[k]},${t[(k + 1) % 3]}`);
    const fresh = [];
    for (const e of edges) {
      const [a, b] = e.split(',').map(Number);
      if (!edges.has(`${b},${a}`)) fresh.push([a, b, p]);
    }
    tris = [...keep, ...fresh];
    onStep({ p, bad, fresh, tris, tests, real: (t) => t.every((v) => v < s0) });
  }
  return { tris: tris.filter((t) => t.every((v) => v < s0)), tests };
}

/** Add points one at a time; each new point clears out every triangle whose circumcircle it falls in, and fills the hole with a fan. */
export function solve(points) {
  const trace = createTrace(1500);
  trace.push({ line: 1, note: 'Start with a super triangle far larger than the drawing (not shown).' });
  const { tris, tests } = delaunay(points, (st) => {
    const visible = (list) => list.filter(st.real);
    trace.push({ line: 4, shapes: [...triShapes(points, visible(st.tris.filter((t) => !st.fresh.includes(t)))), ...visible(st.bad).map((t) => ({ type: 'polygon', cls: 'bad', pts: t.map((i) => ({ x: points[i].x, y: points[i].y })) }))], highlight: [st.p], vars: { removed: st.bad.length, 'in-circle tests': st.tests }, note: `Point ${st.p} is inside ${st.bad.length} circumcircle${st.bad.length === 1 ? '' : 's'}: remove ${st.bad.length === 1 ? 'that triangle' : 'those triangles'}.` });
    trace.push({ line: 5, shapes: [...triShapes(points, visible(st.tris)), ...triShapes(points, visible(st.fresh), 'hot')], highlight: [st.p], vars: { added: st.fresh.length, 'in-circle tests': st.tests }, note: `Join point ${st.p} to the ${st.fresh.length} edges of the hole.` });
  });
  const angle = minAngle(points, tris);
  return {
    triangles: tris,
    delaunay: true,
    summary: { Triangles: tris.length, 'Smallest angle (°)': angle ?? '–', 'Orientation tests': 0, 'In-circle tests': tests, Flips: 0 },
    trace: trace.finish({ line: 7, shapes: triShapes(points, tris), vars: { 'in-circle tests': tests, 'smallest angle': angle === null ? '–' : `${angle}°` }, note: tris.length ? `${tris.length} Delaunay triangles after ${tests} in-circle tests; smallest angle ${angle}°.` : 'All points are on one line (or there are fewer than three): no triangles.' }),
  };
}
