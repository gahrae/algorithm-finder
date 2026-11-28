// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, onSegment, orient, rayShape, polyIds } from './poly.js';

export const meta = { id: 'winding-number', name: 'Winding number (signed crossings)' };

export const pseudocode = [
  'wind ← 0',
  'for each edge rs of the polygon, in order:',
  '    if q lies on rs: return "on the boundary"',
  '    if rs crosses the vertical line through q, passing above q:',
  '        if rs runs right to left: wind ← wind + 1',
  '        else: wind ← wind − 1',
  'return "inside" if wind ≠ 0, else "outside"',
];

/** Same ray as ray casting, but each crossing counts +1 or −1 by the edge's direction. Nonzero means inside. O(n). */
export function solve(points) {
  const { q, poly } = split(points);
  const n = poly.length;
  const trace = createTrace(1500);
  const ids = polyIds(points);
  let tests = 0;
  let wind = 0;
  let edgesSeen = 0;
  const plus = [];
  const minus = [];
  const finish = (location, note) => ({
    location,
    rule: 'nonzero',
    summary: { Answer: location, 'Winding number': wind, 'Edges looked at': edgesSeen, 'Orientation tests': tests },
    trace: trace.finish({ line: location === 'boundary' ? 3 : 7, tour: ids.length > 1 ? ids : undefined, shapes: q ? [rayShape(q)] : [], candidates: plus, removed: minus, pointClass: q ? { 0: location === 'inside' ? 'good' : location === 'boundary' ? 'hot' : 'bad' } : {}, pointLabel: q ? { 0: 'q' } : {}, vars: { wind }, note }),
  });
  if (!q) return finish('none', 'No query point.');
  trace.push({ line: 1, tour: ids.length > 1 ? ids : undefined, shapes: [rayShape(q)], highlight: [0], pointLabel: { 0: 'q' }, note: 'Shoot a ray straight up from q (point 0). Orange crossings add 1, red ones subtract 1.' });
  for (let i = 0; i < n; i++) {
    edgesSeen++;
    const r = poly[i];
    const s = poly[(i + 1) % n];
    const edge = [i + 1, ((i + 1) % n) + 1];
    tests++;
    if (onSegment(q, r, s)) return finish('boundary', `q lies on edge ${edge[0]}-${edge[1]}.`);
    if ((r.x <= q.x) === (s.x <= q.x)) continue;
    const [a, b] = r.x < s.x ? [r, s] : [s, r];
    tests++;
    if (orient(a, b, q) < 0) {
      // Screen y points down: an edge above q running right to left goes counterclockwise as drawn.
      const lr = r.x < s.x;
      wind += lr ? -1 : 1;
      (lr ? minus : plus).push(edge);
      trace.push({ line: lr ? 6 : 5, tour: ids, shapes: [rayShape(q)], candidates: [...plus], removed: [...minus], candidate: edge, pointLabel: { 0: 'q' }, vars: { wind }, note: `Edge ${edge[0]}→${edge[1]} crosses above q running ${lr ? 'left to right: −1' : 'right to left: +1'}.` });
    } else {
      trace.push({ line: 4, tour: ids, shapes: [rayShape(q)], candidates: [...plus], removed: [...minus], candidate: edge, pointLabel: { 0: 'q' }, vars: { wind }, note: `Edge ${edge[0]}→${edge[1]} passes below q: no change.` });
    }
  }
  const location = wind !== 0 ? 'inside' : 'outside';
  return finish(location, `Winding number ${wind}: ${wind ? 'inside' : 'outside'}.`);
}
