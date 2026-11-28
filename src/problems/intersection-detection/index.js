// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The intersection detection page's code: algorithms (display order),
// input kind, example inputs and checks. Points 0-1 form segment s0,
// points 2-3 segment s1, and so on.
import * as bruteForce from './brute-force.js';
import * as sweepAndPrune from './sweep-and-prune.js';
import * as shamosHoey from './shamos-hoey.js';
import { allPairs, segmentsOf, intersects } from './segments.js';

export const algorithms = [bruteForce, sweepAndPrune, shamosHoey];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'sweep-and-prune'];
export const options = {
  startMark: false,
  hint: 'Each pair of consecutive points is one segment: points 0 and 1 make s0, points 2 and 3 make s1, and so on (an odd last point is ignored). Click twice to add a segment, drag an end to move it, shift-click or right-click to delete a point. Segments that only touch count as intersecting.',
};

export const edgeCases = () => [
  { name: 'no points', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'one segment', input: [{ x: 100, y: 100 }, { x: 200, y: 200 }] },
  { name: 'two crossing, odd point left over', input: [{ x: 100, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 300 }, { x: 300, y: 100 }, { x: 50, y: 50 }] },
  { name: 'collinear overlapping', input: [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 100 }, { x: 400, y: 100 }] },
  { name: 'collinear apart', input: [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 300, y: 100 }, { x: 400, y: 100 }] },
  { name: 'vertical segments', input: [{ x: 200, y: 100 }, { x: 200, y: 300 }, { x: 200, y: 200 }, { x: 200, y: 350 }, { x: 100, y: 250 }, { x: 300, y: 250 }] },
  { name: 'zero-length segment on another', input: [{ x: 200, y: 150 }, { x: 200, y: 150 }, { x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'T junction', input: [{ x: 100, y: 200 }, { x: 300, y: 200 }, { x: 200, y: 200 }, { x: 200, y: 350 }] },
  { name: 'nested in x, apart in y', input: [{ x: 100, y: 100 }, { x: 500, y: 120 }, { x: 200, y: 300 }, { x: 300, y: 280 }, { x: 250, y: 200 }, { x: 260, y: 210 }] },
];

/** null if the answer is right: all pairs for a reporting method, or a correct yes/no with a true witness. */
export function validate(points, res) {
  const want = allPairs(points);
  const got = res.pairs ?? [];
  if (res.mode === 'any') {
    if (!want.length) return got.length ? 'reported a crossing but no two segments meet' : null;
    if (got.length !== 1) return 'missed: some segments do intersect';
    const segs = segmentsOf(points);
    const [a, b] = got[0];
    return segs[a] && segs[b] && intersects(segs[a], segs[b]) ? null : `s${a} and s${b} do not actually meet`;
  }
  if (got.length !== want.length || got.some(([a, b], k) => a !== want[k][0] || b !== want[k][1])) return `reported ${got.length} intersecting pairs but there are ${want.length}`;
  return null;
}

export function check(points, res) {
  const bad = validate(points, res);
  return bad ? { ok: false, text: bad } : { ok: true, text: res.mode === 'any' ? 'Correct yes/no' : 'All pairs found' };
}

export function resultsNote(points) {
  const n = Math.floor(points.length / 2);
  return n > 1 ? `${n} segments, so ${(n * (n - 1)) / 2} pairs in all.` : null;
}
