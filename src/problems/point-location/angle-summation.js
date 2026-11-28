// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { split, onSegment, polyIds } from './poly.js';

export const meta = { id: 'angle-summation', name: 'Angle summation' };

export const pseudocode = [
  'total ← 0',
  'for each edge rs of the polygon, in order:',
  '    if q lies on rs: return "on the boundary"',
  '    total ← total + the signed angle from r to s as seen from q',
  'wind ← total ÷ 360°, rounded',
  'return "inside" if wind ≠ 0, else "outside"',
];

/** Stand at the query and add up the angle each edge turns through. A full turn means inside. O(n) with n inverse-trig calls. */
export function solve(points) {
  const { q, poly } = split(points);
  const n = poly.length;
  const trace = createTrace(1500);
  const ids = polyIds(points);
  let trig = 0;
  let total = 0;
  let edgesSeen = 0;
  const deg = (r) => Math.round((r * 180) / Math.PI);
  const finish = (location, wind, note) => ({
    location,
    rule: 'nonzero',
    summary: { Answer: location, 'Winding number': wind, 'Edges looked at': edgesSeen, 'Trig calls': trig },
    trace: trace.finish({ line: location === 'boundary' ? 3 : 6, tour: ids.length > 1 ? ids : undefined, pointClass: q ? { 0: location === 'inside' ? 'good' : location === 'boundary' ? 'hot' : 'bad' } : {}, pointLabel: q ? { 0: 'q' } : {}, vars: { total: `${deg(total)}°` }, note }),
  });
  if (!q) return finish('none', 0, 'No query point.');
  trace.push({ line: 1, tour: ids.length > 1 ? ids : undefined, highlight: [0], pointLabel: { 0: 'q' }, note: 'Stand at q and watch each edge sweep past.' });
  for (let i = 0; i < n; i++) {
    edgesSeen++;
    const r = poly[i];
    const s = poly[(i + 1) % n];
    const edge = [i + 1, ((i + 1) % n) + 1];
    if (onSegment(q, r, s)) return finish('boundary', null, `q lies on edge ${edge[0]}-${edge[1]}.`);
    const ax = r.x - q.x;
    const ay = r.y - q.y;
    const bx = s.x - q.x;
    const by = s.y - q.y;
    // Screen y points down, so negate the cross product to measure counterclockwise as drawn.
    const angle = Math.atan2(-(ax * by - ay * bx), ax * bx + ay * by);
    trig++;
    total += angle;
    trace.push({ line: 4, tour: ids, candidates: [[0, edge[0]], [0, edge[1]]], candidate: edge, pointLabel: { 0: 'q' }, vars: { angle: `${deg(angle)}°`, total: `${deg(total)}°` }, note: `Edge ${edge[0]}→${edge[1]} turns through ${deg(angle)}° as seen from q.` });
  }
  const wind = Math.round(total / (2 * Math.PI)) || 0;
  trace.push({ line: 5, tour: ids, pointLabel: { 0: 'q' }, vars: { total: `${deg(total)}°`, wind }, note: `Total ${deg(total)}°, so the polygon winds ${wind} time${Math.abs(wind) === 1 ? '' : 's'} around q.` });
  const location = wind !== 0 ? 'inside' : 'outside';
  return finish(location, wind, `Winding number ${wind}: ${location}.`);
}
