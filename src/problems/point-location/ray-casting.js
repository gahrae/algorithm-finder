// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, onSegment, orient, rayShape, polyIds } from './poly.js';

export const meta = { id: 'ray-casting', name: 'Ray casting (crossing number)' };

export const pseudocode = [
  'crossings ← 0',
  'for each edge rs of the polygon:',
  '    if q lies on rs: return "on the boundary"',
  '    if r and s are on different sides of the vertical line through q (a corner on the line counts as left of it):',
  '        if rs passes above q: crossings ← crossings + 1',
  'return "inside" if crossings is odd, else "outside"',
];

/** Shoot a ray straight up from the query and count the edges it crosses: odd means inside. O(n). */
export function solve(points) {
  const { q, poly } = split(points);
  const n = poly.length;
  const trace = createTrace(1500);
  const ids = polyIds(points);
  let tests = 0;
  let crossings = 0;
  const crossed = [];
  const finish = (location, note) => ({
    location,
    rule: 'even-odd',
    summary: { Answer: location, Crossings: crossings, 'Edges looked at': Math.min(n, edgesSeen), 'Orientation tests': tests },
    trace: trace.finish({ line: location === 'boundary' ? 3 : 6, tour: ids.length > 1 ? ids : undefined, shapes: q ? [rayShape(q)] : [], candidates: crossed, pointClass: q ? { 0: location === 'inside' ? 'good' : location === 'boundary' ? 'hot' : 'bad' } : {}, pointLabel: q ? { 0: 'q' } : {}, vars: { crossings }, note }),
  });
  let edgesSeen = 0;
  if (!q) return finish('none', 'No query point.');
  trace.push({ line: 1, tour: ids.length > 1 ? ids : undefined, shapes: [rayShape(q)], highlight: [0], pointLabel: { 0: 'q' }, note: 'Shoot a ray straight up from q (point 0).' });
  for (let i = 0; i < n; i++) {
    edgesSeen++;
    const r = poly[i];
    const s = poly[(i + 1) % n];
    const edge = [i + 1, ((i + 1) % n) + 1];
    tests++;
    if (onSegment(q, r, s)) return finish('boundary', `q lies on edge ${edge[0]}-${edge[1]}.`);
    if ((r.x <= q.x) === (s.x <= q.x)) {
      trace.push({ line: 4, tour: ids, shapes: [rayShape(q)], candidates: [...crossed], candidate: edge, pointLabel: { 0: 'q' }, vars: { crossings }, note: `Edge ${edge[0]}-${edge[1]} is entirely on one side of the ray's line.` });
      continue;
    }
    const [a, b] = r.x < s.x ? [r, s] : [s, r];
    tests++;
    const above = orient(a, b, q) < 0;
    if (above) {
      crossings++;
      crossed.push(edge);
    }
    trace.push({ line: 5, tour: ids, shapes: [rayShape(q)], candidates: [...crossed], candidate: edge, pointLabel: { 0: 'q' }, vars: { crossings }, note: above ? `Edge ${edge[0]}-${edge[1]} passes above q: crossing ${crossings}.` : `Edge ${edge[0]}-${edge[1]} passes below q: no crossing.` });
  }
  const location = crossings % 2 === 1 ? 'inside' : 'outside';
  return finish(location, `${crossings} crossing${crossings === 1 ? '' : 's'}: ${crossings % 2 ? 'odd, so inside' : 'even, so outside'}.`);
}
