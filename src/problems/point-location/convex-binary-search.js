// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, onSegment, orient, polyIds } from './poly.js';

export const meta = { id: 'convex-binary-search', name: 'Binary search (convex polygons only)' };

export const pseudocode = [
  'once per polygon: check it is convex; list its corners p0, p1, ..., counterclockwise',
  'if q is outside the wedge between p0→p1 and p0→p(last): return "outside"',
  'binary search for the last corner p(i) with q counterclockwise of p0→p(i)',
  'check q against edge p(i)→p(i+1) of triangle p0, p(i), p(i+1)',
  'return "inside", "on the boundary" or "outside"',
];

/** Is the polygon convex? Returns its corners counterclockwise (as drawn), or null. Counts tests in c. */
function convexOrder(poly, c) {
  const n = poly.length;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    c.setup++;
    const o = orient(poly[i], poly[(i + 1) % n], poly[(i + 2) % n]);
    if (o === 0) return null; // keep it simple: no repeated or straight-through corners
    if (sign === 0) sign = Math.sign(o);
    else if (Math.sign(o) !== sign) return null;
  }
  const ccw = sign > 0 ? poly.map((_, i) => i) : poly.map((_, i) => (n - i) % n);
  // Turning the same way at every corner is not enough (a star does that too):
  // the corners must also go round p0 exactly once.
  for (let k = 1; k + 1 < n; k++) {
    c.setup++;
    if (orient(poly[ccw[0]], poly[ccw[k]], poly[ccw[k + 1]]) <= 0) return null;
  }
  return ccw;
}

/** After an O(n) check that the polygon is convex, each query takes O(log n) orientation tests. */
export function solve(points) {
  const { q, poly } = split(points);
  const n = poly.length;
  const trace = createTrace(1500);
  const ids = polyIds(points);
  const c = { setup: 0, query: 0 };
  const test = (a, b, p) => {
    c.query++;
    return orient(a, b, p);
  };
  const finish = (location, note, extra = {}) => ({
    location,
    rule: 'nonzero',
    summary: { Answer: location, 'Setup tests': c.setup, 'Orientation tests': c.query },
    trace: trace.finish({ line: 5, tour: ids.length > 1 ? ids : undefined, pointClass: q ? { 0: location === 'inside' ? 'good' : location === 'boundary' ? 'hot' : 'bad' } : {}, pointLabel: q ? { 0: 'q' } : {}, vars: { 'query tests': c.query }, note, ...extra }),
  });
  if (!q) return finish('none', 'No query point.');
  if (n < 3) return { error: 'Needs a polygon with at least 3 corners.' };
  const ccw = convexOrder(poly, c);
  if (!ccw) return { error: 'This method only works on convex polygons (and this one is not, or has a straight-through corner).' };
  const P = ccw.map((i) => poly[i]);
  const id = (k) => ccw[k] + 1;
  trace.push({ line: 1, tour: ids, highlight: [id(0)], pointLabel: { 0: 'q', [id(0)]: 'p0' }, vars: { 'setup tests': c.setup }, note: `The polygon is convex (${c.setup} tests, done once). Fan out from corner ${id(0)}.` });

  const first = test(P[0], P[1], q);
  const last = test(P[0], P[n - 1], q);
  if (first < 0 || last > 0) {
    return finish('outside', 'q is outside the wedge at p0, so it is outside the polygon.', { candidates: [[id(0), id(1)], [id(0), id(n - 1)]] });
  }
  if (first === 0) return finish(onSegment(q, P[0], P[1]) ? 'boundary' : 'outside', 'q is on the line through the first edge.');
  if (last === 0) return finish(onSegment(q, P[0], P[n - 1]) ? 'boundary' : 'outside', 'q is on the line through the last edge.');
  trace.push({ line: 2, tour: ids, candidates: [[id(0), id(1)], [id(0), id(n - 1)]], pointLabel: { 0: 'q', [id(0)]: 'p0' }, vars: { 'query tests': c.query }, note: 'q is inside the wedge at p0.' });

  let lo = 1;
  let hi = n - 1; // invariant: q is counterclockwise of p0→p(lo) and not of p0→p(hi)
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const o = test(P[0], P[mid], q);
    if (o > 0) lo = mid;
    else hi = mid;
    trace.push({ line: 3, tour: ids, candidate: [id(0), id(mid)], candidates: [[id(0), id(lo)], [id(0), id(hi)]], highlight: [id(mid)], pointLabel: { 0: 'q', [id(0)]: 'p0' }, vars: { lo: id(lo), hi: id(hi), 'query tests': c.query }, note: `q is ${o > 0 ? 'counterclockwise' : 'not counterclockwise'} of p0→${id(mid)}: keep the ${o > 0 ? 'upper' : 'lower'} half.` });
  }
  const o = test(P[lo], P[hi], q);
  const location = o > 0 ? 'inside' : o === 0 ? 'boundary' : 'outside';
  return finish(location, `In the wedge between p0→${id(lo)} and p0→${id(hi)}; q is ${o > 0 ? 'inside' : o === 0 ? 'on' : 'outside'} edge ${id(lo)}-${id(hi)}. ${c.query} tests for the query.`, { candidates: [[id(0), id(lo)], [id(0), id(hi)]], candidate: [id(lo), id(hi)] });
}
