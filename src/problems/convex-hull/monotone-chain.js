// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, samePoint, mergeSort, coords } from './geom.js';

export const meta = { id: 'monotone-chain', name: "Andrew's monotone chain" };

export const pseudocode = [
  'sort the points by x, then by y',
  'for each point p from left to right:',
  '    while the last two of the bottom chain and p do not turn counterclockwise: drop the last',
  '    add p to the bottom chain',
  'for each point p from right to left:',
  '    while the last two of the top chain and p do not turn counterclockwise: drop the last',
  '    add p to the top chain',
  'return bottom chain + top chain, each without its last point',
];

/** Sort by x, then build the bottom and top halves of the hull with the same stack walk. O(n log n). */
export function solve(points) {
  const n = points.length;
  const c = makeCounter();
  const trace = createTrace(1500);
  let sorts = 0;
  let hull = [];
  const done = (note) => ({
    hull,
    summary: { 'Hull corners': hull.length, 'Orientation tests': c.tests, 'Sort comparisons': sorts },
    trace: trace.finish({ line: 8, shapes: hull.length >= 3 ? [{ type: 'polygon', cls: 'hull', pts: coords(points, hull) }] : [], path: hull.length === 2 ? hull : undefined, pointClass: Object.fromEntries(hull.map((i) => [i, 'good'])), vars: { h: hull.length, tests: c.tests }, note }),
  });
  if (n === 0) return done('No points, so the hull is empty.');

  const sorted = mergeSort(
    points.map((_, i) => i),
    (i, j) => {
      sorts++;
      return points[i].x - points[j].x || points[i].y - points[j].y;
    },
  );
  const order = [];
  for (const i of sorted) if (!order.length || !samePoint(points[order[order.length - 1]], points[i])) order.push(i);
  trace.push({ line: 1, path: [...order], pointLabel: Object.fromEntries(order.map((i, k) => [i, `${i}·${k + 1}`])), vars: { 'sort comparisons': sorts }, note: `Sorted left to right with ${sorts} comparisons. Labels show index·rank.` });
  if (order.length < 3) {
    hull = order.length === 2 ? [order[0], order[1]] : [order[0]];
    return done(order.length === 2 ? 'Only two distinct places: the hull is the segment between them.' : 'Every point is at the same place.');
  }

  const chain = (seq, line, name, keep) => {
    const st = [];
    for (const p of seq) {
      while (st.length >= 2 && c.orient(points[st[st.length - 2]], points[st[st.length - 1]], points[p]) <= 0) {
        const gone = st.pop();
        trace.push({ line, path: [...keep, ...st], removed: [[gone, p]], candidate: [st[st.length - 1], p], highlight: [p], pointClass: { [gone]: 'bad' }, vars: { tests: c.tests }, note: `${st[st.length - 1]}, ${gone}, ${p} does not turn counterclockwise: drop ${gone} from the ${name} chain.` });
      }
      st.push(p);
      trace.push({ line: line + 1, path: [...keep, ...st], highlight: [p], vars: { tests: c.tests }, note: `Add ${p} to the ${name} chain.` });
    }
    return st;
  };
  const bottom = chain(order, 3, 'bottom', []);
  bottom.pop();
  const top = chain([...order].reverse(), 6, 'top', bottom);
  top.pop();
  hull = [...bottom, ...top];
  if (hull.length < 2) hull = [order[0], order[order.length - 1]];
  return done(`Done. ${hull.length} corners, ${c.tests} orientation tests, plus ${sorts} comparisons to sort.`);
}
