// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { mergeSort } from '../convex-hull/geom.js';
import { segmentsOf, intersects, segShapes, segLabels } from './segments.js';

export const meta = { id: 'shamos-hoey', name: 'Shamos–Hoey sweep (is there any crossing?)' };

export const pseudocode = [
  'events ← both ends of every segment, sorted by x (starts before ends at the same x)',
  'active ← empty list, ordered top to bottom along the sweep line',
  'for each event:',
  '    if s starts: put s in order in active; test s against its neighbours above and below',
  '    if s ends: test the segments just above and below s against each other; remove s',
  '    if a test finds an intersection: return that pair',
  'return "no two segments intersect"',
];

/**
 * Compare where segments a and b cross the vertical line at the later of
 * their left ends: negative if a is higher on screen (smaller y). Exact for
 * integer coordinates: fractions are compared by cross-multiplying.
 */
function above(a, b) {
  const x = Math.max(a.p.x, b.p.x);
  const at = (s) => (s.q.x === s.p.x ? [s.p.y, 1] : [s.p.y * (s.q.x - s.p.x) + (s.q.y - s.p.y) * (x - s.p.x), s.q.x - s.p.x]);
  const [na, da] = at(a);
  const [nb, db] = at(b);
  return na * db - nb * da;
}

/** Sweep a vertical line across the segments, keeping the ones it crosses in order; only neighbours can be the first to cross. O(n log n). */
export function solve(points) {
  const segs = segmentsOf(points);
  const trace = createTrace(1500);
  const labels = segLabels(segs);
  let comparisons = 0;
  let tests = 0;
  const events = mergeSort(
    segs.flatMap((s) => [{ x: s.p.x, start: true, s }, { x: s.q.x, start: false, s }]),
    (e, f) => {
      comparisons++;
      return e.x - f.x || (e.start === f.start ? 0 : e.start ? -1 : 1) || e.s.id - f.s.id;
    },
  );
  const active = [];
  const draw = (x, extra) => [{ type: 'line', cls: 'query', x1: x, y1: 0, x2: x, y2: 400 }, ...segShapes(segs, { ...Object.fromEntries(active.map((t) => [t.id, 'good'])), ...extra })];
  const list = () => active.map((t) => `s${t.id}`);
  trace.push({ line: 1, shapes: segShapes(segs), hideIndexLabels: true, pointLabel: labels, vars: { events: events.length, comparisons }, note: `${events.length} endpoint events, sorted by x.` });
  const finish = (pair, note) => ({
    pairs: pair ? [pair[0] < pair[1] ? pair : [pair[1], pair[0]]] : [],
    mode: 'any',
    summary: { 'Intersecting pairs': pair ? 'at least 1' : 0, 'Pair tests': tests, 'Order comparisons': comparisons },
    trace: trace.finish({ line: pair ? 6 : 7, shapes: segShapes(segs, pair ? { [pair[0]]: 'bad', [pair[1]]: 'bad' } : Object.fromEntries(segs.map((s) => [s.id, 'accent']))), hideIndexLabels: true, pointLabel: labels, vars: { tests, comparisons }, note }),
  });
  const test = (a, b, x, line) => {
    tests++;
    const yes = intersects(a, b);
    trace.push({ line, shapes: draw(x, { [a.id]: yes ? 'bad' : 'hot', [b.id]: yes ? 'bad' : 'hot' }), hideIndexLabels: true, pointLabel: labels, list: list(), listTitle: 'Active, top to bottom', vars: { tests, comparisons }, note: yes ? `s${a.id} and s${b.id} intersect.` : `s${a.id} and s${b.id} do not meet.` });
    return yes;
  };
  for (const e of events) {
    const s = e.s;
    if (e.start) {
      let lo = 0;
      let hi = active.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        comparisons++;
        if (above(active[mid], s) < 0) lo = mid + 1;
        else hi = mid;
      }
      trace.push({ line: 4, shapes: draw(e.x, { [s.id]: 'hot' }), hideIndexLabels: true, pointLabel: labels, list: list(), listTitle: 'Active, top to bottom', vars: { position: lo, comparisons }, note: `s${s.id} starts; it goes at position ${lo} of ${active.length}.` });
      if (lo < active.length && test(active[lo], s, e.x, 4)) return finish([active[lo].id, s.id], `Found one: s${active[lo].id} and s${s.id} intersect. ${tests} pair tests.`);
      if (lo > 0 && test(active[lo - 1], s, e.x, 4)) return finish([active[lo - 1].id, s.id], `Found one: s${active[lo - 1].id} and s${s.id} intersect. ${tests} pair tests.`);
      active.splice(lo, 0, s);
    } else {
      const k = active.indexOf(s);
      if (k > 0 && k + 1 < active.length && test(active[k - 1], active[k + 1], e.x, 5)) return finish([active[k - 1].id, active[k + 1].id], `Found one: s${active[k - 1].id} and s${active[k + 1].id} intersect. ${tests} pair tests.`);
      active.splice(k, 1);
      trace.push({ line: 5, shapes: draw(e.x, {}), hideIndexLabels: true, pointLabel: labels, list: list(), listTitle: 'Active, top to bottom', vars: { tests, comparisons }, note: `s${s.id} ends; remove it.` });
    }
  }
  return finish(null, `No two segments intersect: ${tests} pair tests.`);
}
